import mongoose from "mongoose";

const challengeSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },
    title: {
      type: String,
      required: true,
      trim: true,
      maxlength: 120,
    },
    description: {
      type: String,
      trim: true,
      maxlength: 400,
      default: "",
    },
    type: {
      type: String,
      enum: ["weekly_savings", "monthly_spending_limit", "savings_milestone"],
      required: true,
    },
    targetAmount: {
      type: Number,
      required: true,
      min: 1,
    },
    currentProgress: {
      type: Number,
      default: 0,
    },
    category: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Category",
      default: null,
    },
    startDate: {
      type: Date,
      required: true,
    },
    endDate: {
      type: Date,
      required: true,
    },
    status: {
      type: String,
      enum: ["active", "completed", "failed"],
      default: "active",
    },
    badgeName: {
      type: String,
      trim: true,
      maxlength: 80,
      default: "Finance Achiever",
    },
    badgeIcon: {
      type: String,
      trim: true,
      maxlength: 40,
      default: "Award",
    },
    completedAt: {
      type: Date,
      default: null,
    },
  },
  { timestamps: true }
);

challengeSchema.index({ user: 1, status: 1, endDate: 1 });

export const Challenge = mongoose.model("Challenge", challengeSchema);
