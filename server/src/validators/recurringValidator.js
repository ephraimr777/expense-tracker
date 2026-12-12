import { z } from "zod";

const objectIdRegex = /^[0-9a-fA-F]{24}$/;

export const createRecurringSchema = z.object({
  title: z.string().trim().min(1, "Title is required").max(120),
  amount: z.coerce.number().positive("Amount must be greater than 0").max(1000000000),
  type: z.enum(["income", "expense"]),
  category: z.string().regex(objectIdRegex, "Valid category ID is required"),
  paymentMethod: z
    .enum(["Cash", "UPI", "Card", "Bank Transfer", "Wallet", "Other"])
    .optional()
    .default("Bank Transfer"),
  description: z.string().trim().max(400).optional().default(""),
  frequency: z.enum(["daily", "weekly", "monthly", "yearly"]),
  startDate: z.coerce.date({ invalid_type_error: "Valid start date is required" }),
  endDate: z.coerce.date().nullable().optional().default(null),
  isActive: z.boolean().optional().default(true),
  isSubscription: z.boolean().optional().default(false),
  provider: z.string().trim().max(120).optional().default(""),
});

export const updateRecurringSchema = createRecurringSchema.partial();
