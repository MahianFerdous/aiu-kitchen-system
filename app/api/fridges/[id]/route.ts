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

    const fridge = await prisma.fridge.findUnique({
      where: { fridge_id: id },
      include: {
        fridgeGroups: {
          include: {
            fridgeMembers: {
              include: {
                student: {
                  select: {
                    student_id: true,
                    student_name: true,
                    student_email: true,
                  },
                },
              },
            },
          },
        },
      },
    });

    if (!fridge) {
      return NextResponse.json({ error: "Fridge not found" }, { status: 404 });
    }

    // Calculate slot usage
    let usedSlots = 0;
    fridge.fridgeGroups.forEach((group) => {
      group.fridgeMembers.forEach((member) => {
        usedSlots += member.slots_taken;
      });
    });

    return NextResponse.json({
      ...fridge,
      usedSlots,
      availableSlots: fridge.fridge_capacity - usedSlots,
    });
  } catch (error) {
    console.error("Error fetching fridge:", error);
    return NextResponse.json(
      { error: "Failed to fetch fridge" },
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

    const existingFridge = await prisma.fridge.findUnique({
      where: { fridge_id: id },
    });

    if (!existingFridge) {
      return NextResponse.json({ error: "Fridge not found" }, { status: 404 });
    }

    const { fridge_status, fridge_capacity, fridge_location } = body;

    const fridge = await prisma.fridge.update({
      where: { fridge_id: id },
      data: {
        ...(fridge_status && { fridge_status }),
        ...(fridge_capacity && { fridge_capacity }),
        ...(fridge_location && { fridge_location }),
      },
    });

    // Create system log for status changes
    if (fridge_status && fridge_status !== existingFridge.fridge_status) {
      await prisma.systemLog.create({
        data: {
          log_action: "FRIDGE_STATUS_CHANGED",
          log_details: `Fridge ${fridge.fridge_number} status changed from ${existingFridge.fridge_status} to ${fridge_status}`,
          admin_id: session.user.id,
        },
      });
    }

    return NextResponse.json({ message: "Fridge updated", fridge });
  } catch (error) {
    console.error("Error updating fridge:", error);
    return NextResponse.json(
      { error: "Failed to update fridge" },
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

    const fridge = await prisma.fridge.findUnique({
      where: { fridge_id: id },
      include: {
        fridgeGroups: {
          include: {
            fridgeMembers: true,
          },
        },
      },
    });

    if (!fridge) {
      return NextResponse.json({ error: "Fridge not found" }, { status: 404 });
    }

    // Check if fridge has active members
    const hasActiveMembers = fridge.fridgeGroups.some((group) =>
      group.fridgeMembers.some((member) => member.member_access_status === "ACTIVE")
    );

    if (hasActiveMembers) {
      return NextResponse.json(
        { error: "Cannot delete fridge with active members" },
        { status: 400 }
      );
    }

    // Delete fridge groups first, then fridge
    await prisma.fridgeGroup.deleteMany({
      where: { fridge_id: id },
    });

    await prisma.fridge.delete({
      where: { fridge_id: id },
    });

    // Create system log
    await prisma.systemLog.create({
      data: {
        log_action: "FRIDGE_DELETED",
        log_details: `Deleted fridge ${fridge.fridge_number}`,
        admin_id: session.user.id,
      },
    });

    return NextResponse.json({ message: "Fridge deleted" });
  } catch (error) {
    console.error("Error deleting fridge:", error);
    return NextResponse.json(
      { error: "Failed to delete fridge" },
      { status: 500 }
    );
  }
}
