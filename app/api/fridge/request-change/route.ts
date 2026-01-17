import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import prisma from "@/lib/prisma";

export async function POST(request: NextRequest) {
  try {
    const session = await auth();
    if (!session || session.user?.role !== "student") {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const body = await request.json();
    const { member_id, change_type, new_slots } = body;

    if (!member_id || !change_type) {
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

    // For REDUCE type, process immediately
    if (change_type === "REDUCE" && new_slots && new_slots < allocation.slots_taken) {
      // Calculate total slots used by other members
      const otherMembersSlots = allocation.fridgeGroup.fridgeMembers
        .filter(m => m.member_id !== member_id)
        .reduce((sum, m) => sum + m.slots_taken, 0);

      // Validate new slots count
      if (new_slots < 1) {
        return NextResponse.json(
          { error: "Minimum 1 slot required. Use cancel instead to release all slots." },
          { status: 400 }
        );
      }

      // Update the allocation
      await prisma.fridgeMember.update({
        where: { member_id },
        data: { slots_taken: new_slots },
      });

      // Get system admin for logging
      const systemAdmin = await prisma.admin.findFirst({
        where: { admin_role: "System Admin" },
      });

      if (systemAdmin) {
        await prisma.systemLog.create({
          data: {
            log_action: "FRIDGE_SLOTS_REDUCED",
            log_details: JSON.stringify({
              member_id,
              student_id: session.user.id,
              fridge_number: allocation.fridgeGroup.fridge.fridge_number,
              previous_slots: allocation.slots_taken,
              new_slots: new_slots,
              change_type: "REDUCE",
              processed_at: new Date().toISOString(),
            }),
            admin_id: systemAdmin.admin_id,
          },
        });
      }

      return NextResponse.json({
        message: "Slots reduced successfully",
        new_slots: new_slots,
        status: "COMPLETED",
      });
    }

    // For ADD type, check capacity and create pending request (requires payment)
    if (change_type === "ADD" && new_slots && new_slots > allocation.slots_taken) {
      const additionalSlots = new_slots - allocation.slots_taken;

      // Calculate total slots used by group
      const totalGroupSlots = allocation.fridgeGroup.fridgeMembers.reduce(
        (sum, m) => sum + m.slots_taken,
        0
      );
      const availableInGroup = allocation.fridgeGroup.group_max_member - totalGroupSlots;

      if (additionalSlots > availableInGroup) {
        return NextResponse.json(
          { error: `Only ${availableInGroup} additional slots available in this group` },
          { status: 400 }
        );
      }

      // Max 4 slots per person
      if (new_slots > 4) {
        return NextResponse.json(
          { error: "Maximum 4 slots per person" },
          { status: 400 }
        );
      }

      // Get system admin for logging
      const systemAdmin = await prisma.admin.findFirst({
        where: { admin_role: "System Admin" },
      });

      if (systemAdmin) {
        // Log the pending request
        await prisma.systemLog.create({
          data: {
            log_action: "FRIDGE_SLOT_ADD_REQUEST",
            log_details: JSON.stringify({
              member_id,
              student_id: session.user.id,
              fridge_number: allocation.fridgeGroup.fridge.fridge_number,
              current_slots: allocation.slots_taken,
              requested_slots: new_slots,
              additional_slots: additionalSlots,
              status: "PENDING_PAYMENT",
              requested_at: new Date().toISOString(),
            }),
            admin_id: systemAdmin.admin_id,
          },
        });
      }

      return NextResponse.json({
        message: "Additional slots request submitted. Please proceed to payment.",
        additional_slots: additionalSlots,
        redirect_to: "/fridge/add-slots",
        status: "PENDING_PAYMENT",
      });
    }

    // For other change types, just log the request
    const systemAdmin = await prisma.admin.findFirst({
      where: { admin_role: "System Admin" },
    });

    if (systemAdmin) {
      await prisma.systemLog.create({
        data: {
          log_action: `FRIDGE_SLOT_${change_type}_REQUEST`,
          log_details: JSON.stringify({
            member_id,
            student_id: session.user.id,
            fridge_number: allocation.fridgeGroup.fridge.fridge_number,
            current_slots: allocation.slots_taken,
            requested_slots: new_slots,
            change_type,
            status: "PENDING",
            requested_at: new Date().toISOString(),
          }),
          admin_id: systemAdmin.admin_id,
        },
      });
    }

    return NextResponse.json({
      message: `${change_type} request submitted successfully`,
      status: "PENDING",
    });
  } catch (error) {
    console.error("Error submitting change request:", error);
    return NextResponse.json(
      { error: "Failed to submit request" },
      { status: 500 }
    );
  }
}
