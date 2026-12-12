import { z } from "zod";

const objectIdRegex = /^[0-9a-fA-F]{24}$/;

export const upsertBudgetSchema = z
  .object({
    month: z.coerce.number().int().min(1).max(12),
    year: z.coerce.number().int().min(2000).max(2100),
    scope: z.enum(["overall", "category"]).optional().default("overall"),
    category: z
      .string()
      .regex(objectIdRegex, "Invalid category ID")
      .nullable()
      .optional()
      .default(null),
    amount: z.coerce.number().min(0, "Budget amount cannot be negative").max(1000000000),
    alertThreshold: z.coerce.number().min(10).max(100).optional().default(80),
    notes: z.string().trim().max(300).optional().default(""),
  })
  .refine((data) => (data.scope === "category" ? Boolean(data.category) : true), {
    message: "Category is required for category-level budgets",
    path: ["category"],
  });

export const updateBudgetSchema = z.object({
  amount: z.coerce.number().min(0).max(1000000000).optional(),
  alertThreshold: z.coerce.number().min(10).max(100).optional(),
  notes: z.string().trim().max(300).optional(),
});
