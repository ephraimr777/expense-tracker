import mongoose from "mongoose";
import { Category } from "../models/Category.js";
import { RecurringTransaction } from "../models/RecurringTransaction.js";
import { getSubscriptionsOverview } from "../services/subscriptionService.js";
import { ApiError } from "../utils/ApiError.js";
import { asyncHandler } from "../utils/asyncHandler.js";

export const listSubscriptions = asyncHandler(async (req, res) => {
  const data = await getSubscriptionsOverview(req.user.id);
  res.status(200).json({
    success: true,
    data,
  });
});

export const createSubscription = asyncHandler(async (req, res) => {
  const {
    title,
    provider,
    amount,
    category,
    paymentMethod,
    description,
    frequency,
    nextExecutionDate,
    isActive,
  } = req.body;

  const categoryDoc = await Category.findOne({ _id: category, user: req.user.id });
  if (!categoryDoc) {
    throw new ApiError(400, "Selected category does not belong to your account.");
  }
  if (categoryDoc.type !== "expense") {
    throw new ApiError(400, "Subscriptions must use an expense category.");
  }

  const sub = await RecurringTransaction.create({
    user: req.user.id,
    title,
    provider: provider || title,
    amount,
    type: "expense",
    category: categoryDoc._id,
    paymentMethod,
    description,
    frequency,
    startDate: nextExecutionDate,
    nextExecutionDate,
    isActive: isActive ?? true,
    isSubscription: true,
  });

  await sub.populate("category", "name type color icon");

  res.status(201).json({
    success: true,
    message: "Subscription added successfully",
    data: sub,
  });
});

export const toggleSubscription = asyncHandler(async (req, res) => {
  const { id } = req.params;
  if (!mongoose.Types.ObjectId.isValid(id)) {
    throw new ApiError(400, "Invalid subscription ID.");
  }

  const sub = await RecurringTransaction.findOne({
    _id: id,
    user: req.user.id,
    isSubscription: true,
  });
  if (!sub) {
    throw new ApiError(404, "Subscription not found.");
  }

  sub.isActive = !sub.isActive;
  await sub.save();
  await sub.populate("category", "name type color icon");

  res.status(200).json({
    success: true,
    message: sub.isActive ? "Subscription resumed" : "Subscription paused",
    data: sub,
  });
});

export const deleteSubscription = asyncHandler(async (req, res) => {
  const { id } = req.params;
  if (!mongoose.Types.ObjectId.isValid(id)) {
    throw new ApiError(400, "Invalid subscription ID.");
  }

  const deleted = await RecurringTransaction.findOneAndDelete({
    _id: id,
    user: req.user.id,
    isSubscription: true,
  });
  if (!deleted) {
    throw new ApiError(404, "Subscription not found.");
  }

  res.status(200).json({
    success: true,
    message: "Subscription deleted",
  });
});
