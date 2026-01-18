import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import prisma from "@/lib/prisma";

// Default settings if not in database
const DEFAULT_SETTINGS = {
  kitchen_only_fee: "10.00",
  fridge_slot_fee: "10.00",
  semester_fee: "100.00",
  grace_period_days: "5",
  renewal_warning_days: "7",
  max_slots_per_fridge: "4",
  max_fridges_per_student: "1",
  max_students_per_cooking_slot: "20",
  tng_account_name: "STUDENT AFFAIRS AIU",
};

export async function GET() {
  try {
    const session = await auth();
    if (!session || session.user?.role !== "admin") {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    // Fetch all system configs from database
    const configs = await prisma.systemConfig.findMany();

    // Convert to key-value object
    const settings: Record<string, string> = { ...DEFAULT_SETTINGS };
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

    // Upsert each setting
    const updates = Object.entries(body).map(([key, value]) =>
      prisma.systemConfig.upsert({
        where: { config_key: key },
        update: { config_value: String(value) },
        create: { config_key: key, config_value: String(value) },
      })
    );

    await prisma.$transaction(updates);

    // Log the action
    await prisma.systemLog.create({
      data: {
        admin_id: session.user.id,
        log_action: "Updated system settings",
        log_details: JSON.stringify(body),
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
