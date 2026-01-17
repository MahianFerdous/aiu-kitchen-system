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

    const group = await prisma.fridgeGroup.findUnique({
      where: { group_id: id },
      include: {
        fridge: true,
        fridgeMembers: {
          include: {
            student: {
              select: {
                student_id: true,
                student_name: true,
                student_email: true,
                gender: true,
              },
            },
          },
        },
      },
    });

    if (!group) {
      return NextResponse.json({ error: "Group not found" }, { status: 404 });
    }

    const usedSlots = group.fridgeMembers.reduce(
      (sum, member) => sum + member.slots_taken,
      0
    );

    return NextResponse.json({
      ...group,
      usedSlots,
      availableSlots: group.group_max_member - usedSlots,
    });
  } catch (error) {
    console.error("Error fetching fridge group:", error);
    return NextResponse.json(
      { error: "Failed to fetch fridge group" },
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

    const existingGroup = await prisma.fridgeGroup.findUnique({
      where: { group_id: id },
    });

    if (!existingGroup) {
      return NextResponse.json({ error: "Group not found" }, { status: 404 });
    }

    const { group_name, group_max_member } = body;

    const group = await prisma.fridgeGroup.update({
      where: { group_id: id },
      data: {
        ...(group_name && { group_name }),
        ...(group_max_member && { group_max_member }),
      },
    });

    return NextResponse.json({ message: "Group updated", group });
  } catch (error) {
    console.error("Error updating fridge group:", error);
    return NextResponse.json(
      { error: "Failed to update fridge group" },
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

    const group = await prisma.fridgeGroup.findUnique({
      where: { group_id: id },
      include: {
        fridgeMembers: {
          where: { member_access_status: "ACTIVE" },
        },
      },
    });

    if (!group) {
      return NextResponse.json({ error: "Group not found" }, { status: 404 });
    }

    if (group.fridgeMembers.length > 0) {
      return NextResponse.json(
        { error: "Cannot delete group with active members" },
        { status: 400 }
      );
    }

    await prisma.fridgeGroup.delete({
      where: { group_id: id },
    });

    // Create system log
    await prisma.systemLog.create({
      data: {
        log_action: "FRIDGE_GROUP_DELETED",
        log_details: `Deleted group ${group.group_number}`,
        admin_id: session.user.id,
      },
    });

    return NextResponse.json({ message: "Group deleted" });
  } catch (error) {
    console.error("Error deleting fridge group:", error);
    return NextResponse.json(
      { error: "Failed to delete fridge group" },
      { status: 500 }
    );
  }
}
