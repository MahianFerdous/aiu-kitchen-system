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
  console.log("========================================");
  console.log("[REGISTER API] POST /api/students - Registration request received");

  try {
    const body = await request.json();
    console.log("[REGISTER API] Request body:", {
      student_id: body.student_id,
      student_name: body.student_name,
      student_email: body.student_email,
      student_type: body.student_type,
      gender: body.gender,
      // Not logging password for security
    });

    const validatedData = studentRegisterSchema.parse(body);
    console.log("[REGISTER API] Validation passed successfully");

    // Check if student already exists
    console.log("[REGISTER API] Checking for duplicate student ID or email...");
    const existingStudent = await prisma.student.findFirst({
      where: {
        OR: [
          { student_id: validatedData.student_id },
          { student_email: validatedData.student_email },
        ],
      },
    });

    if (existingStudent) {
      const duplicateField = existingStudent.student_id === validatedData.student_id
        ? "Student ID"
        : "Email";
      console.log(`[REGISTER API] DUPLICATE FOUND: ${duplicateField} already exists`);
      console.log("[REGISTER API] Existing student:", {
        id: existingStudent.student_id,
        email: existingStudent.student_email,
      });
      return NextResponse.json(
        { message: `${duplicateField} already registered. Please use a different ${duplicateField.toLowerCase()}.` },
        { status: 400 }
      );
    }
    console.log("[REGISTER API] No duplicate found - proceeding with registration");

    // Hash password
    console.log("[REGISTER API] Hashing password...");
    const password_hash = await bcrypt.hash(validatedData.password, 12);

    // Create student with appropriate subtype
    console.log("[REGISTER API] Creating student in database...");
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

    console.log("[REGISTER API] SUCCESS: Student created successfully");
    console.log("[REGISTER API] New student ID:", student.student_id);
    console.log("========================================");

    return NextResponse.json(
      { message: "Registration successful", student_id: student.student_id },
      { status: 201 }
    );
  } catch (error) {
    console.error("[REGISTER API] ERROR:", error);
    console.log("========================================");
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
