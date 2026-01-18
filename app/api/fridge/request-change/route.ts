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
    const { member_id, change_type, current_slots, new_slots } = body;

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

    // Log the request for admin to review
    await prisma.systemLog.create({
      data: {
        log_action: `FRIDGE_SLOT_${change_type}_REQUEST`,
        log_details: JSON.stringify({
          member_id,
          student_id: session.user.id,
          fridge_number: allocation.fridgeGroup.fridge.fridge_number,
          current_slots: allocation.slots_taken,
          requested_slots: new_slots || (change_type === "REDUCE" ? allocation.slots_taken - 1 : null),
          change_type,
          status: "PENDING",
          requested_at: new Date().toISOString(),
        }),
        admin_id: null, // System generated
      },
    });

    return NextResponse.json({
      message: `${change_type === "REDUCE" ? "Slot reduction" : "Change"} request submitted successfully`,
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
