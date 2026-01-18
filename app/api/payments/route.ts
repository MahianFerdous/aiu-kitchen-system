import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import prisma from "@/lib/prisma";
import { paymentSubmitSchema } from "@/lib/validations/payment";
import { nanoid } from "nanoid";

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
      whereClause.payment_status = status;
    }

    if (gender) {
      whereClause.student = {
        gender: gender,
      };
    }

    // If student, only show their payments
    if (session.user?.role === "student") {
      whereClause.student_id = session.user.id;
    }

    const payments = await prisma.payment.findMany({
      where: whereClause,
      include: {
        student: {
          select: {
            student_id: true,
            student_name: true,
            student_email: true,
            gender: true,
          },
        },
        membership: {
          include: {
            membershipType: true,
          },
        },
        paymentMethod: true,
        paymentValidation: true,
      },
      orderBy: { created_at: "desc" },
    });

    return NextResponse.json(payments);
  } catch (error) {
    console.error("Error fetching payments:", error);
    return NextResponse.json(
      { error: "Failed to fetch payments" },
      { status: 500 }
    );
  }
}

export async function POST(request: NextRequest) {
  console.log("========================================");
  console.log("[PAYMENT API] POST /api/payments - Payment submission");

  try {
    const session = await auth();
    if (!session || session.user?.role !== "student") {
      console.log("[PAYMENT API] ERROR: Unauthorized");
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    console.log("[PAYMENT API] Student:", session.user.id, session.user.name);

    const body = await request.json();
    console.log("[PAYMENT API] Request body:", body);
    const validatedData = paymentSubmitSchema.parse(body);

    // Get membership details
    console.log("[PAYMENT API] Getting membership:", validatedData.membership_id);
    const membership = await prisma.membership.findUnique({
      where: { membership_id: validatedData.membership_id },
      include: { membershipType: true },
    });

    if (!membership) {
      console.log("[PAYMENT API] ERROR: Membership not found");
      return NextResponse.json(
        { error: "Membership not found" },
        { status: 404 }
      );
    }

    if (membership.student_id !== session.user?.id) {
      console.log("[PAYMENT API] ERROR: Membership belongs to different student");
      return NextResponse.json(
        { error: "Unauthorized" },
        { status: 403 }
      );
    }

    // Get TNG payment method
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

    // Create payment record
    console.log("[PAYMENT API] Creating payment record...");
    const payment = await prisma.payment.create({
      data: {
        payment_reference: `PAY-${nanoid(10).toUpperCase()}`,
        payment_amount: membership.membership_fee,
        tng_account_name: validatedData.tng_account_name,
        tng_payment_time: validatedData.tng_payment_time,
        student_id: session.user.id,
        membership_id: validatedData.membership_id,
        payment_method_id: paymentMethod.payment_method_id,
      },
    });

    // Create system log for admin visibility
    await prisma.systemLog.create({
      data: {
        log_action: `New payment submitted: ${payment.payment_reference} by ${session.user.name}`,
        log_details: JSON.stringify({
          payment_id: payment.payment_id,
          payment_reference: payment.payment_reference,
          amount: membership.membership_fee,
          student_id: session.user.id,
          student_name: session.user.name,
          membership_id: membership.membership_id,
          tng_account_name: validatedData.tng_account_name,
          tng_payment_time: validatedData.tng_payment_time,
        }),
        log_ip: "system",
        admin_id: null,
      },
    });

    console.log("[PAYMENT API] SUCCESS: Payment created", payment.payment_id);
    console.log("[PAYMENT API] Reference:", payment.payment_reference);
    console.log("========================================");

    return NextResponse.json(
      { message: "Payment submitted successfully", payment_id: payment.payment_id },
      { status: 201 }
    );
  } catch (error) {
    console.error("[PAYMENT API] ERROR:", error);
    console.log("========================================");
    if (error instanceof Error && error.name === "ZodError") {
      return NextResponse.json(
        { message: "Validation error", errors: error },
        { status: 400 }
      );
    }
    return NextResponse.json(
      { message: "Failed to submit payment" },
      { status: 500 }
    );
  }
}
