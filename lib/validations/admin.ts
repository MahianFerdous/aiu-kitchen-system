import { z } from "zod";

export const adminLoginSchema = z.object({
  email: z
    .string()
    .min(1, "Email is required")
    .email("Invalid email format"),
  password: z.string().min(1, "Password is required"),
});

export const announcementSchema = z.object({
  announcement_title: z
    .string()
    .min(5, "Title must be at least 5 characters")
    .max(200, "Title is too long"),
  announcement_body: z
    .string()
    .min(10, "Body must be at least 10 characters"),
  announcement_type: z.enum(["GENERAL", "MAINTENANCE", "URGENT"], {
    required_error: "Please select announcement type",
  }),
  target_gender: z.enum(["MALE", "FEMALE"]).nullable().optional(),
  target_fridge_id: z.string().nullable().optional(),
  start_date: z.date({
    required_error: "Start date is required",
  }),
  end_date: z.date().nullable().optional(),
});

export type AdminLoginInput = z.infer<typeof adminLoginSchema>;
export type AnnouncementInput = z.infer<typeof announcementSchema>;
