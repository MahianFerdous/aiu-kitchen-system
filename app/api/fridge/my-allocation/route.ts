import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import prisma from "@/lib/prisma";

export async function GET() {
  try {
    const session = await auth();
    if (!session || session.user?.role !== "student") {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const allocation = await prisma.fridgeMember.findFirst({
      where: {
        student_id: session.user.id,
        member_access_status: "ACTIVE",
      },
      include: {
        fridgeGroup: {
          include: {
            fridge: true,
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
    });

    if (!allocation) {
      return NextResponse.json(null);
    }

    return NextResponse.json({
      member_id: allocation.member_id,
      slots_taken: allocation.slots_taken,
      is_leader: allocation.is_leader,
      group_id: allocation.group_id,
      fridge: {
        fridge_id: allocation.fridgeGroup.fridge.fridge_id,
        fridge_number: allocation.fridgeGroup.fridge.fridge_number,
        fridge_location: allocation.fridgeGroup.fridge.fridge_location,
        fridge_capacity: allocation.fridgeGroup.fridge.fridge_capacity,
      },
      group: {
        group_id: allocation.fridgeGroup.group_id,
        group_number: allocation.fridgeGroup.group_number,
        group_name: allocation.fridgeGroup.group_name,
        group_max_member: allocation.fridgeGroup.group_max_member,
        members: allocation.fridgeGroup.fridgeMembers
          .filter((m) => m.member_access_status === "ACTIVE")
          .map((m) => ({
            student_id: m.student.student_id,
            student_name: m.student.student_name,
            slots_taken: m.slots_taken,
            is_leader: m.is_leader,
          })),
      },
    });
  } catch (error) {
    console.error("Error fetching allocation:", error);
    return NextResponse.json(
      { error: "Failed to fetch allocation" },
      { status: 500 }
    );
  }
}
