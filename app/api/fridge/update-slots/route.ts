import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import prisma from "@/lib/prisma";
import { FRIDGE_PRICING } from "@/lib/constants/pricing";

export async function POST(request: NextRequest) {
  try {
    const session = await auth();
    if (!session || session.user?.role !== "student") {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const body = await request.json();
    const { member_id, new_slots } = body;

    if (!member_id || !new_slots || new_slots < 1 || new_slots > FRIDGE_PRICING.MAX_SLOTS) {
      return NextResponse.json(
        { error: "Invalid slot count" },
        { status: 400 }
      );
    }

    // Get current allocation
    const allocation = await prisma.fridgeMember.findUnique({
      where: { member_id },
      include: {
        fridgeGroup: {
          include: {
            fridge: true,
            fridgeMembers: {
              where: { member_access_status: "ACTIVE" },
            },
          },
        },
      },
    });

    if (!allocation) {
      return NextResponse.json({ error: "Allocation not found" }, { status: 404 });
    }

    // Verify ownership
    if (allocation.student_id !== session.user.id) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

    // Calculate available slots
    const totalGroupSlots = allocation.fridgeGroup.fridgeMembers.reduce(
      (sum, m) => sum + m.slots_taken,
      0
    );
    const otherMembersSlots = totalGroupSlots - allocation.slots_taken;
    const maxAvailable = allocation.fridgeGroup.group_max_member - otherMembersSlots;

    if (new_slots > maxAvailable) {
      return NextResponse.json(
        { error: `Only ${maxAvailable} slots available in this group` },
        { status: 400 }
      );
    }

    // Update slots
    await prisma.fridgeMember.update({
      where: { member_id },
      data: { slots_taken: new_slots },
    });

    return NextResponse.json({ message: "Slots updated successfully", new_slots });
  } catch (error) {
    console.error("Error updating slots:", error);
    return NextResponse.json(
      { error: "Failed to update slots" },
      { status: 500 }
    );
  }
}
