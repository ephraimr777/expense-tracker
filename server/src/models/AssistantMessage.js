import mongoose from "mongoose";

const assistantMessageSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },
    role: {
      type: String,
      enum: ["user", "assistant"],
      required: true,
    },
    content: {
      type: String,
      required: true,
      trim: true,
      maxlength: 6000,
    },
    engine: {
      type: String,
      enum: ["gemini", "openai", "analytical", "user"],
      default: "analytical",
    },
  },
  { timestamps: true }
);

assistantMessageSchema.index({ user: 1, createdAt: 1 });

export const AssistantMessage = mongoose.model(
  "AssistantMessage",
  assistantMessageSchema
);
