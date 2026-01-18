import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import prisma from "@/lib/prisma";
import { addDays } from "date-fns";

export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  console.log("========================================");
  console.log("[PAYMENT VALIDATE API] POST /api/payments/[id]/validate");

  try {
    const session = await auth();
    if (!session || session.user?.role !== "admin") {
      console.log("[PAYMENT VALIDATE API] ERROR: Unauthorized");
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { id } = await params;
    console.log("[PAYMENT VALIDATE API] Payment ID:", id);
    console.log("[PAYMENT VALIDATE API] Admin:", session.user.id, session.user.name);

    const body = await request.json();
    const { action, remarks } = body;
    console.log("[PAYMENT VALIDATE API] Action:", action, "Remarks:", remarks);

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

        // Check if there's a pending fridge allocation for this membership
        // First check for FRIDGE_REQUEST_CREATED (standalone fridge requests)
        const fridgeRequestLog = await tx.systemLog.findFirst({
          where: {
            log_action: "FRIDGE_REQUEST_CREATED",
            log_details: {
              contains: payment.membership_id,
            },
          },
          orderBy: { log_timestamp: "desc" },
        });

        if (fridgeRequestLog) {
          try {
            const logDetails = JSON.parse(fridgeRequestLog.log_details || "{}");
            console.log("[PAYMENT VALIDATE API] Fridge request log details:", logDetails);

            if (logDetails.group_id && logDetails.fridge_slots > 0) {
              console.log("[PAYMENT VALIDATE API] Creating fridge allocation from fridge request...");

              let actualGroupId = logDetails.group_id;

              // Check if the group_id starts with "new-" (needs new group creation)
              if (actualGroupId.startsWith("new-")) {
                const fridgeId = logDetails.fridge_id || actualGroupId.replace("new-", "");
                const fridge = await tx.fridge.findUnique({ where: { fridge_id: fridgeId } });

                if (fridge) {
                  const { nanoid } = await import("nanoid");
                  const groupNumber = `G-${fridge.gender === "MALE" ? "M" : "F"}-${nanoid(6).toUpperCase()}`;
                  const newGroup = await tx.fridgeGroup.create({
                    data: {
                      group_number: groupNumber,
                      group_name: `${fridge.fridge_number} - New Group`,
                      group_max_member: fridge.fridge_capacity,
                      fridge_id: fridgeId,
                    },
                  });
                  actualGroupId = newGroup.group_id;
                  console.log("[PAYMENT VALIDATE API] Created new group:", actualGroupId);
                }
              }

              // Create fridge member
              await tx.fridgeMember.create({
                data: {
                  student_id: payment.student_id,
                  group_id: actualGroupId,
                  slots_taken: logDetails.fridge_slots,
                  is_leader: true,
                  member_access_status: "ACTIVE",
                  member_join_date: new Date(),
                },
              });

              console.log("[PAYMENT VALIDATE API] Fridge allocation created for student:", payment.student_id);
            }
          } catch (parseError) {
            console.error("[PAYMENT VALIDATE API] Error parsing fridge request log:", parseError);
          }
        } else {
          // Check for MEMBERSHIP_RENEWAL_CREATED (membership + fridge combo)
          const membershipLog = await tx.systemLog.findFirst({
            where: {
              log_action: "MEMBERSHIP_RENEWAL_CREATED",
              log_details: {
                contains: payment.membership_id,
              },
            },
            orderBy: { log_timestamp: "desc" },
          });

          if (membershipLog) {
            try {
              const logDetails = JSON.parse(membershipLog.log_details || "{}");
              console.log("[PAYMENT VALIDATE API] Membership log details:", logDetails);

              if (logDetails.new_fridge_group_id && logDetails.fridge_slots > 0) {
                console.log("[PAYMENT VALIDATE API] Creating fridge allocation from membership...");

                let actualGroupId = logDetails.new_fridge_group_id;

                if (actualGroupId.startsWith("new-")) {
                  const fridgeId = actualGroupId.replace("new-", "");
                  const fridge = await tx.fridge.findUnique({ where: { fridge_id: fridgeId } });

                  if (fridge) {
                    const { nanoid } = await import("nanoid");
                    const groupNumber = `G-${fridge.gender === "MALE" ? "M" : "F"}-${nanoid(6).toUpperCase()}`;
                    const newGroup = await tx.fridgeGroup.create({
                      data: {
                        group_number: groupNumber,
                        group_name: `${fridge.fridge_number} - New Group`,
                        group_max_member: fridge.fridge_capacity,
                        fridge_id: fridgeId,
                      },
                    });
                    actualGroupId = newGroup.group_id;
                    console.log("[PAYMENT VALIDATE API] Created new group:", actualGroupId);
                  }
                }

                // Create fridge member
                await tx.fridgeMember.create({
                  data: {
                    student_id: payment.student_id,
                    group_id: actualGroupId,
                    slots_taken: logDetails.fridge_slots,
                    is_leader: true,
                    member_access_status: "ACTIVE",
                    member_join_date: new Date(),
                  },
                });

                console.log("[PAYMENT VALIDATE API] Fridge allocation created for student:", payment.student_id);
              }
            } catch (parseError) {
              console.error("[PAYMENT VALIDATE API] Error parsing log details:", parseError);
            }
          }
        }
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

    console.log("[PAYMENT VALIDATE API] SUCCESS: Payment", action.toLowerCase());
    console.log("========================================");

    return NextResponse.json({
      message: `Payment ${action.toLowerCase()} successfully`,
    });
  } catch (error) {
    console.error("[PAYMENT VALIDATE API] ERROR:", error);
    console.log("========================================");
    return NextResponse.json(
      { error: "Failed to validate payment" },
      { status: 500 }
    );
  }
}
