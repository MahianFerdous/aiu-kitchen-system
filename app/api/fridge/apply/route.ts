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
    const { group_id, slots_requested } = body;

    if (!group_id || !slots_requested) {
      return NextResponse.json(
        { error: "Missing required fields" },
        { status: 400 }
      );
    }

    // Check if user already has an allocation
    const existingAllocation = await prisma.fridgeMember.findFirst({
      where: {
        student_id: session.user.id,
        member_access_status: "ACTIVE",
      },
    });

    if (existingAllocation) {
      return NextResponse.json(
        { error: "You already have a fridge allocation" },
        { status: 400 }
      );
    }

    // Check if user has active membership
    const activeMembership = await prisma.membership.findFirst({
      where: {
        student_id: session.user.id,
        membership_status: "ACTIVE",
      },
    });

    if (!activeMembership) {
      return NextResponse.json(
        { error: "Active membership required for fridge allocation" },
        { status: 400 }
      );
    }

    // Get the group and check availability
    const group = await prisma.fridgeGroup.findUnique({
      where: { group_id },
      include: {
        fridge: true,
        fridgeMembers: {
          where: { member_access_status: "ACTIVE" },
        },
      },
    });

    if (!group) {
      return NextResponse.json({ error: "Group not found" }, { status: 404 });
    }

    // Check if fridge is for correct gender
    if (group.fridge.gender !== session.user.gender) {
      return NextResponse.json(
        { error: "This fridge is not for your gender" },
        { status: 400 }
      );
    }

    // Check if group has space
    const currentSlots = group.fridgeMembers.reduce((sum, m) => sum + m.slots_taken, 0);
    const availableSlots = group.group_max_member - currentSlots;

    if (slots_requested > availableSlots) {
      return NextResponse.json(
        { error: `Only ${availableSlots} slots available in this group` },
        { status: 400 }
      );
    }

    // Check if fridge has space
    const fridgeMembers = await prisma.fridgeMember.findMany({
      where: {
        fridgeGroup: { fridge_id: group.fridge.fridge_id },
        member_access_status: "ACTIVE",
      },
    });

    const fridgeUsedSlots = fridgeMembers.reduce((sum, m) => sum + m.slots_taken, 0);
    if (fridgeUsedSlots + slots_requested > group.fridge.fridge_capacity) {
      return NextResponse.json(
        { error: "Fridge is full" },
        { status: 400 }
      );
    }

    // Create the fridge member
    const fridgeMember = await prisma.fridgeMember.create({
      data: {
        student_id: session.user.id,
        group_id: group_id,
        slots_taken: slots_requested,
        is_leader: group.fridgeMembers.length === 0, // First member is leader
        member_access_status: "ACTIVE",
        member_join_date: new Date(),
      },
    });

    return NextResponse.json(
      { message: "Successfully applied for fridge", member_id: fridgeMember.member_id },
      { status: 201 }
    );
  } catch (error) {
    console.error("Error applying for fridge:", error);
    return NextResponse.json(
      { error: "Failed to apply for fridge" },
      { status: 500 }
    );
  }
}
