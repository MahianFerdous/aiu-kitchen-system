import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import prisma from "@/lib/prisma";
import { z } from "zod";

const updateAnnouncementSchema = z.object({
  title: z.string().min(1).max(200).optional(),
  body: z.string().min(1).optional(),
  type: z.enum(["GENERAL", "MAINTENANCE", "URGENT"]).optional(),
  targetGender: z.enum(["MALE", "FEMALE"]).nullable().optional(),
  isActive: z.boolean().optional(),
  endDate: z.string().nullable().optional(),
});

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const session = await auth();
    if (!session) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { id } = await params;

    const announcement = await prisma.announcement.findUnique({
      where: { announcement_id: id },
      include: {
        admin: {
          select: { admin_name: true },
        },
      },
    });

    if (!announcement) {
      return NextResponse.json(
        { error: "Announcement not found" },
        { status: 404 }
      );
    }

    return NextResponse.json({
      id: announcement.announcement_id,
      title: announcement.announcement_title,
      body: announcement.announcement_body,
      type: announcement.announcement_type,
      targetGender: announcement.target_gender,
      targetFridgeId: announcement.target_fridge_id,
      isActive: announcement.is_active,
      startDate: announcement.start_date,
      endDate: announcement.end_date,
      createdAt: announcement.created_at,
      createdBy: announcement.admin.admin_name,
    });
  } catch (error) {
    console.error("Error fetching announcement:", error);
    return NextResponse.json(
      { error: "Failed to fetch announcement" },
      { status: 500 }
    );
  }
}

export async function PUT(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const session = await auth();
    if (!session || session.user?.role !== "admin") {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { id } = await params;
    const body = await request.json();
    const validatedData = updateAnnouncementSchema.parse(body);

    // Check if announcement exists
    const existing = await prisma.announcement.findUnique({
      where: { announcement_id: id },
    });

    if (!existing) {
      return NextResponse.json(
        { error: "Announcement not found" },
        { status: 404 }
      );
    }

    const updateData: Record<string, unknown> = {};
    if (validatedData.title !== undefined)
      updateData.announcement_title = validatedData.title;
    if (validatedData.body !== undefined)
      updateData.announcement_body = validatedData.body;
    if (validatedData.type !== undefined)
      updateData.announcement_type = validatedData.type;
    if (validatedData.targetGender !== undefined)
      updateData.target_gender = validatedData.targetGender;
    if (validatedData.isActive !== undefined)
      updateData.is_active = validatedData.isActive;
    if (validatedData.endDate !== undefined)
      updateData.end_date = validatedData.endDate
        ? new Date(validatedData.endDate)
        : null;

    await prisma.announcement.update({
      where: { announcement_id: id },
      data: updateData,
    });

    // Log the action
    await prisma.systemLog.create({
      data: {
        admin_id: session.user.id,
        log_action: "Updated announcement",
        log_details: `Updated announcement ID: ${id}`,
      },
    });

    return NextResponse.json({ message: "Announcement updated successfully" });
  } catch (error) {
    console.error("Error updating announcement:", error);
    if (error instanceof z.ZodError) {
      return NextResponse.json(
        { error: "Validation error", details: error.errors },
        { status: 400 }
      );
    }
    return NextResponse.json(
      { error: "Failed to update announcement" },
      { status: 500 }
    );
  }
}

export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const session = await auth();
    if (!session || session.user?.role !== "admin") {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { id } = await params;

    // Check if announcement exists
    const existing = await prisma.announcement.findUnique({
      where: { announcement_id: id },
    });

    if (!existing) {
      return NextResponse.json(
        { error: "Announcement not found" },
        { status: 404 }
      );
    }

    await prisma.announcement.delete({
      where: { announcement_id: id },
    });

    // Log the action
    await prisma.systemLog.create({
      data: {
        admin_id: session.user.id,
        log_action: "Deleted announcement",
        log_details: `Deleted announcement: ${existing.announcement_title}`,
      },
    });

    return NextResponse.json({ message: "Announcement deleted successfully" });
  } catch (error) {
    console.error("Error deleting announcement:", error);
    return NextResponse.json(
      { error: "Failed to delete announcement" },
      { status: 500 }
    );
  }
}
