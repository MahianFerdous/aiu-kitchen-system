import { z } from "zod";

export const fridgeApplicationSchema = z.object({
  fridge_id: z.string().min(1, "Please select a fridge"),
  slots_requested: z
    .number()
    .min(1, "Minimum 1 slot")
    .max(4, "Maximum 4 slots"),
  group_name: z
    .string()
    .min(2, "Group name must be at least 2 characters")
    .max(100, "Group name is too long")
    .optional(),
});

export const fridgeMaintenanceSchema = z.object({
  fridge_id: z.string().min(1, "Fridge ID is required"),
  status: z.enum(["AVAILABLE", "MAINTENANCE"], {
    required_error: "Please select status",
  }),
  reason: z.string().max(500, "Reason is too long").optional(),
});

export type FridgeApplicationInput = z.infer<typeof fridgeApplicationSchema>;
export type FridgeMaintenanceInput = z.infer<typeof fridgeMaintenanceSchema>;
