import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import prisma from "@/lib/prisma";

export async function POST(request: NextRequest) {
  try {
    const session = await auth();
    if (!session || session.user?.role !== "admin") {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const body = await request.json();
    const { action } = body;

    if (action === "clear_expired") {
      // Get grace period from settings
      const gracePeriodConfig = await prisma.systemConfig.findUnique({
        where: { config_key: "grace_period_days" },
      });
      const gracePeriodDays = gracePeriodConfig
        ? parseInt(gracePeriodConfig.config_value)
        : 5;

      // Calculate cutoff date (end_date + grace period)
      const cutoffDate = new Date();
      cutoffDate.setDate(cutoffDate.getDate() - gracePeriodDays);

      // Find expired memberships beyond grace period
      const expiredMemberships = await prisma.membership.findMany({
        where: {
          membership_status: "EXPIRED",
          end_date: { lt: cutoffDate },
        },
        select: { membership_id: true, student_id: true },
      });

      if (expiredMemberships.length === 0) {
        return NextResponse.json({
          message: "No expired records to clean up",
          deleted: 0,
        });
      }

      // Delete associated payments first, then memberships
      const membershipIds = expiredMemberships.map((m) => m.membership_id);

      // Delete payment validations for these payments
      await prisma.paymentValidation.deleteMany({
        where: {
          payment: {
            membership_id: { in: membershipIds },
          },
        },
      });

      // Delete payments
      await prisma.payment.deleteMany({
        where: { membership_id: { in: membershipIds } },
      });

      // Delete expired memberships
      const result = await prisma.membership.deleteMany({
        where: { membership_id: { in: membershipIds } },
      });

      // Also deactivate fridge members for students with no active membership
      const studentIds = [...new Set(expiredMemberships.map((m) => m.student_id))];

      for (const studentId of studentIds) {
        // Check if student has any active membership
        const activeMembership = await prisma.membership.findFirst({
          where: {
            student_id: studentId,
            membership_status: "ACTIVE",
          },
        });

        // If no active membership, deactivate fridge access
        if (!activeMembership) {
          await prisma.fridgeMember.updateMany({
            where: { student_id: studentId },
            data: { member_access_status: "INACTIVE" },
          });
        }
      }

      // Log the action
      await prisma.systemLog.create({
        data: {
          admin_id: session.user.id,
          log_action: "Cleared expired records",
          log_details: `Deleted ${result.count} expired memberships beyond grace period`,
        },
      });

      return NextResponse.json({
        message: "Cleanup completed successfully",
        deleted: result.count,
      });
    }

    if (action === "clear_old_logs") {
      // Clear logs older than 90 days
      const cutoffDate = new Date();
      cutoffDate.setDate(cutoffDate.getDate() - 90);

      const result = await prisma.systemLog.deleteMany({
        where: { log_timestamp: { lt: cutoffDate } },
      });

      // Log this action
      await prisma.systemLog.create({
        data: {
          admin_id: session.user.id,
          log_action: "Cleared old system logs",
          log_details: `Deleted ${result.count} logs older than 90 days`,
        },
      });

      return NextResponse.json({
        message: "Old logs cleared successfully",
        deleted: result.count,
      });
    }

    if (action === "clear_expired_announcements") {
      // Delete announcements that ended more than 30 days ago
      const cutoffDate = new Date();
      cutoffDate.setDate(cutoffDate.getDate() - 30);

      const result = await prisma.announcement.deleteMany({
        where: {
          end_date: { lt: cutoffDate },
        },
      });

      await prisma.systemLog.create({
        data: {
          admin_id: session.user.id,
          log_action: "Cleared expired announcements",
          log_details: `Deleted ${result.count} expired announcements`,
        },
      });

      return NextResponse.json({
        message: "Expired announcements cleared",
        deleted: result.count,
      });
    }

    return NextResponse.json({ error: "Invalid action" }, { status: 400 });
  } catch (error) {
    console.error("Error during cleanup:", error);
    return NextResponse.json(
      { error: "Cleanup failed" },
      { status: 500 }
    );
  }
}
