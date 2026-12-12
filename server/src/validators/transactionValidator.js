import { z } from "zod";

const objectIdRegex = /^[0-9a-fA-F]{24}$/;

export const createTransactionSchema = z.object({
  title: z.string().trim().min(1, "Title is required").max(120),
  amount: z.coerce
    .number()
    .positive("Amount must be greater than 0")
    .max(1000000000, "Amount exceeds allowed limit"),
  type: z.enum(["income", "expense"], {
    errorMap: () => ({ message: "Type must be income or expense" }),
  }),
  category: z.string().regex(objectIdRegex, "Valid category ID is required"),
  description: z.string().trim().max(500).optional().default(""),
  date: z.coerce.date({ invalid_type_error: "Valid date is required" }),
  paymentMethod: z
    .enum(["Cash", "UPI", "Card", "Bank Transfer", "Wallet", "Other"])
    .optional()
    .default("UPI"),
  notes: z.string().trim().max(1000).optional().default(""),
  receiptHash: z.string().trim().max(128).nullable().optional(),
  allowDuplicate: z.union([z.boolean(), z.string()]).optional(),
});

export const updateTransactionSchema = createTransactionSchema.partial();

export const transactionQuerySchema = z.object({
  search: z.string().trim().max(120).optional(),
  type: z.enum(["all", "income", "expense"]).optional(),
  category: z.string().optional(),
  paymentMethod: z.string().optional(),
  startDate: z.string().optional(),
  endDate: z.string().optional(),
  month: z.coerce.number().int().min(1).max(12).optional(),
  year: z.coerce.number().int().min(2000).max(2100).optional(),
  minAmount: z.coerce.number().min(0).optional(),
  maxAmount: z.coerce.number().min(0).optional(),
  sortBy: z.enum(["date", "amount", "title", "createdAt"]).optional().default("date"),
  sortOrder: z.enum(["asc", "desc"]).optional().default("desc"),
  page: z.coerce.number().int().min(1).optional().default(1),
  limit: z.coerce.number().int().min(1).max(100).optional().default(15),
});
