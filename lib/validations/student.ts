import { z } from "zod";

export const studentLoginSchema = z.object({
  email: z
    .string()
    .min(1, "Email is required")
    .email("Invalid email format")
    .refine((email) => email.endsWith("@student.aiu.edu.my") || email.endsWith("@aiu.edu.my"), {
      message: "Must use AIU email (@student.aiu.edu.my)",
    }),
  password: z.string().min(1, "Password is required"),
});

export const studentRegisterSchema = z
  .object({
    student_id: z
      .string()
      .min(1, "Student ID is required")
      .regex(/^[A-Z0-9]+$/, "Invalid student ID format"),
    student_name: z
      .string()
      .min(2, "Name must be at least 2 characters")
      .max(100, "Name is too long"),
    student_email: z
      .string()
      .min(1, "Email is required")
      .email("Invalid email format")
      .refine((email) => email.endsWith("@student.aiu.edu.my") || email.endsWith("@aiu.edu.my"), {
        message: "Must use AIU email (@student.aiu.edu.my)",
      }),
    student_phone: z
      .string()
      .regex(/^(\+?6?01)[0-9]{8,9}$/, "Invalid Malaysian phone number")
      .optional()
      .or(z.literal("")),
    student_type: z.enum(["FOUNDATION", "UNDERGRADUATE", "MASTER"], {
      required_error: "Please select student type",
    }),
    gender: z.enum(["MALE", "FEMALE"], {
      required_error: "Please select gender",
    }),
    password: z
      .string()
      .min(8, "Password must be at least 8 characters")
      .regex(/[A-Z]/, "Password must contain uppercase letter")
      .regex(/[a-z]/, "Password must contain lowercase letter")
      .regex(/[0-9]/, "Password must contain a number"),
    confirmPassword: z.string().min(1, "Please confirm your password"),
    // Subtype fields
    program_name: z.string().optional(),
    intake_semester: z.string().optional(),
    student_year: z.number().min(1).max(6).optional(),
    student_major: z.string().optional(),
  })
  .refine((data) => data.password === data.confirmPassword, {
    message: "Passwords don't match",
    path: ["confirmPassword"],
  })
  .refine(
    (data) => {
      if (data.student_type === "FOUNDATION") {
        return data.program_name && data.intake_semester;
      }
      return true;
    },
    {
      message: "Program name and intake semester required for Foundation students",
      path: ["program_name"],
    }
  )
  .refine(
    (data) => {
      if (data.student_type === "UNDERGRADUATE" || data.student_type === "MASTER") {
        return data.student_year && data.student_major;
      }
      return true;
    },
    {
      message: "Year and major required for Undergraduate/Master students",
      path: ["student_year"],
    }
  );

export const profileUpdateSchema = z.object({
  student_name: z
    .string()
    .min(2, "Name must be at least 2 characters")
    .max(100, "Name is too long"),
  student_phone: z
    .string()
    .regex(/^(\+?6?01)[0-9]{8,9}$/, "Invalid Malaysian phone number")
    .optional()
    .or(z.literal("")),
});

export type StudentLoginInput = z.infer<typeof studentLoginSchema>;
export type StudentRegisterInput = z.infer<typeof studentRegisterSchema>;
export type ProfileUpdateInput = z.infer<typeof profileUpdateSchema>;
