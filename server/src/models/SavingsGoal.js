import mongoose from "mongoose";

const savingsGoalSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },
    title: {
      type: String,
      required: [true, "Goal title is required"],
      trim: true,
      maxlength: 100,
    },
    targetAmount: {
      type: Number,
      required: true,
      min: [1, "Target amount must be at least 1"],
    },
    currentAmount: {
      type: Number,
      default: 0,
      min: 0,
    },
    targetDate: {
      type: Date,
      required: [true, "Target date is required"],
    },
    color: {
      type: String,
      default: "#10B981",
    },
    icon: {
      type: String,
      default: "PiggyBank",
    },
    status: {
      type: String,
      enum: ["active", "completed"],
      default: "active",
    },
    notes: {
      type: String,
      trim: true,
      maxlength: 500,
      default: "",
    },
  },
  { timestamps: true }
);

savingsGoalSchema.index({ user: 1, status: 1 });

export const SavingsGoal = mongoose.model("SavingsGoal", savingsGoalSchema);

const savingsContributionSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },
    goal: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "SavingsGoal",
      required: true,
      index: true,
    },
    amount: {
      type: Number,
      required: true,
      min: [0.01, "Contribution must be positive"],
    },
    date: {
      type: Date,
      default: Date.now,
    },
    note: {
      type: String,
      trim: true,
      maxlength: 250,
      default: "",
    },
  },
  { timestamps: true }
);

savingsContributionSchema.index({ user: 1, goal: 1, date: -1 });

export const SavingsContribution = mongoose.model(
  "SavingsContribution",
  savingsContributionSchema
);
