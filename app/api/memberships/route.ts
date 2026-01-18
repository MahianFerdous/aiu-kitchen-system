import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import prisma from "@/lib/prisma";
import { GRACE_PERIOD_DAYS, RENEWAL_WINDOW_DAYS, FRIDGE_PRICING } from "@/lib/constants/pricing";
import { differenceInDays, addDays } from "date-fns";

export async function GET(request: NextRequest) {
  try {
    const session = await auth();
    if (!session) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { searchParams } = new URL(request.url);
    const status = searchParams.get("status");
    const gender = searchParams.get("gender");

    const whereClause: Record<string, unknown> = {};

    if (status) {
      whereClause.membership_status = status;
    }

    if (gender) {
      whereClause.student = {
        gender: gender,
      };
    }

    // If student, only show their memberships
    if (session.user?.role === "student") {
      whereClause.student_id = session.user.id;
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

    return NextResponse.json(memberships);
  } catch (error) {
    console.error("Error fetching memberships:", error);
    return NextResponse.json(
      { error: "Failed to fetch memberships" },
      { status: 500 }
    );
  }
}

export async function POST(request: NextRequest) {
  console.log("========================================");
  console.log("[MEMBERSHIPS API] POST /api/memberships - Creating membership");

  try {
    const session = await auth();
    if (!session || session.user?.role !== "student") {
      console.log("[MEMBERSHIPS API] ERROR: Unauthorized");
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    console.log("[MEMBERSHIPS API] Student:", session.user.id, session.user.name);

    const body = await request.json();
    const { membership_type_id, include_fridge, fridge_slots, new_fridge_group_id } = body;
    console.log("[MEMBERSHIPS API] Request:", { membership_type_id, include_fridge, fridge_slots, new_fridge_group_id });

    // Get membership type
    const membershipType = await prisma.membershipType.findUnique({
      where: { membership_type_id },
    });

    if (!membershipType) {
      return NextResponse.json(
        { error: "Invalid membership type" },
        { status: 400 }
      );
    }

    // Get current membership status
    const currentMembership = await prisma.membership.findFirst({
      where: {
        student_id: session.user.id,
        membership_status: "ACTIVE",
      },
      orderBy: { end_date: "desc" },
    });

    // Check for pending renewal already
    const pendingRenewal = await prisma.membership.findFirst({
      where: {
        student_id: session.user.id,
        membership_status: "PENDING",
      },
    });

    if (pendingRenewal) {
      return NextResponse.json(
        { error: "You already have a pending renewal. Please complete payment first." },
        { status: 400 }
      );
    }

    const now = new Date();
    let startDate: Date;
    let canRenew = false;
    let renewalReason = "";

    if (currentMembership && currentMembership.end_date) {
      const endDate = new Date(currentMembership.end_date);
      const daysUntilExpiry = differenceInDays(endDate, now);
      const daysSinceExpiry = differenceInDays(now, endDate);

      console.log("Renewal check:", {
        endDate: endDate.toISOString(),
        now: now.toISOString(),
        daysUntilExpiry,
        daysSinceExpiry,
        RENEWAL_WINDOW_DAYS,
      });

      if (daysUntilExpiry > RENEWAL_WINDOW_DAYS) {
        // Too early to renew
        const renewalOpensDate = addDays(endDate, -RENEWAL_WINDOW_DAYS);
        return NextResponse.json(
          {
            error: `Renewal window opens ${RENEWAL_WINDOW_DAYS} days before expiry. You can renew from ${renewalOpensDate.toLocaleDateString()}.`,
            days_until_renewal_window: daysUntilExpiry - RENEWAL_WINDOW_DAYS,
          },
          { status: 400 }
        );
      } else if (daysUntilExpiry >= 0) {
        // Within renewal window - renew for next month
        canRenew = true;
        startDate = addDays(currentMembership.end_date, 1);
        renewalReason = "renewal_before_expiry";
      } else if (daysSinceExpiry <= GRACE_PERIOD_DAYS) {
        // In grace period - can still renew
        canRenew = true;
        startDate = now; // Start immediately since expired
        renewalReason = "renewal_grace_period";
      } else {
        // Past grace period - membership was cancelled
        // Mark old membership as expired if not already
        if (currentMembership.membership_status === "ACTIVE") {
          await prisma.membership.update({
            where: { membership_id: currentMembership.membership_id },
            data: { membership_status: "EXPIRED" },
          });
        }
        // They can apply as new
        canRenew = true;
        startDate = now;
        renewalReason = "new_after_expiry";
      }
    } else {
      // No active membership - new application
      canRenew = true;
      startDate = now;
      renewalReason = "new_member";
    }

    if (!canRenew) {
      return NextResponse.json(
        { error: "Cannot renew at this time" },
        { status: 400 }
      );
    }

    // Calculate total fee (kitchen + fridge if applicable)
    // Convert to Number to avoid string concatenation (Prisma Decimal serializes as string)
    let totalFee = Number(membershipType.type_fee);
    if (include_fridge && fridge_slots > 0) {
      totalFee += fridge_slots * FRIDGE_PRICING.PER_SLOT;
    }

    // Create renewal membership
    const membership = await prisma.membership.create({
      data: {
        student_id: session.user.id,
        membership_type_id,
        membership_fee: totalFee,
        membership_duration: membershipType.type_duration,
        membership_status: "PENDING",
        start_date: startDate,
        end_date: addDays(startDate, membershipType.type_duration - 1),
      },
    });

    // Log the renewal with fridge info for later processing
    await prisma.systemLog.create({
      data: {
        log_action: "MEMBERSHIP_RENEWAL_CREATED",
        log_details: JSON.stringify({
          membership_id: membership.membership_id,
          student_id: session.user.id,
          reason: renewalReason,
          total_fee: totalFee,
          include_fridge,
          fridge_slots: fridge_slots || 0,
          new_fridge_group_id: new_fridge_group_id || null,
          start_date: startDate,
        }),
        admin_id: null,
      },
    });

    console.log("[MEMBERSHIPS API] SUCCESS: Membership created", membership.membership_id);
    console.log("========================================");

    return NextResponse.json(
      {
        message: "Renewal created successfully",
        membership_id: membership.membership_id,
        total_fee: totalFee,
        start_date: startDate,
      },
      { status: 201 }
    );
  } catch (error) {
    console.error("[MEMBERSHIPS API] ERROR:", error);
    console.log("========================================");
    return NextResponse.json(
      { error: "Failed to create membership" },
      { status: 500 }
    );
  }
}
