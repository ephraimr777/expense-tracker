import { z } from "zod";

export const createGoalSchema = z.object({
  title: z.string().trim().min(1, "Goal title is required").max(100),
  targetAmount: z.coerce.number().min(1, "Target amount must be at least 1").max(1000000000),
  currentAmount: z.coerce.number().min(0).optional().default(0),
  targetDate: z.coerce.date({ invalid_type_error: "Valid target date is required" }),
  color: z
    .string()
    .regex(/^#([0-9A-Fa-f]{6})$/, "Color must be a 6-digit hex code")
    .optional()
    .default("#10B981"),
  icon: z.string().trim().max(40).optional().default("PiggyBank"),
  notes: z.string().trim().max(500).optional().default(""),
});

export const updateGoalSchema = createGoalSchema.partial().extend({
  status: z.enum(["active", "completed"]).optional(),
});

export const contributeGoalSchema = z.object({
  amount: z.coerce.number().positive("Contribution must be greater than 0").max(1000000000),
  date: z.coerce.date().optional(),
  note: z.string().trim().max(250).optional().default(""),
});
