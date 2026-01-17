import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import prisma from "@/lib/prisma";

export async function GET(request: NextRequest) {
  try {
    const session = await auth();
    if (!session || session.user?.role !== "student") {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const student = await prisma.student.findUnique({
      where: { student_id: session.user.id },
      include: {
        foundation: true,
        undergraduate: true,
        master: true,
        memberships: {
          where: { membership_status: "ACTIVE" },
          take: 1,
          orderBy: { created_at: "desc" },
        },
        fridgeMembers: {
          where: { member_access_status: "ACTIVE" },
          include: {
            fridgeGroup: {
              include: {
                fridge: true,
              },
            },
          },
        },
      },
    });

    if (!student) {
      return NextResponse.json({ error: "Student not found" }, { status: 404 });
    }

    // Format student data
    const profileData = {
      student_id: student.student_id,
      student_name: student.student_name,
      student_email: student.student_email,
      student_phone: student.student_phone,
      student_type: student.student_type,
      student_status: student.student_status,
      gender: student.gender,
      created_at: student.created_at,
      // Type-specific data
      program_name: student.foundation?.program_name,
      intake_semester: student.foundation?.intake_semester,
      student_year: student.undergraduate?.student_year || student.master?.student_year,
      student_major: student.undergraduate?.student_major || student.master?.student_major,
      // Membership info
      has_active_membership: student.memberships.length > 0,
      membership: student.memberships[0] || null,
      // Fridge info
      fridge_allocation: student.fridgeMembers[0] || null,
    };

    return NextResponse.json(profileData);
  } catch (error) {
    console.error("Error fetching profile:", error);
    return NextResponse.json(
      { error: "Failed to fetch profile" },
      { status: 500 }
    );
  }
}

export async function PUT(request: NextRequest) {
  try {
    const session = await auth();
    if (!session || session.user?.role !== "student") {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const body = await request.json();
    const { student_phone } = body;

    // Only allow phone number updates for students
    const student = await prisma.student.update({
      where: { student_id: session.user.id },
      data: {
        ...(student_phone !== undefined && { student_phone }),
      },
    });

    return NextResponse.json({
      message: "Profile updated successfully",
      student: {
        student_id: student.student_id,
        student_name: student.student_name,
        student_email: student.student_email,
        student_phone: student.student_phone,
      },
    });
  } catch (error) {
    console.error("Error updating profile:", error);
    return NextResponse.json(
      { error: "Failed to update profile" },
      { status: 500 }
    );
  }
}
