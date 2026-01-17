import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import prisma from "@/lib/prisma";
import bcrypt from "bcryptjs";

export async function GET(request: NextRequest) {
  try {
    const session = await auth();
    if (!session || session.user?.role !== "admin") {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const admins = await prisma.admin.findMany({
      select: {
        admin_id: true,
        admin_name: true,
        admin_email: true,
        admin_role: true,
        created_at: true,
        updated_at: true,
      },
      orderBy: { created_at: "desc" },
    });

    return NextResponse.json(admins);
  } catch (error) {
    console.error("Error fetching admins:", error);
    return NextResponse.json(
      { error: "Failed to fetch admins" },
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

    // Only System Admin can create new admins
    if (session.user?.adminRole !== "System Admin") {
      return NextResponse.json(
        { error: "Only System Admin can create new admins" },
        { status: 403 }
      );
    }

    const body = await request.json();
    const { admin_name, admin_email, admin_role, password } = body;

    if (!admin_name || !admin_email || !admin_role || !password) {
      return NextResponse.json(
        { error: "Missing required fields" },
        { status: 400 }
      );
    }

    // Check if email already exists
    const existingAdmin = await prisma.admin.findUnique({
      where: { admin_email },
    });

    if (existingAdmin) {
      return NextResponse.json(
        { error: "Email already registered" },
        { status: 400 }
      );
    }

    // Hash password
    const password_hash = await bcrypt.hash(password, 12);

    const admin = await prisma.admin.create({
      data: {
        admin_name,
        admin_email,
        admin_role,
        password_hash,
      },
    });

    // Create system log
    await prisma.systemLog.create({
      data: {
        log_action: "ADMIN_CREATED",
        log_details: `Created admin: ${admin_name} (${admin_role})`,
        admin_id: session.user.id,
      },
    });

    return NextResponse.json(
      {
        message: "Admin created",
        admin_id: admin.admin_id,
      },
      { status: 201 }
    );
  } catch (error) {
    console.error("Error creating admin:", error);
    return NextResponse.json(
      { error: "Failed to create admin" },
      { status: 500 }
    );
  }
}
