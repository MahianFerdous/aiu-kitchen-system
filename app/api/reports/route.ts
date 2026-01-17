import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import prisma from "@/lib/prisma";

export async function GET(request: NextRequest) {
  try {
    const session = await auth();
    if (!session || session.user?.role !== "admin") {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { searchParams } = new URL(request.url);
    const reportType = searchParams.get("type");
    const gender = searchParams.get("gender");

    // Generate report data based on type
    if (reportType === "students") {
      const whereClause: Record<string, unknown> = {};
      if (gender) whereClause.gender = gender;

      const students = await prisma.student.findMany({
        where: whereClause,
        include: {
          memberships: {
            where: { membership_status: "ACTIVE" },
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

      return NextResponse.json({
        type: "students",
        generated_at: new Date(),
        total_count: students.length,
        data: students.map((s) => ({
          student_id: s.student_id,
          student_name: s.student_name,
          student_email: s.student_email,
          gender: s.gender,
          student_type: s.student_type,
          student_status: s.student_status,
          has_active_membership: s.memberships.length > 0,
          fridge_allocation: s.fridgeMembers[0]?.fridgeGroup?.fridge?.fridge_number || null,
        })),
      });
    }

    if (reportType === "memberships") {
      const whereClause: Record<string, unknown> = {};
      if (gender) {
        whereClause.student = { gender };
      }

      const memberships = await prisma.membership.findMany({
        where: whereClause,
        include: {
          student: {
            select: {
              student_id: true,
              student_name: true,
              gender: true,
            },
          },
          membershipType: true,
          payments: {
            orderBy: { created_at: "desc" },
            take: 1,
          },
        },
        orderBy: { created_at: "desc" },
      });

      const statusCounts = {
        ACTIVE: memberships.filter((m) => m.membership_status === "ACTIVE").length,
        PENDING: memberships.filter((m) => m.membership_status === "PENDING").length,
        EXPIRED: memberships.filter((m) => m.membership_status === "EXPIRED").length,
        CANCELLED: memberships.filter((m) => m.membership_status === "CANCELLED").length,
      };

      return NextResponse.json({
        type: "memberships",
        generated_at: new Date(),
        total_count: memberships.length,
        status_breakdown: statusCounts,
        data: memberships,
      });
    }

    if (reportType === "payments") {
      const whereClause: Record<string, unknown> = {};
      if (gender) {
        whereClause.student = { gender };
      }

      const payments = await prisma.payment.findMany({
        where: whereClause,
        include: {
          student: {
            select: {
              student_id: true,
              student_name: true,
              gender: true,
            },
          },
          paymentMethod: true,
          paymentValidation: true,
        },
        orderBy: { created_at: "desc" },
      });

      const statusCounts = {
        PENDING: payments.filter((p) => p.payment_status === "PENDING").length,
        APPROVED: payments.filter((p) => p.payment_status === "APPROVED").length,
        REJECTED: payments.filter((p) => p.payment_status === "REJECTED").length,
      };

      const totalApproved = payments
        .filter((p) => p.payment_status === "APPROVED")
        .reduce((sum, p) => sum + Number(p.payment_amount), 0);

      return NextResponse.json({
        type: "payments",
        generated_at: new Date(),
        total_count: payments.length,
        status_breakdown: statusCounts,
        total_approved_amount: totalApproved,
        data: payments,
      });
    }

    if (reportType === "fridges") {
      const whereClause: Record<string, unknown> = {};
      if (gender) whereClause.gender = gender;

      const fridges = await prisma.fridge.findMany({
        where: whereClause,
        include: {
          fridgeGroups: {
            include: {
              fridgeMembers: {
                where: { member_access_status: "ACTIVE" },
              },
            },
          },
        },
      });

      const fridgeStats = fridges.map((f) => {
        const usedSlots = f.fridgeGroups.reduce(
          (sum, g) => sum + g.fridgeMembers.reduce((s, m) => s + m.slots_taken, 0),
          0
        );
        return {
          fridge_id: f.fridge_id,
          fridge_number: f.fridge_number,
          fridge_location: f.fridge_location,
          gender: f.gender,
          fridge_status: f.fridge_status,
          capacity: f.fridge_capacity,
          used_slots: usedSlots,
          available_slots: f.fridge_capacity - usedSlots,
          utilization_rate: ((usedSlots / f.fridge_capacity) * 100).toFixed(1),
        };
      });

      const statusCounts = {
        AVAILABLE: fridges.filter((f) => f.fridge_status === "AVAILABLE").length,
        FULL: fridges.filter((f) => f.fridge_status === "FULL").length,
        MAINTENANCE: fridges.filter((f) => f.fridge_status === "MAINTENANCE").length,
      };

      return NextResponse.json({
        type: "fridges",
        generated_at: new Date(),
        total_count: fridges.length,
        status_breakdown: statusCounts,
        data: fridgeStats,
      });
    }

    // Return saved reports if no type specified
    const reports = await prisma.report.findMany({
      include: {
        admin: {
          select: {
            admin_name: true,
          },
        },
      },
      orderBy: { report_created_date: "desc" },
      take: 50,
    });

    return NextResponse.json(reports);
  } catch (error) {
    console.error("Error generating report:", error);
    return NextResponse.json(
      { error: "Failed to generate report" },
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

    const body = await request.json();
    const { report_type, report_title, report_data } = body;

    if (!report_type || !report_title) {
      return NextResponse.json(
        { error: "Missing required fields" },
        { status: 400 }
      );
    }

    const report = await prisma.report.create({
      data: {
        report_type,
        report_title,
        report_data: JSON.stringify(report_data || {}),
        admin_id: session.user.id,
      },
    });

    return NextResponse.json(
      { message: "Report saved", report_id: report.report_id },
      { status: 201 }
    );
  } catch (error) {
    console.error("Error saving report:", error);
    return NextResponse.json(
      { error: "Failed to save report" },
      { status: 500 }
    );
  }
}
