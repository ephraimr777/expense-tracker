import { uploadBufferToCloudinary } from "../config/cloudinary.js";
import { AssistantMessage } from "../models/AssistantMessage.js";
import { Budget } from "../models/Budget.js";
import { Category } from "../models/Category.js";
import { Challenge } from "../models/Challenge.js";
import { Notification } from "../models/Notification.js";
import { RecurringTransaction } from "../models/RecurringTransaction.js";
import { SavingsContribution, SavingsGoal } from "../models/SavingsGoal.js";
import { Transaction } from "../models/Transaction.js";
import { User } from "../models/User.js";
import { getRefreshCookieOptions } from "../services/tokenService.js";
import { ApiError } from "../utils/ApiError.js";
import { asyncHandler } from "../utils/asyncHandler.js";
import { seedDemoDatasetForUser } from "../utils/demoSeed.js";

export const getProfile = asyncHandler(async (req, res) => {
  res.status(200).json({
    success: true,
    user: req.authUser.toSafeJSON(),
  });
});

export const updateProfile = asyncHandler(async (req, res) => {
  const { name, currency, dateFormat, theme, notificationPreferences } = req.body;
  const user = req.authUser;

  if (name !== undefined) user.name = name;
  if (currency !== undefined) user.currency = currency;
  if (dateFormat !== undefined) user.dateFormat = dateFormat;
  if (theme !== undefined) user.theme = theme;
  if (notificationPreferences) {
    user.notificationPreferences = {
      ...user.notificationPreferences.toObject?.() ?? user.notificationPreferences,
      ...notificationPreferences,
    };
  }

  await user.save();

  res.status(200).json({
    success: true,
    message: "Profile updated successfully",
    user: user.toSafeJSON(),
  });
});

export const uploadAvatar = asyncHandler(async (req, res) => {
  if (!req.file) {
    throw new ApiError(400, "Please upload an image file.");
  }

  const avatarUrl = await uploadBufferToCloudinary(
    req.file,
    "expense-tracker/avatars"
  );
  if (!avatarUrl) {
    throw new ApiError(
      400,
      "Avatar upload requires Cloudinary configuration for files larger than 512KB."
    );
  }

  req.authUser.avatarUrl = avatarUrl;
  await req.authUser.save();

  res.status(200).json({
    success: true,
    message: "Avatar updated",
    user: req.authUser.toSafeJSON(),
  });
});

export const loadDemoData = asyncHandler(async (req, res) => {
  const result = await seedDemoDatasetForUser(req.authUser);
  res.status(200).json({
    success: true,
    message: result.alreadySeeded
      ? "Transactions already exist in this account."
      : "Sample financial records loaded successfully.",
    ...result,
  });
});

export const deleteAccount = asyncHandler(async (req, res) => {
  const userId = req.user.id;

  await Promise.all([
    Transaction.deleteMany({ user: userId }),
    Category.deleteMany({ user: userId }),
    Budget.deleteMany({ user: userId }),
    SavingsContribution.deleteMany({ user: userId }),
    SavingsGoal.deleteMany({ user: userId }),
    RecurringTransaction.deleteMany({ user: userId }),
    Notification.deleteMany({ user: userId }),
    Challenge.deleteMany({ user: userId }),
    AssistantMessage.deleteMany({ user: userId }),
    User.findByIdAndDelete(userId),
  ]);

  const cookieOpts = getRefreshCookieOptions();
  res.clearCookie("refreshToken", {
    httpOnly: cookieOpts.httpOnly,
    secure: cookieOpts.secure,
    sameSite: cookieOpts.sameSite,
    path: cookieOpts.path,
  });

  res.status(200).json({
    success: true,
    message: "Your account and all associated financial data have been permanently deleted.",
  });
});
