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
  try {
    const session = await auth();
    if (!session || session.user?.role !== "student") {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const body = await request.json();
    const validatedData = paymentSubmitSchema.parse(body);

    // Get membership details
    const membership = await prisma.membership.findUnique({
      where: { membership_id: validatedData.membership_id },
      include: { membershipType: true },
    });

    if (!membership) {
      return NextResponse.json(
        { error: "Membership not found" },
        { status: 404 }
      );
    }

    if (membership.student_id !== session.user?.id) {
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

    return NextResponse.json(
      { message: "Payment submitted successfully", payment_id: payment.payment_id },
      { status: 201 }
    );
  } catch (error) {
    console.error("Error creating payment:", error);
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
