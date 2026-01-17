import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import prisma from "@/lib/prisma";
import { nanoid } from "nanoid";

export async function GET(request: NextRequest) {
  try {
    const session = await auth();
    if (!session) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { searchParams } = new URL(request.url);
    const fridgeId = searchParams.get("fridge_id");
    const gender = searchParams.get("gender");
    const available = searchParams.get("available") === "true";

    const whereClause: Record<string, unknown> = {};

    if (fridgeId) {
      whereClause.fridge_id = fridgeId;
    }

    if (gender) {
      whereClause.fridge = {
        gender: gender,
      };
    }

    const groups = await prisma.fridgeGroup.findMany({
      where: whereClause,
      include: {
        fridge: true,
        fridgeMembers: {
          where: { member_access_status: "ACTIVE" },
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
      orderBy: { group_number: "asc" },
    });

    // Calculate slot usage and filter by availability if requested
    const groupsWithUsage = groups.map((group) => {
      const usedSlots = group.fridgeMembers.reduce(
        (sum, member) => sum + member.slots_taken,
        0
      );
      return {
        ...group,
        usedSlots,
        availableSlots: group.group_max_member - usedSlots,
      };
    });

    if (available) {
      return NextResponse.json(
        groupsWithUsage.filter((g) => g.availableSlots > 0)
      );
    }

    return NextResponse.json(groupsWithUsage);
  } catch (error) {
    console.error("Error fetching fridge groups:", error);
    return NextResponse.json(
      { error: "Failed to fetch fridge groups" },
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
    const { fridge_id, group_name, group_max_member } = body;

    if (!fridge_id) {
      return NextResponse.json(
        { error: "Fridge ID is required" },
        { status: 400 }
      );
    }

    // Verify fridge exists
    const fridge = await prisma.fridge.findUnique({
      where: { fridge_id },
      include: { fridgeGroups: true },
    });

    if (!fridge) {
      return NextResponse.json({ error: "Fridge not found" }, { status: 404 });
    }

    // Generate group number
    const groupCount = fridge.fridgeGroups.length + 1;
    const groupNumber = `${fridge.fridge_number}-G${String(groupCount).padStart(2, "0")}`;

    const group = await prisma.fridgeGroup.create({
      data: {
        group_number: groupNumber,
        group_name: group_name || `Group ${groupCount}`,
        group_max_member: group_max_member || 4,
        fridge_id,
      },
    });

    // Create system log
    await prisma.systemLog.create({
      data: {
        log_action: "FRIDGE_GROUP_CREATED",
        log_details: `Created group ${groupNumber} in fridge ${fridge.fridge_number}`,
        admin_id: session.user.id,
      },
    });

    return NextResponse.json(
      { message: "Fridge group created", group_id: group.group_id },
      { status: 201 }
    );
  } catch (error) {
    console.error("Error creating fridge group:", error);
    return NextResponse.json(
      { error: "Failed to create fridge group" },
      { status: 500 }
    );
  }
}
