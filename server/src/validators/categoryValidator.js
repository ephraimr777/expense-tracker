import { z } from "zod";

export const createCategorySchema = z.object({
  name: z.string().trim().min(1, "Category name is required").max(50),
  type: z.enum(["income", "expense"]),
  color: z
    .string()
    .regex(/^#([0-9A-Fa-f]{6})$/, "Color must be a 6-digit hex code")
    .optional()
    .default("#4F46E5"),
  icon: z.string().trim().min(1).max(40).optional().default("Tag"),
});

export const updateCategorySchema = createCategorySchema.partial();
