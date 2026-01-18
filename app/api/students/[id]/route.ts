import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import prisma from "@/lib/prisma";
import { z } from "zod";

const updateStudentSchema = z.object({
  phone: z.string().max(20).optional().nullable(),
});

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const session = await auth();
    if (!session) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { id } = await params;

    // Students can only view their own profile, admins can view any
    if (session.user.role === "student" && session.user.id !== id) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

    const student = await prisma.student.findUnique({
      where: { student_id: id },
      include: {
        foundation: true,
        undergraduate: true,
        master: true,
        memberships: {
          where: { membership_status: { in: ["ACTIVE", "PENDING"] } },
          orderBy: { created_at: "desc" },
          take: 1,
          include: { membershipType: true },
        },
        fridgeMembers: {
          where: { member_access_status: "ACTIVE" },
          include: {
            fridgeGroup: {
              include: { fridge: true },
            },
          },
        },
      },
    });

    if (!student) {
      return NextResponse.json({ error: "Student not found" }, { status: 404 });
    }

    // Get academic info based on student type
    let academicInfo = null;
    if (student.student_type === "FOUNDATION" && student.foundation) {
      academicInfo = {
        type: "FOUNDATION",
        programName: student.foundation.program_name,
        intakeSemester: student.foundation.intake_semester,
      };
    } else if (student.student_type === "UNDERGRADUATE" && student.undergraduate) {
      academicInfo = {
        type: "UNDERGRADUATE",
        year: student.undergraduate.student_year,
        major: student.undergraduate.student_major,
      };
    } else if (student.student_type === "MASTER" && student.master) {
      academicInfo = {
        type: "MASTER",
        year: student.master.student_year,
        major: student.master.student_major,
      };
    }

    return NextResponse.json({
      studentId: student.student_id,
      name: student.student_name,
      email: student.student_email,
      phone: student.student_phone,
      gender: student.gender,
      status: student.student_status,
      studentType: student.student_type,
      academicInfo,
      joinedDate: student.created_at,
      membership: student.memberships[0]
        ? {
            id: student.memberships[0].membership_id,
            status: student.memberships[0].membership_status,
            type: student.memberships[0].membershipType.type_name,
            startDate: student.memberships[0].start_date,
            endDate: student.memberships[0].end_date,
          }
        : null,
      fridge: student.fridgeMembers[0]
        ? {
            fridgeNumber: student.fridgeMembers[0].fridgeGroup.fridge.fridge_number,
            location: student.fridgeMembers[0].fridgeGroup.fridge.fridge_location,
            slotsTaken: student.fridgeMembers[0].slots_taken,
            groupName: student.fridgeMembers[0].fridgeGroup.group_name,
          }
        : null,
    });
  } catch (error) {
    console.error("Error fetching student:", error);
    return NextResponse.json(
      { error: "Failed to fetch student" },
      { status: 500 }
    );
  }
}

export async function PUT(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const session = await auth();
    if (!session) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { id } = await params;

    // Students can only update their own profile
    if (session.user.role === "student" && session.user.id !== id) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

    const body = await request.json();
    const validatedData = updateStudentSchema.parse(body);

    // Check if student exists
    const existing = await prisma.student.findUnique({
      where: { student_id: id },
    });

    if (!existing) {
      return NextResponse.json({ error: "Student not found" }, { status: 404 });
    }

    const updateData: Record<string, unknown> = {};
    if (validatedData.phone !== undefined) {
      updateData.student_phone = validatedData.phone;
    }

    await prisma.student.update({
      where: { student_id: id },
      data: updateData,
    });

    return NextResponse.json({ message: "Profile updated successfully" });
  } catch (error) {
    console.error("Error updating student:", error);
    if (error instanceof z.ZodError) {
      return NextResponse.json(
        { error: "Validation error", details: error.errors },
        { status: 400 }
      );
    }
    return NextResponse.json(
      { error: "Failed to update profile" },
      { status: 500 }
    );
  }
}
