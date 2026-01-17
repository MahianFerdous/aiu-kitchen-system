import { NextRequest, NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import prisma from "@/lib/prisma";
import { studentRegisterSchema } from "@/lib/validations/student";

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const gender = searchParams.get("gender");
    const status = searchParams.get("status");

    const students = await prisma.student.findMany({
      where: {
        ...(gender && { gender: gender as "MALE" | "FEMALE" }),
        ...(status && { student_status: status as "ACTIVE" | "INACTIVE" | "SUSPENDED" }),
      },
      include: {
        memberships: {
          orderBy: { created_at: "desc" },
          take: 1,
        },
        fridgeMembers: {
          include: {
            fridgeGroup: {
              include: {
                fridge: true,
              },
            },
          },
        },
      },
      orderBy: { created_at: "desc" },
    });

    return NextResponse.json(students);
  } catch (error) {
    console.error("Error fetching students:", error);
    return NextResponse.json(
      { error: "Failed to fetch students" },
      { status: 500 }
    );
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const validatedData = studentRegisterSchema.parse(body);

    // Check if student already exists
    const existingStudent = await prisma.student.findFirst({
      where: {
        OR: [
          { student_id: validatedData.student_id },
          { student_email: validatedData.student_email },
        ],
      },
    });

    if (existingStudent) {
      return NextResponse.json(
        { message: "Student ID or email already registered" },
        { status: 400 }
      );
    }

    // Hash password
    const password_hash = await bcrypt.hash(validatedData.password, 12);

    // Create student with appropriate subtype
    const student = await prisma.student.create({
      data: {
        student_id: validatedData.student_id,
        student_name: validatedData.student_name,
        student_email: validatedData.student_email,
        student_phone: validatedData.student_phone || null,
        student_type: validatedData.student_type,
        gender: validatedData.gender,
        password_hash,
        ...(validatedData.student_type === "FOUNDATION" && {
          foundation: {
            create: {
              program_name: validatedData.program_name!,
              intake_semester: validatedData.intake_semester!,
            },
          },
        }),
        ...(validatedData.student_type === "UNDERGRADUATE" && {
          undergraduate: {
            create: {
              student_year: validatedData.student_year!,
              student_major: validatedData.student_major!,
            },
          },
        }),
        ...(validatedData.student_type === "MASTER" && {
          master: {
            create: {
              student_year: validatedData.student_year!,
              student_major: validatedData.student_major!,
            },
          },
        }),
      },
    });

    return NextResponse.json(
      { message: "Registration successful", student_id: student.student_id },
      { status: 201 }
    );
  } catch (error) {
    console.error("Error creating student:", error);
    if (error instanceof Error && error.name === "ZodError") {
      return NextResponse.json(
        { message: "Validation error", errors: error },
        { status: 400 }
      );
    }
    return NextResponse.json(
      { message: "Registration failed" },
      { status: 500 }
    );
  }
}
