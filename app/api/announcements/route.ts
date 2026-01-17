import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import prisma from "@/lib/prisma";

export async function GET(request: NextRequest) {
  try {
    const session = await auth();
    if (!session) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { searchParams } = new URL(request.url);
    const gender = searchParams.get("gender");
    const activeOnly = searchParams.get("active") === "true";

    const whereClause: Record<string, unknown> = {};

    if (activeOnly) {
      whereClause.is_active = true;
      whereClause.start_date = { lte: new Date() };
      whereClause.OR = [
        { end_date: null },
        { end_date: { gte: new Date() } },
      ];
    }

    // Filter by target gender (null means for all)
    if (gender && session.user?.role === "student") {
      whereClause.OR = [
        { target_gender: null },
        { target_gender: gender },
      ];
    }

    const announcements = await prisma.announcement.findMany({
      where: whereClause,
      include: {
        admin: {
          select: {
            admin_id: true,
            admin_name: true,
          },
        },
      },
      orderBy: { created_at: "desc" },
    });

    return NextResponse.json(announcements);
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
    const {
      announcement_title,
      announcement_body,
      announcement_type,
      target_gender,
      target_fridge_id,
      start_date,
      end_date,
    } = body;

    if (!announcement_title || !announcement_body || !announcement_type) {
      return NextResponse.json(
        { error: "Missing required fields" },
        { status: 400 }
      );
    }

    const announcement = await prisma.announcement.create({
      data: {
        announcement_title,
        announcement_body,
        announcement_type,
        target_gender: target_gender || null,
        target_fridge_id: target_fridge_id || null,
        start_date: start_date ? new Date(start_date) : new Date(),
        end_date: end_date ? new Date(end_date) : null,
        is_active: true,
        admin_id: session.user.id,
      },
    });

    // Create system log
    await prisma.systemLog.create({
      data: {
        log_action: "ANNOUNCEMENT_CREATED",
        log_details: `Created announcement: ${announcement_title}`,
        admin_id: session.user.id,
      },
    });

    return NextResponse.json(
      { message: "Announcement created", announcement_id: announcement.announcement_id },
      { status: 201 }
    );
  } catch (error) {
    console.error("Error creating announcement:", error);
    return NextResponse.json(
      { error: "Failed to create announcement" },
      { status: 500 }
    );
  }
}
