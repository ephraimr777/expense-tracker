import mongoose from "mongoose";

const budgetSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },
    month: {
      type: Number,
      required: true,
      min: 1,
      max: 12,
    },
    year: {
      type: Number,
      required: true,
      min: 2000,
      max: 2100,
    },
    scope: {
      type: String,
      enum: ["overall", "category"],
      default: "overall",
    },
    category: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Category",
      default: null,
    },
    amount: {
      type: Number,
      required: true,
      min: [0, "Budget cannot be negative"],
      max: [1000000000, "Budget exceeds limit"],
    },
    alertThreshold: {
      type: Number,
      min: 10,
      max: 100,
      default: 80,
    },
    notes: {
      type: String,
      trim: true,
      maxlength: 300,
      default: "",
    },
  },
  { timestamps: true }
);

budgetSchema.index(
  { user: 1, year: 1, month: 1, scope: 1, category: 1 },
  { unique: true }
);

export const Budget = mongoose.model("Budget", budgetSchema);
