import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import prisma from "@/lib/prisma";
import { z } from "zod";

const createAnnouncementSchema = z.object({
  title: z.string().min(1, "Title is required").max(200),
  body: z.string().min(1, "Body is required"),
  type: z.enum(["GENERAL", "MAINTENANCE", "URGENT"]),
  targetGender: z.enum(["MALE", "FEMALE"]).nullable().optional(),
  targetFridgeId: z.string().nullable().optional(),
  startDate: z.string().optional(),
  endDate: z.string().nullable().optional(),
});

export async function GET(request: NextRequest) {
  try {
    const session = await auth();
    if (!session) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { searchParams } = new URL(request.url);
    const activeOnly = searchParams.get("active") === "true";

    const where: Record<string, unknown> = {};

    // If activeOnly, filter for active announcements within date range
    if (activeOnly) {
      where.is_active = true;
      where.start_date = { lte: new Date() };
      where.OR = [
        { end_date: null },
        { end_date: { gte: new Date() } },
      ];

      // For students, also filter by gender
      if (session.user.role === "student") {
        where.AND = [
          {
            OR: [
              { target_gender: null },
              { target_gender: session.user.gender },
            ],
          },
        ];
      }
    }

    const announcements = await prisma.announcement.findMany({
      where,
      include: {
        admin: {
          select: {
            admin_name: true,
          },
        },
      },
      orderBy: { created_at: "desc" },
    });

    return NextResponse.json(
      announcements.map((a) => ({
        id: a.announcement_id,
        title: a.announcement_title,
        body: a.announcement_body,
        type: a.announcement_type,
        targetGender: a.target_gender,
        targetFridgeId: a.target_fridge_id,
        isActive: a.is_active,
        startDate: a.start_date,
        endDate: a.end_date,
        createdAt: a.created_at,
        createdBy: a.admin.admin_name,
      }))
    );
  } catch (error) {
    console.error("Error fetching announcements:", error);
    return NextResponse.json(
      { error: "Failed to fetch announcements" },
      { status: 500 }
    );
  }
}

export async function POST(request: NextRequest) {
  try {
    const session = await auth();
    if (!session || session.user?.role !== "admin") {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const body = await request.json();
    const validatedData = createAnnouncementSchema.parse(body);

    const announcement = await prisma.announcement.create({
      data: {
        announcement_title: validatedData.title,
        announcement_body: validatedData.body,
        announcement_type: validatedData.type,
        target_gender: validatedData.targetGender || null,
        target_fridge_id: validatedData.targetFridgeId || null,
        start_date: validatedData.startDate
          ? new Date(validatedData.startDate)
          : new Date(),
        end_date: validatedData.endDate
          ? new Date(validatedData.endDate)
          : null,
        is_active: true,
        admin_id: session.user.id,
      },
    });

    // Log the action
    await prisma.systemLog.create({
      data: {
        admin_id: session.user.id,
        log_action: "Created announcement",
        log_details: `Created announcement: ${validatedData.title}`,
      },
    });

    return NextResponse.json(
      {
        message: "Announcement created successfully",
        id: announcement.announcement_id,
      },
      { status: 201 }
    );
  } catch (error) {
    console.error("Error creating announcement:", error);
    if (error instanceof z.ZodError) {
      return NextResponse.json(
        { error: "Validation error", details: error.errors },
        { status: 400 }
      );
    }
    return NextResponse.json(
      { error: "Failed to create announcement" },
      { status: 500 }
    );
  }
}
