import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import prisma from "@/lib/prisma";
import bcrypt from "bcryptjs";

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const session = await auth();
    if (!session || session.user?.role !== "admin") {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { id } = await params;

    const admin = await prisma.admin.findUnique({
      where: { admin_id: id },
      select: {
        admin_id: true,
        admin_name: true,
        admin_email: true,
        admin_role: true,
        created_at: true,
        updated_at: true,
      },
    });

    if (!admin) {
      return NextResponse.json({ error: "Admin not found" }, { status: 404 });
    }

    return NextResponse.json(admin);
  } catch (error) {
    console.error("Error fetching admin:", error);
    return NextResponse.json(
      { error: "Failed to fetch admin" },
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
    if (!session || session.user?.role !== "admin") {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { id } = await params;
    const body = await request.json();

    // Only System Admin can update other admins (or self)
    const isSelf = session.user.id === id;
    const isSystemAdmin = session.user?.adminRole === "System Admin";

    if (!isSelf && !isSystemAdmin) {
      return NextResponse.json(
        { error: "You can only update your own profile" },
        { status: 403 }
      );
    }

    const existingAdmin = await prisma.admin.findUnique({
      where: { admin_id: id },
    });

    if (!existingAdmin) {
      return NextResponse.json({ error: "Admin not found" }, { status: 404 });
    }

    const { admin_name, admin_email, admin_role, password } = body;

    // Only System Admin can change roles
    if (admin_role && admin_role !== existingAdmin.admin_role && !isSystemAdmin) {
      return NextResponse.json(
        { error: "Only System Admin can change roles" },
        { status: 403 }
      );
    }

    // Check if email already exists (for other admins)
    if (admin_email && admin_email !== existingAdmin.admin_email) {
      const emailExists = await prisma.admin.findUnique({
        where: { admin_email },
      });
      if (emailExists) {
        return NextResponse.json(
          { error: "Email already in use" },
          { status: 400 }
        );
      }
    }

    const updateData: Record<string, unknown> = {};
    if (admin_name) updateData.admin_name = admin_name;
    if (admin_email) updateData.admin_email = admin_email;
    if (admin_role && isSystemAdmin) updateData.admin_role = admin_role;
    if (password) updateData.password_hash = await bcrypt.hash(password, 12);

    const admin = await prisma.admin.update({
      where: { admin_id: id },
      data: updateData,
      select: {
        admin_id: true,
        admin_name: true,
        admin_email: true,
        admin_role: true,
      },
    });

    // Create system log
    await prisma.systemLog.create({
      data: {
        log_action: "ADMIN_UPDATED",
        log_details: `Updated admin: ${admin.admin_name}`,
        admin_id: session.user.id,
      },
    });

    return NextResponse.json({ message: "Admin updated", admin });
  } catch (error) {
    console.error("Error updating admin:", error);
    return NextResponse.json(
      { error: "Failed to update admin" },
      { status: 500 }
    );
  }
}

export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const session = await auth();
    if (!session || session.user?.role !== "admin") {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    // Only System Admin can delete admins
    if (session.user?.adminRole !== "System Admin") {
      return NextResponse.json(
        { error: "Only System Admin can delete admins" },
        { status: 403 }
      );
    }

    const { id } = await params;

    // Cannot delete yourself
    if (session.user.id === id) {
      return NextResponse.json(
        { error: "Cannot delete your own account" },
        { status: 400 }
      );
    }

    const admin = await prisma.admin.findUnique({
      where: { admin_id: id },
    });

    if (!admin) {
      return NextResponse.json({ error: "Admin not found" }, { status: 404 });
    }

    await prisma.admin.delete({
      where: { admin_id: id },
    });

    // Create system log
    await prisma.systemLog.create({
      data: {
        log_action: "ADMIN_DELETED",
        log_details: `Deleted admin: ${admin.admin_name}`,
        admin_id: session.user.id,
      },
    });

    return NextResponse.json({ message: "Admin deleted" });
  } catch (error) {
    console.error("Error deleting admin:", error);
    return NextResponse.json(
      { error: "Failed to delete admin" },
      { status: 500 }
    );
  }
}
