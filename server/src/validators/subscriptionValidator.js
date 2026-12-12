import { z } from "zod";

const objectIdRegex = /^[0-9a-fA-F]{24}$/;

export const createSubscriptionSchema = z.object({
  title: z.string().trim().min(1, "Subscription name is required").max(120),
  provider: z.string().trim().max(120).optional().default(""),
  amount: z.coerce.number().positive("Amount must be greater than 0").max(1000000000),
  category: z.string().regex(objectIdRegex, "Valid expense category ID is required"),
  paymentMethod: z
    .enum(["Cash", "UPI", "Card", "Bank Transfer", "Wallet", "Other"])
    .optional()
    .default("Card"),
  description: z.string().trim().max(400).optional().default(""),
  frequency: z.enum(["weekly", "monthly", "yearly"]).default("monthly"),
  nextExecutionDate: z.coerce.date({
    invalid_type_error: "Valid next renewal date is required",
  }),
  isActive: z.boolean().optional().default(true),
});
