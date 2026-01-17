import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import prisma from "@/lib/prisma";

export async function GET(request: NextRequest) {
  try {
    const session = await auth();
    if (!session) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const configs = await prisma.systemConfig.findMany();

    // Convert array to object for easier access
    const settings: Record<string, string> = {};
    configs.forEach((config) => {
      settings[config.config_key] = config.config_value;
    });

    return NextResponse.json(settings);
  } catch (error) {
    console.error("Error fetching settings:", error);
    return NextResponse.json(
      { error: "Failed to fetch settings" },
      { status: 500 }
    );
  }
}

export async function PUT(request: NextRequest) {
  try {
    const session = await auth();
    if (!session || session.user?.role !== "admin") {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const body = await request.json();
    const updates = body as Record<string, string>;

    // Upsert each setting
    for (const [key, value] of Object.entries(updates)) {
      await prisma.systemConfig.upsert({
        where: { config_key: key },
        update: { config_value: String(value) },
        create: { config_key: key, config_value: String(value) },
      });
    }

    // Create system log
    await prisma.systemLog.create({
      data: {
        log_action: "SETTINGS_UPDATED",
        log_details: `Updated settings: ${Object.keys(updates).join(", ")}`,
        admin_id: session.user.id,
      },
    });

    return NextResponse.json({ message: "Settings updated successfully" });
  } catch (error) {
    console.error("Error updating settings:", error);
    return NextResponse.json(
      { error: "Failed to update settings" },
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
    const { action } = body;

    if (action === "cleanup_expired") {
      // Get grace period from settings or use default
      const gracePeriodConfig = await prisma.systemConfig.findUnique({
        where: { config_key: "grace_period_days" },
      });
      const gracePeriodDays = gracePeriodConfig ? parseInt(gracePeriodConfig.config_value) : 5;

      const cutoffDate = new Date();
      cutoffDate.setDate(cutoffDate.getDate() - gracePeriodDays);

      // Find and update expired memberships
      const expiredMemberships = await prisma.membership.updateMany({
        where: {
          membership_status: "ACTIVE",
          end_date: { lt: cutoffDate },
        },
        data: {
          membership_status: "EXPIRED",
        },
      });

      // Create system log
      await prisma.systemLog.create({
        data: {
          log_action: "CLEANUP_EXPIRED",
          log_details: `Expired ${expiredMemberships.count} memberships beyond grace period`,
          admin_id: session.user.id,
        },
      });

      return NextResponse.json({
        message: `Cleaned up ${expiredMemberships.count} expired memberships`,
      });
    }

    return NextResponse.json({ error: "Invalid action" }, { status: 400 });
  } catch (error) {
    console.error("Error performing action:", error);
    return NextResponse.json(
      { error: "Failed to perform action" },
      { status: 500 }
    );
  }
}
