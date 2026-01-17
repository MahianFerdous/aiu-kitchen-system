import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import prisma from "@/lib/prisma";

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
          select: {
            admin_id: true,
            admin_name: true,
          },
        },
      },
    });

    if (!announcement) {
      return NextResponse.json(
        { error: "Announcement not found" },
        { status: 404 }
      );
    }

    return NextResponse.json(announcement);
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

    const existingAnnouncement = await prisma.announcement.findUnique({
      where: { announcement_id: id },
    });

    if (!existingAnnouncement) {
      return NextResponse.json(
        { error: "Announcement not found" },
        { status: 404 }
      );
    }

    const {
      announcement_title,
      announcement_body,
      announcement_type,
      target_gender,
      target_fridge_id,
      start_date,
      end_date,
      is_active,
    } = body;

    const announcement = await prisma.announcement.update({
      where: { announcement_id: id },
      data: {
        ...(announcement_title && { announcement_title }),
        ...(announcement_body && { announcement_body }),
        ...(announcement_type && { announcement_type }),
        target_gender: target_gender !== undefined ? target_gender : existingAnnouncement.target_gender,
        target_fridge_id: target_fridge_id !== undefined ? target_fridge_id : existingAnnouncement.target_fridge_id,
        ...(start_date && { start_date: new Date(start_date) }),
        ...(end_date !== undefined && { end_date: end_date ? new Date(end_date) : null }),
        ...(is_active !== undefined && { is_active }),
      },
    });

    // Create system log
    await prisma.systemLog.create({
      data: {
        log_action: "ANNOUNCEMENT_UPDATED",
        log_details: `Updated announcement: ${announcement.announcement_title}`,
        admin_id: session.user.id,
      },
    });

    return NextResponse.json({ message: "Announcement updated", announcement });
  } catch (error) {
    console.error("Error updating announcement:", error);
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

    const existingAnnouncement = await prisma.announcement.findUnique({
      where: { announcement_id: id },
    });

    if (!existingAnnouncement) {
      return NextResponse.json(
        { error: "Announcement not found" },
        { status: 404 }
      );
    }

    await prisma.announcement.delete({
      where: { announcement_id: id },
    });

    // Create system log
    await prisma.systemLog.create({
      data: {
        log_action: "ANNOUNCEMENT_DELETED",
        log_details: `Deleted announcement: ${existingAnnouncement.announcement_title}`,
        admin_id: session.user.id,
      },
    });

    return NextResponse.json({ message: "Announcement deleted" });
  } catch (error) {
    console.error("Error deleting announcement:", error);
    return NextResponse.json(
      { error: "Failed to delete announcement" },
      { status: 500 }
    );
  }
}
