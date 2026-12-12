import { z } from "zod";

export const registerSchema = z.object({
  name: z.string().trim().min(2, "Name must be at least 2 characters").max(80),
  email: z.string().trim().email("Valid email address is required").toLowerCase(),
  password: z
    .string()
    .min(6, "Password must be at least 6 characters")
    .max(128, "Password is too long"),
  currency: z.enum(["INR", "USD", "EUR", "GBP"]).optional(),
  loadDemo: z.boolean().optional(),
});

export const loginSchema = z.object({
  email: z.string().trim().email("Valid email address is required").toLowerCase(),
  password: z.string().min(1, "Password is required"),
});

export const forgotPasswordSchema = z.object({
  email: z.string().trim().email("Valid email address is required").toLowerCase(),
});

export const resetPasswordSchema = z.object({
  token: z.string().min(10, "Reset token is required"),
  password: z.string().min(6, "Password must be at least 6 characters").max(128),
});

export const changePasswordSchema = z.object({
  currentPassword: z.string().min(1, "Current password is required"),
  newPassword: z.string().min(6, "New password must be at least 6 characters").max(128),
});

export const updateProfileSchema = z.object({
  name: z.string().trim().min(2).max(80).optional(),
  currency: z.enum(["INR", "USD", "EUR", "GBP"]).optional(),
  dateFormat: z.enum(["YYYY-MM-DD", "DD/MM/YYYY", "MM/DD/YYYY"]).optional(),
  theme: z.enum(["light", "dark"]).optional(),
  notificationPreferences: z
    .object({
      budgetAlerts: z.boolean().optional(),
      goalAlerts: z.boolean().optional(),
      recurringAlerts: z.boolean().optional(),
      emailNotifications: z.boolean().optional(),
    })
    .optional(),
});
