import { z } from "zod";

export const chatMessageSchema = z.object({
  message: z
    .string()
    .trim()
    .min(1, "Please enter a question for the assistant")
    .max(1200, "Message must be 1200 characters or less"),
});
