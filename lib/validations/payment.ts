import { z } from "zod";

export const paymentSubmitSchema = z.object({
  membership_id: z.string().min(1, "Membership ID is required"),
  tng_account_name: z
    .string()
    .min(2, "TNG account name is required")
    .max(100, "Name is too long"),
  tng_payment_time: z
    .string()
    .min(5, "Payment date and time is required"),
});

export const paymentValidationSchema = z.object({
  payment_id: z.string().min(1, "Payment ID is required"),
  validation_status: z.enum(["APPROVED", "REJECTED"], {
    required_error: "Please select approval status",
  }),
  validation_remarks: z.string().max(500, "Remarks too long").optional(),
});

export type PaymentSubmitInput = z.infer<typeof paymentSubmitSchema>;
export type PaymentValidationInput = z.infer<typeof paymentValidationSchema>;
