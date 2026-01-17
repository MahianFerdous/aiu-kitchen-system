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
    const status = searchParams.get("status");

    const whereClause: Record<string, unknown> = {};

    if (gender) {
      whereClause.gender = gender;
    }

    if (status) {
      whereClause.fridge_status = status;
    }

    const fridges = await prisma.fridge.findMany({
      where: whereClause,
      include: {
        fridgeGroups: {
          include: {
            fridgeMembers: {
              include: {
                student: {
                  select: {
                    student_id: true,
                    student_name: true,
                  },
                },
              },
            },
          },
        },
      },
      orderBy: { fridge_number: "asc" },
    });

    // Calculate slot usage for each fridge and transform for frontend
    const fridgesWithUsage = fridges.map((fridge) => {
      let usedSlots = 0;

      // Transform groups to match frontend expectations
      const groups = fridge.fridgeGroups.map((group) => {
        let groupMemberCount = 0;
        group.fridgeMembers.forEach((member) => {
          usedSlots += member.slots_taken;
          groupMemberCount += member.slots_taken;
        });

        return {
          group_id: group.group_id,
          group_number: group.group_number,
          group_name: group.group_name,
          group_max_member: group.group_max_member,
          currentMembers: groupMemberCount,
          fridgeMembers: group.fridgeMembers,
        };
      });

      return {
        fridge_id: fridge.fridge_id,
        fridge_number: fridge.fridge_number,
        fridge_location: fridge.fridge_location,
        fridge_capacity: fridge.fridge_capacity,
        fridge_status: fridge.fridge_status,
        gender: fridge.gender,
        usedSlots,
        availableSlots: fridge.fridge_capacity - usedSlots,
        groups,
        fridgeGroups: fridge.fridgeGroups, // Keep original for backwards compatibility
      };
    });

    return NextResponse.json(fridgesWithUsage);
  } catch (error) {
    console.error("Error fetching fridges:", error);
    return NextResponse.json(
      { error: "Failed to fetch fridges" },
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
    const { fridge_number, fridge_location, gender } = body;

    if (!fridge_number || !fridge_location || !gender) {
      return NextResponse.json(
        { error: "Missing required fields" },
        { status: 400 }
      );
    }

    const fridge = await prisma.fridge.create({
      data: {
        fridge_number,
        fridge_location,
        gender,
        fridge_capacity: 4,
        fridge_status: "AVAILABLE",
      },
    });

    return NextResponse.json(
      { message: "Fridge created", fridge_id: fridge.fridge_id },
      { status: 201 }
    );
  } catch (error) {
    console.error("Error creating fridge:", error);
    return NextResponse.json(
      { error: "Failed to create fridge" },
      { status: 500 }
    );
  }
}
