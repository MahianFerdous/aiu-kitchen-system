import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import prisma from "@/lib/prisma";

export async function GET(request: NextRequest) {
  console.log("========================================");
  console.log("[FRIDGES API] GET /api/fridges");

  try {
    const session = await auth();
    if (!session) {
      console.log("[FRIDGES API] ERROR: Unauthorized");
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { searchParams } = new URL(request.url);
    const gender = searchParams.get("gender");
    const status = searchParams.get("status");
    const available = searchParams.get("available");

    console.log("[FRIDGES API] Filters:", { gender, status, available });

    const whereClause: Record<string, unknown> = {};

    if (gender) {
      whereClause.gender = gender;
    }

    if (status) {
      whereClause.fridge_status = status;
    }

    // Only show available fridges if available=true
    if (available === "true") {
      whereClause.fridge_status = "AVAILABLE";
    }

    console.log("[FRIDGES API] Fetching fridges from database...");
    const fridges = await prisma.fridge.findMany({
      where: whereClause,
      include: {
        fridgeGroups: {
          include: {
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
        },
      },
      orderBy: { fridge_number: "asc" },
    });

    console.log("[FRIDGES API] Found", fridges.length, "fridges");

    // Calculate slot usage and format groups for frontend
    const fridgesWithUsage = fridges.map((fridge) => {
      let usedSlots = 0;
      const groups = fridge.fridgeGroups.map((group) => {
        const currentMembers = group.fridgeMembers.reduce((sum, m) => sum + m.slots_taken, 0);
        usedSlots += currentMembers;

        return {
          group_id: group.group_id,
          group_number: group.group_number,
          group_name: group.group_name,
          group_max_member: group.group_max_member,
          currentMembers: currentMembers,
          members: group.fridgeMembers.map((m) => ({
            student_id: m.student.student_id,
            student_name: m.student.student_name,
            slots_taken: m.slots_taken,
            is_leader: m.is_leader,
          })),
        };
      });

      // If no groups exist for this fridge, create a default one
      if (groups.length === 0) {
        groups.push({
          group_id: `new-${fridge.fridge_id}`,
          group_number: "1",
          group_name: `${fridge.fridge_number} - Group 1`,
          group_max_member: fridge.fridge_capacity,
          currentMembers: 0,
          members: [],
        });
      }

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
      };
    });

    // Filter out full fridges if looking for available
    const result = available === "true"
      ? fridgesWithUsage.filter((f) => f.availableSlots > 0)
      : fridgesWithUsage;

    console.log("[FRIDGES API] Returning", result.length, "fridges");
    console.log("========================================");

    return NextResponse.json(result);
  } catch (error) {
    console.error("[FRIDGES API] ERROR:", error);
    console.log("========================================");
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
