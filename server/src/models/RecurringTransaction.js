import mongoose from "mongoose";

const executionRecordSchema = new mongoose.Schema(
  {
    executedAt: { type: Date, required: true },
    transactionId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Transaction",
      required: true,
    },
    amount: { type: Number, required: true },
  },
  { _id: false }
);

const recurringTransactionSchema = new mongoose.Schema(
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
    amount: {
      type: Number,
      required: true,
      min: 0.01,
    },
    type: {
      type: String,
      enum: ["income", "expense"],
      required: true,
    },
    category: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Category",
      required: true,
    },
    paymentMethod: {
      type: String,
      enum: ["Cash", "UPI", "Card", "Bank Transfer", "Wallet", "Other"],
      default: "Bank Transfer",
    },
    description: {
      type: String,
      trim: true,
      maxlength: 400,
      default: "",
    },
    frequency: {
      type: String,
      enum: ["daily", "weekly", "monthly", "yearly"],
      required: true,
    },
    startDate: {
      type: Date,
      required: true,
    },
    endDate: {
      type: Date,
      default: null,
    },
    nextExecutionDate: {
      type: Date,
      required: true,
    },
    lastExecutedAt: {
      type: Date,
      default: null,
    },
    isActive: {
      type: Boolean,
      default: true,
    },
    executionCount: {
      type: Number,
      default: 0,
    },
    executionHistory: {
      type: [executionRecordSchema],
      default: [],
    },
    isSubscription: {
      type: Boolean,
      default: false,
    },
    provider: {
      type: String,
      trim: true,
      maxlength: 120,
      default: "",
    },
    lastRenewalAlertForDate: {
      type: Date,
      default: null,
    },
  },
  { timestamps: true }
);

recurringTransactionSchema.index({ user: 1, isActive: 1, nextExecutionDate: 1 });

export const RecurringTransaction = mongoose.model(
  "RecurringTransaction",
  recurringTransactionSchema
);
