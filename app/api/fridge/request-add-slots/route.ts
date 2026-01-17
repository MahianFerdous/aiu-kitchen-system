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
    const { member_id, additional_slots } = body;

    if (!member_id || !additional_slots || additional_slots < 1) {
      return NextResponse.json(
        { error: "Invalid request" },
        { status: 400 }
      );
    }

    // Get current allocation
    const allocation = await prisma.fridgeMember.findUnique({
      where: { member_id },
      include: {
        fridgeGroup: {
          include: {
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

    // Check if can add more slots
    const totalGroupSlots = allocation.fridgeGroup.fridgeMembers.reduce(
      (sum, m) => sum + m.slots_taken,
      0
    );
    const availableInGroup = allocation.fridgeGroup.group_max_member - totalGroupSlots;
    const newTotalSlots = allocation.slots_taken + additional_slots;

    if (additional_slots > availableInGroup) {
      return NextResponse.json(
        { error: `Only ${availableInGroup} slots available in this group` },
        { status: 400 }
      );
    }

    if (newTotalSlots > FRIDGE_PRICING.MAX_SLOTS) {
      return NextResponse.json(
        { error: `Cannot exceed ${FRIDGE_PRICING.MAX_SLOTS} slots per person` },
        { status: 400 }
      );
    }

    // Calculate cost
    const additionalCost = additional_slots * FRIDGE_PRICING.PER_SLOT;

    // Get membership type for fridge slot
    let fridgeSlotType = await prisma.membershipType.findFirst({
      where: { type_name: "Fridge Slot" },
    });

    // Create membership type if doesn't exist
    if (!fridgeSlotType) {
      fridgeSlotType = await prisma.membershipType.create({
        data: {
          type_name: "Fridge Slot",
          type_duration: 30,
          type_fee: FRIDGE_PRICING.PER_SLOT,
          description: "Additional fridge slot - RM10/slot/month",
        },
      });
    }

    // Create a membership entry for the fridge slot payment
    const membership = await prisma.membership.create({
      data: {
        student_id: session.user.id,
        membership_type_id: fridgeSlotType.membership_type_id,
        membership_status: "PENDING",
        membership_fee: additionalCost,
        membership_duration: 30,
        // Store the additional info in a metadata-like way using notes
      },
    });

    // Create a pending fridge slot request (store in system log or separate table)
    await prisma.systemLog.create({
      data: {
        log_action: "FRIDGE_SLOT_REQUEST",
        log_details: JSON.stringify({
          member_id,
          current_slots: allocation.slots_taken,
          additional_slots,
          new_total: newTotalSlots,
          membership_id: membership.membership_id,
          student_id: session.user.id,
        }),
        admin_id: null, // System generated
      },
    });

    return NextResponse.json({
      message: "Slot request created",
      membership_id: membership.membership_id,
      additional_slots,
      cost: additionalCost,
    });
  } catch (error) {
    console.error("Error requesting slots:", error);
    return NextResponse.json(
      { error: "Failed to request additional slots" },
      { status: 500 }
    );
  }
}
