import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import prisma from "@/lib/prisma";
import { nanoid } from "nanoid";

export async function POST(request: NextRequest) {
  try {
    const session = await auth();
    if (!session || session.user?.role !== "student") {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const body = await request.json();
    const { member_id, tng_account_name, tng_payment_time, payment_amount } = body;

    if (!member_id || !tng_account_name || !tng_payment_time || !payment_amount) {
      return NextResponse.json(
        { error: "Missing required fields" },
        { status: 400 }
      );
    }

    // Verify the fridge member belongs to this student
    const fridgeMember = await prisma.fridgeMember.findUnique({
      where: { member_id },
      include: {
        fridgeGroup: {
          include: { fridge: true },
        },
      },
    });

    if (!fridgeMember) {
      return NextResponse.json(
        { error: "Fridge application not found" },
        { status: 404 }
      );
    }

    if (fridgeMember.student_id !== session.user.id) {
      return NextResponse.json(
        { error: "Unauthorized" },
        { status: 403 }
      );
    }

    if (fridgeMember.member_access_status === "ACTIVE") {
      return NextResponse.json(
        { error: "Fridge slot already activated" },
        { status: 400 }
      );
    }

    // Get or create TNG payment method
    let paymentMethod = await prisma.paymentMethod.findFirst({
      where: { method_name: "Touch n Go" },
    });

    if (!paymentMethod) {
      paymentMethod = await prisma.paymentMethod.create({
        data: {
          method_name: "Touch n Go",
          method_description: "Touch n Go eWallet payment",
        },
      });
    }

    // Get student's active membership
    const activeMembership = await prisma.membership.findFirst({
      where: {
        student_id: session.user.id,
        membership_status: "ACTIVE",
      },
    });

    if (!activeMembership) {
      return NextResponse.json(
        { error: "No active membership found" },
        { status: 400 }
      );
    }

    // Create payment record for fridge
    const payment = await prisma.payment.create({
      data: {
        payment_reference: `FRIDGE-${nanoid(10).toUpperCase()}`,
        payment_amount: payment_amount,
        tng_account_name: tng_account_name,
        tng_payment_time: tng_payment_time,
        student_id: session.user.id,
        membership_id: activeMembership.membership_id, // Link to active membership
        payment_method_id: paymentMethod.payment_method_id,
      },
    });

    // Log the action
    const systemAdmin = await prisma.admin.findFirst({
      where: { admin_role: "System Admin" },
    });

    if (systemAdmin) {
      await prisma.systemLog.create({
        data: {
          log_action: "FRIDGE_PAYMENT_SUBMITTED",
          log_details: JSON.stringify({
            payment_id: payment.payment_id,
            member_id: member_id,
            fridge_number: fridgeMember.fridgeGroup.fridge.fridge_number,
            slots: fridgeMember.slots_taken,
            amount: payment_amount,
            student_id: session.user.id,
          }),
          admin_id: systemAdmin.admin_id,
        },
      });
    }

    return NextResponse.json(
      {
        message: "Payment submitted successfully",
        payment_id: payment.payment_id,
      },
      { status: 201 }
    );
  } catch (error) {
    console.error("Error submitting fridge payment:", error);
    return NextResponse.json(
      { error: "Failed to submit payment" },
      { status: 500 }
    );
  }
}
