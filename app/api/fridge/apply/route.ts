import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import prisma from "@/lib/prisma";
import { FRIDGE_PRICING } from "@/lib/constants/pricing";

export async function POST(request: NextRequest) {
  console.log("========================================");
  console.log("[FRIDGE APPLY API] POST /api/fridge/apply");

  try {
    const session = await auth();
    if (!session || session.user?.role !== "student") {
      console.log("[FRIDGE APPLY API] ERROR: Unauthorized");
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    console.log("[FRIDGE APPLY API] Student:", session.user.id, session.user.name);

    const body = await request.json();
    const { group_id, slots_requested } = body;
    console.log("[FRIDGE APPLY API] Request:", { group_id, slots_requested });

    if (!group_id || !slots_requested) {
      console.log("[FRIDGE APPLY API] ERROR: Missing required fields");
      return NextResponse.json(
        { error: "Missing required fields" },
        { status: 400 }
      );
    }

    // Check if user already has an active or pending allocation
    console.log("[FRIDGE APPLY API] Checking existing allocation...");
    const existingAllocation = await prisma.fridgeMember.findFirst({
      where: {
        student_id: session.user.id,
        member_access_status: { in: ["ACTIVE", "PENDING"] },
      },
    });

    if (existingAllocation) {
      console.log("[FRIDGE APPLY API] ERROR: Already has allocation");
      return NextResponse.json(
        { error: "You already have a fridge allocation or pending request" },
        { status: 400 }
      );
    }

    // Check if user has active membership
    console.log("[FRIDGE APPLY API] Checking active membership...");
    const activeMembership = await prisma.membership.findFirst({
      where: {
        student_id: session.user.id,
        membership_status: "ACTIVE",
      },
    });

    if (!activeMembership) {
      console.log("[FRIDGE APPLY API] ERROR: No active membership");
      return NextResponse.json(
        { error: "Active membership required for fridge allocation" },
        { status: 400 }
      );
    }
    console.log("[FRIDGE APPLY API] Active membership found");

    let fridgeId: string = "";
    let actualGroupId = group_id;

    // Handle new group creation (when group_id starts with "new-")
    if (group_id.startsWith("new-")) {
      console.log("[FRIDGE APPLY API] Will create new group on approval...");
      fridgeId = group_id.replace("new-", "");

      const fridge = await prisma.fridge.findUnique({
        where: { fridge_id: fridgeId },
      });

      if (!fridge) {
        console.log("[FRIDGE APPLY API] ERROR: Fridge not found");
        return NextResponse.json({ error: "Fridge not found" }, { status: 404 });
      }

      // Check gender
      if (fridge.gender !== session.user.gender) {
        console.log("[FRIDGE APPLY API] ERROR: Wrong gender fridge");
        return NextResponse.json(
          { error: "This fridge is not for your gender" },
          { status: 400 }
        );
      }
    } else {
      // Get the group and check availability
      console.log("[FRIDGE APPLY API] Getting group:", group_id);
      const group = await prisma.fridgeGroup.findUnique({
        where: { group_id: group_id },
        include: {
          fridge: true,
          fridgeMembers: {
            where: { member_access_status: { in: ["ACTIVE", "PENDING"] } },
          },
        },
      });

      if (!group) {
        console.log("[FRIDGE APPLY API] ERROR: Group not found");
        return NextResponse.json({ error: "Group not found" }, { status: 404 });
      }

      // Check if fridge is for correct gender
      if (group.fridge.gender !== session.user.gender) {
        console.log("[FRIDGE APPLY API] ERROR: Wrong gender fridge");
        return NextResponse.json(
          { error: "This fridge is not for your gender" },
          { status: 400 }
        );
      }

      // Check if group has space
      const currentSlots = group.fridgeMembers.reduce((sum, m) => sum + m.slots_taken, 0);
      const availableSlots = group.group_max_member - currentSlots;
      console.log("[FRIDGE APPLY API] Group slots:", { currentSlots, availableSlots });

      if (slots_requested > availableSlots) {
        console.log("[FRIDGE APPLY API] ERROR: Not enough slots in group");
        return NextResponse.json(
          { error: `Only ${availableSlots} slots available in this group` },
          { status: 400 }
        );
      }

      fridgeId = group.fridge.fridge_id;
      actualGroupId = group_id;
    }

    // Calculate fridge cost
    const fridgeCost = slots_requested * FRIDGE_PRICING.PER_SLOT;
    console.log("[FRIDGE APPLY API] Fridge cost:", fridgeCost);

    // Get or create "Fridge Slot" membership type
    let fridgeMembershipType = await prisma.membershipType.findFirst({
      where: { type_name: "Fridge Slot" },
    });

    if (!fridgeMembershipType) {
      fridgeMembershipType = await prisma.membershipType.create({
        data: {
          type_name: "Fridge Slot",
          type_duration: 30, // 30 days
          type_fee: FRIDGE_PRICING.PER_SLOT,
          description: "Fridge storage slot allocation",
        },
      });
    }

    // Create a membership record for fridge payment (PENDING)
    const fridgeMembership = await prisma.membership.create({
      data: {
        student_id: session.user.id,
        membership_type_id: fridgeMembershipType.membership_type_id,
        membership_fee: fridgeCost,
        membership_duration: 30,
        membership_status: "PENDING",
      },
    });

    // Store fridge request details in system log for later processing
    await prisma.systemLog.create({
      data: {
        log_action: "FRIDGE_REQUEST_CREATED",
        log_details: JSON.stringify({
          membership_id: fridgeMembership.membership_id,
          student_id: session.user.id,
          student_name: session.user.name,
          fridge_id: fridgeId,
          group_id: actualGroupId,
          fridge_slots: slots_requested,
          fridge_cost: fridgeCost,
          is_new_group: group_id.startsWith("new-"),
        }),
        log_ip: "system",
      },
    });

    console.log("[FRIDGE APPLY API] SUCCESS: Fridge request created, membership:", fridgeMembership.membership_id);
    console.log("[FRIDGE APPLY API] User needs to complete payment");
    console.log("========================================");

    return NextResponse.json(
      {
        message: "Fridge request created. Please complete payment.",
        membership_id: fridgeMembership.membership_id,
        amount: fridgeCost,
        redirect_to: `/payments/new?membership=${fridgeMembership.membership_id}`,
      },
      { status: 201 }
    );
  } catch (error) {
    console.error("[FRIDGE APPLY API] ERROR:", error);
    console.log("========================================");
    return NextResponse.json(
      { error: "Failed to apply for fridge" },
      { status: 500 }
    );
  }
}
