import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import prisma from "@/lib/prisma";
import { MPH_CONFIG } from "@/lib/constants/config";

export async function GET(request: NextRequest) {
  try {
    const session = await auth();
    if (!session || session.user?.role !== "admin") {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { searchParams } = new URL(request.url);
    const gender = (searchParams.get("gender") || "MALE") as "MALE" | "FEMALE";

    // Get student counts
    const totalStudents = await prisma.student.count({
      where: { gender },
    });

    // Get active memberships count
    const activeMembers = await prisma.membership.count({
      where: {
        membership_status: "ACTIVE",
        student: { gender },
      },
    });

    // Get pending payments count
    const pendingPayments = await prisma.payment.count({
      where: {
        payment_status: "PENDING",
        student: { gender },
      },
    });

    // Get fridge statistics
    const fridges = await prisma.fridge.findMany({
      where: { gender },
      include: {
        fridgeGroups: {
          include: {
            fridgeMembers: true,
          },
        },
      },
    });

    let fridgesAvailable = 0;
    let fridgesFull = 0;
    let fridgesMaintenance = 0;
    let totalFridgeSlotsFilled = 0;

    fridges.forEach((fridge) => {
      if (fridge.fridge_status === "MAINTENANCE") {
        fridgesMaintenance++;
        return;
      }

      let usedSlots = 0;
      fridge.fridgeGroups.forEach((group) => {
        group.fridgeMembers.forEach((member) => {
          usedSlots += member.slots_taken;
        });
      });

      totalFridgeSlotsFilled += usedSlots;

      if (usedSlots >= fridge.fridge_capacity) {
        fridgesFull++;
      } else {
        fridgesAvailable++;
      }
    });

    const mphConfig = MPH_CONFIG[gender];

    const stats = {
      totalStudents,
      activeMembers,
      pendingPayments,
      fridgesAvailable,
      fridgesFull,
      fridgesMaintenance,
      kitchenCapacity: {
        filled: activeMembers,
        maximum: mphConfig.kitchenCapacity,
      },
      fridgeCapacity: {
        filled: totalFridgeSlotsFilled,
        maximum: mphConfig.fridgeCapacity,
      },
    };

    return NextResponse.json(stats);
  } catch (error) {
    console.error("Error fetching stats:", error);
    return NextResponse.json(
      { error: "Failed to fetch stats" },
      { status: 500 }
    );
  }
}
