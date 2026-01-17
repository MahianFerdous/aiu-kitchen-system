import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import prisma from "@/lib/prisma";
import { addDays } from "date-fns";

export async function POST(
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
    const { action, remarks } = body;

    if (!action || !["APPROVED", "REJECTED"].includes(action)) {
      return NextResponse.json(
        { error: "Invalid action" },
        { status: 400 }
      );
    }

    const payment = await prisma.payment.findUnique({
      where: { payment_id: id },
      include: {
        membership: true,
      },
    });

    if (!payment) {
      return NextResponse.json(
        { error: "Payment not found" },
        { status: 404 }
      );
    }

    if (payment.payment_status !== "PENDING") {
      return NextResponse.json(
        { error: "Payment has already been processed" },
        { status: 400 }
      );
    }

    // Use transaction to update payment and membership
    await prisma.$transaction(async (tx) => {
      // Update payment status
      await tx.payment.update({
        where: { payment_id: id },
        data: {
          payment_status: action,
        },
      });

      // Create validation record
      await tx.paymentValidation.create({
        data: {
          payment_id: id,
          admin_id: session.user!.id,
          validation_status: action,
          validation_date: new Date(),
          validation_remarks: remarks || null,
        },
      });

      // If approved, activate membership
      if (action === "APPROVED") {
        const startDate = new Date();
        const endDate = addDays(startDate, payment.membership.membership_duration);

        await tx.membership.update({
          where: { membership_id: payment.membership_id },
          data: {
            membership_status: "ACTIVE",
            start_date: startDate,
            end_date: endDate,
          },
        });
      } else {
        // If rejected, cancel membership
        await tx.membership.update({
          where: { membership_id: payment.membership_id },
          data: {
            membership_status: "CANCELLED",
          },
        });
      }

      // Create system log
      await tx.systemLog.create({
        data: {
          admin_id: session.user!.id,
          log_action: `Payment ${action.toLowerCase()}: ${payment.payment_reference}`,
          log_details: JSON.stringify({
            payment_id: id,
            student_id: payment.student_id,
            amount: payment.payment_amount,
            remarks,
          }),
        },
      });
    });

    return NextResponse.json({
      message: `Payment ${action.toLowerCase()} successfully`,
    });
  } catch (error) {
    console.error("Error validating payment:", error);
    return NextResponse.json(
      { error: "Failed to validate payment" },
      { status: 500 }
    );
  }
}
