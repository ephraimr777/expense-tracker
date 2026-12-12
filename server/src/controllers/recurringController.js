import mongoose from "mongoose";
import { Category } from "../models/Category.js";
import { RecurringTransaction } from "../models/RecurringTransaction.js";
import { processDueRecurringTransactions } from "../services/recurringScheduler.js";
import { ApiError } from "../utils/ApiError.js";
import { asyncHandler } from "../utils/asyncHandler.js";

export const getRecurringTransactions = asyncHandler(async (req, res) => {
  const rules = await RecurringTransaction.find({ user: req.user.id })
    .populate("category", "name type color icon")
    .sort({ isActive: -1, nextExecutionDate: 1 })
    .lean();

  res.status(200).json({
    success: true,
    data: rules,
  });
});

export const createRecurringTransaction = asyncHandler(async (req, res) => {
  const {
    title,
    amount,
    type,
    category,
    paymentMethod,
    description,
    frequency,
    startDate,
    endDate,
    isActive,
    isSubscription,
    provider,
  } = req.body;

  const categoryDoc = await Category.findOne({ _id: category, user: req.user.id });
  if (!categoryDoc) {
    throw new ApiError(400, "Selected category does not belong to your account.");
  }
  if (categoryDoc.type !== type) {
    throw new ApiError(400, `Category "${categoryDoc.name}" is for ${categoryDoc.type}, not ${type}.`);
  }

  const rule = await RecurringTransaction.create({
    user: req.user.id,
    title,
    amount,
    type,
    category: categoryDoc._id,
    paymentMethod,
    description,
    frequency,
    startDate,
    endDate: endDate || null,
    nextExecutionDate: startDate,
    isActive: isActive ?? true,
    isSubscription: Boolean(isSubscription),
    provider: provider || "",
  });

  await rule.populate("category", "name type color icon");

  res.status(201).json({
    success: true,
    message: "Recurring schedule created successfully",
    data: rule,
  });
});

export const updateRecurringTransaction = asyncHandler(async (req, res) => {
  const { id } = req.params;
  if (!mongoose.Types.ObjectId.isValid(id)) {
    throw new ApiError(400, "Invalid recurring schedule ID.");
  }

  const rule = await RecurringTransaction.findOne({ _id: id, user: req.user.id });
  if (!rule) {
    throw new ApiError(404, "Recurring schedule not found.");
  }

  const nextCategoryId = req.body.category || rule.category;
  const nextType = req.body.type || rule.type;
  if (req.body.category || req.body.type) {
    const categoryDoc = await Category.findOne({
      _id: nextCategoryId,
      user: req.user.id,
    });
    if (!categoryDoc) {
      throw new ApiError(400, "Selected category does not belong to your account.");
    }
    if (categoryDoc.type !== nextType) {
      throw new ApiError(400, `Category "${categoryDoc.name}" is for ${categoryDoc.type}, not ${nextType}.`);
    }
  }

  const fields = [
    "title",
    "amount",
    "type",
    "category",
    "paymentMethod",
    "description",
    "frequency",
    "startDate",
    "endDate",
    "isActive",
    "isSubscription",
    "provider",
  ];
  for (const f of fields) {
    if (req.body[f] !== undefined) rule[f] = req.body[f];
  }

  await rule.save();
  await rule.populate("category", "name type color icon");

  res.status(200).json({
    success: true,
    message: "Recurring schedule updated",
    data: rule,
  });
});

export const toggleRecurringStatus = asyncHandler(async (req, res) => {
  const { id } = req.params;
  if (!mongoose.Types.ObjectId.isValid(id)) {
    throw new ApiError(400, "Invalid recurring schedule ID.");
  }

  const rule = await RecurringTransaction.findOne({ _id: id, user: req.user.id });
  if (!rule) {
    throw new ApiError(404, "Recurring schedule not found.");
  }

  rule.isActive = !rule.isActive;
  await rule.save();
  await rule.populate("category", "name type color icon");

  res.status(200).json({
    success: true,
    message: rule.isActive ? "Recurring schedule resumed" : "Recurring schedule paused",
    data: rule,
  });
});

export const processDueRecurring = asyncHandler(async (req, res) => {
  const result = await processDueRecurringTransactions({ userId: req.user.id });
  res.status(200).json({
    success: true,
    message:
      result.processedCount > 0
        ? `Generated ${result.processedCount} due recurring transaction(s).`
        : "No recurring schedules were due as of today.",
    ...result,
  });
});

export const deleteRecurringTransaction = asyncHandler(async (req, res) => {
  const { id } = req.params;
  if (!mongoose.Types.ObjectId.isValid(id)) {
    throw new ApiError(400, "Invalid recurring schedule ID.");
  }

  const deleted = await RecurringTransaction.findOneAndDelete({
    _id: id,
    user: req.user.id,
  });
  if (!deleted) {
    throw new ApiError(404, "Recurring schedule not found.");
  }

  res.status(200).json({
    success: true,
    message: "Recurring schedule deleted",
  });
});
