import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import prisma from "@/lib/prisma";

export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const session = await auth();
    if (!session || session.user?.role !== "student") {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { id } = await params;

    // Find the membership
    const membership = await prisma.membership.findUnique({
      where: { membership_id: id },
    });

    if (!membership) {
      return NextResponse.json({ error: "Membership not found" }, { status: 404 });
    }

    // Verify ownership
    if (membership.student_id !== session.user.id) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

    // Only active memberships can be cancelled
    if (membership.membership_status !== "ACTIVE") {
      return NextResponse.json(
        { error: "Only active memberships can be cancelled" },
        { status: 400 }
      );
    }

    // Update membership status to CANCELLED
    await prisma.membership.update({
      where: { membership_id: id },
      data: { membership_status: "CANCELLED" },
    });

    return NextResponse.json({ message: "Membership cancelled successfully" });
  } catch (error) {
    console.error("Error cancelling membership:", error);
    return NextResponse.json(
      { error: "Failed to cancel membership" },
      { status: 500 }
    );
  }
}
