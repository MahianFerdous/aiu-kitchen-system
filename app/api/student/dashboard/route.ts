import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import prisma from "@/lib/prisma";

export async function GET() {
  try {
    const session = await auth();
    if (!session || session.user?.role !== "student") {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const studentId = session.user.id;

    // Get current membership
    const membership = await prisma.membership.findFirst({
      where: {
        student_id: studentId,
        membership_status: { in: ["ACTIVE", "PENDING"] },
      },
      include: {
        membershipType: true,
      },
      orderBy: { created_at: "desc" },
    });

    // Get fridge allocation
    const fridgeAllocation = await prisma.fridgeMember.findFirst({
      where: {
        student_id: studentId,
        member_access_status: "ACTIVE",
      },
      include: {
        fridgeGroup: {
          include: {
            fridge: true,
          },
        },
      },
    });

    // Get recent announcements (null target_gender means for all, or matches student's gender)
    const announcements = await prisma.announcement.findMany({
      where: {
        AND: [
          {
            OR: [
              { target_gender: null }, // For all genders
              { target_gender: session.user.gender as "MALE" | "FEMALE" },
            ],
          },
          { is_active: true },
          { start_date: { lte: new Date() } },
          {
            OR: [
              { end_date: null },
              { end_date: { gte: new Date() } },
            ],
          },
        ],
      },
      orderBy: { created_at: "desc" },
      take: 3,
    });

    // Get pending payments
    const pendingPayments = await prisma.payment.count({
      where: {
        student_id: studentId,
        payment_status: "PENDING",
      },
    });

    return NextResponse.json({
      membership: membership
        ? {
            membership_id: membership.membership_id,
            status: membership.membership_status,
            type: membership.membershipType.type_name,
            start_date: membership.start_date,
            end_date: membership.end_date,
            fee: membership.membership_fee,
          }
        : null,
      fridge: fridgeAllocation
        ? {
            fridge_number: fridgeAllocation.fridgeGroup.fridge.fridge_number,
            slots_taken: fridgeAllocation.slots_taken,
            location: fridgeAllocation.fridgeGroup.fridge.fridge_location,
          }
        : null,
      announcements: announcements.map((a) => ({
        id: a.announcement_id,
        title: a.announcement_title,
        content: a.announcement_body,
        type: a.announcement_type,
        created_at: a.created_at,
      })),
      pendingPayments,
    });
  } catch (error) {
    console.error("Error fetching dashboard data:", error);
    return NextResponse.json(
      { error: "Failed to fetch dashboard data" },
      { status: 500 }
    );
  }
}
