import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import prisma from "@/lib/prisma";

export async function POST(request: NextRequest) {
  try {
    const session = await auth();
    if (!session || session.user?.role !== "student") {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const body = await request.json();
    const { member_id } = body;

    if (!member_id) {
      return NextResponse.json(
        { error: "Member ID required" },
        { status: 400 }
      );
    }

    // Get the allocation
    const allocation = await prisma.fridgeMember.findUnique({
      where: { member_id },
    });

    if (!allocation) {
      return NextResponse.json({ error: "Allocation not found" }, { status: 404 });
    }

    // Verify ownership
    if (allocation.student_id !== session.user.id) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

    // Set status to INACTIVE instead of deleting (for history)
    await prisma.fridgeMember.update({
      where: { member_id },
      data: { member_access_status: "INACTIVE" },
    });

    return NextResponse.json({ message: "Fridge allocation cancelled successfully" });
  } catch (error) {
    console.error("Error cancelling allocation:", error);
    return NextResponse.json(
      { error: "Failed to cancel allocation" },
      { status: 500 }
    );
  }
}
