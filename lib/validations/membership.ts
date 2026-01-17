import { z } from "zod";

export const membershipRenewalSchema = z.object({
  membership_type_id: z.string().min(1, "Please select membership type"),
});

export type MembershipRenewalInput = z.infer<typeof membershipRenewalSchema>;
