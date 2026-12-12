import { z } from "zod";

const objectIdRegex = /^[0-9a-fA-F]{24}$/;

export const createChallengeSchema = z.object({
  title: z.string().trim().min(2, "Title is required").max(120),
  description: z.string().trim().max(400).optional().default(""),
  type: z.enum(["weekly_savings", "monthly_spending_limit", "savings_milestone"]),
  targetAmount: z.coerce
    .number()
    .positive("Target amount must be greater than 0")
    .max(1000000000),
  category: z
    .string()
    .regex(objectIdRegex, "Invalid category ID")
    .nullable()
    .optional()
    .default(null),
  startDate: z.coerce.date({ invalid_type_error: "Valid start date is required" }),
  endDate: z.coerce.date({ invalid_type_error: "Valid end date is required" }),
  badgeName: z.string().trim().min(2).max(80).optional().default("Finance Achiever"),
  badgeIcon: z.string().trim().max(40).optional().default("Award"),
});
