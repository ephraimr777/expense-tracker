import { env } from "../config/env.js";
import { sendEmail } from "../config/mailer.js";
import { Notification } from "../models/Notification.js";
import { User } from "../models/User.js";
import { seedDefaultCategoriesForUser } from "../services/categorySeedService.js";
import { processDueRecurringTransactions } from "../services/recurringScheduler.js";
import {
  generateResetToken,
  getRefreshCookieOptions,
  hashToken,
  signAccessToken,
  signRefreshToken,
  verifyRefreshToken,
} from "../services/tokenService.js";
import { ApiError } from "../utils/ApiError.js";
import { asyncHandler } from "../utils/asyncHandler.js";
import { seedDemoDatasetForUser } from "../utils/demoSeed.js";

export const register = asyncHandler(async (req, res) => {
  const { name, email, password, currency, loadDemo } = req.body;

  const existing = await User.findOne({ email });
  if (existing) {
    throw new ApiError(409, "An account with this email already exists.");
  }

  const user = await User.create({
    name,
    email,
    password,
    currency: currency || "INR",
  });

  await seedDefaultCategoriesForUser(user._id);
  if (loadDemo === true) {
    await seedDemoDatasetForUser(user);
  }

  const accessToken = signAccessToken(user);
  const refreshToken = signRefreshToken(user);
  user.refreshTokenHash = hashToken(refreshToken);
  await user.save();

  await Notification.create({
    user: user._id,
    type: "account_activity",
    title: "Account Created",
    message: "Your Smart Expense Tracker workspace is ready with default categories.",
  });

  res.cookie("refreshToken", refreshToken, getRefreshCookieOptions());

  res.status(201).json({
    success: true,
    message: "Registration successful",
    accessToken,
    user: user.toSafeJSON(),
  });
});

export const login = asyncHandler(async (req, res) => {
  const { email, password } = req.body;

  const user = await User.findOne({ email }).select("+password");
  if (!user) {
    throw new ApiError(401, "Invalid email or password.");
  }

  const isMatch = await user.comparePassword(password);
  if (!isMatch) {
    throw new ApiError(401, "Invalid email or password.");
  }

  const accessToken = signAccessToken(user);
  const refreshToken = signRefreshToken(user);
  user.refreshTokenHash = hashToken(refreshToken);
  await user.save();

  // Process any due recurring rules quietly on login
  processDueRecurringTransactions({ userId: user._id }).catch(() => {});

  res.cookie("refreshToken", refreshToken, getRefreshCookieOptions());

  res.status(200).json({
    success: true,
    message: "Login successful",
    accessToken,
    user: user.toSafeJSON(),
  });
});

export const refresh = asyncHandler(async (req, res) => {
  const cookieToken = req.cookies?.refreshToken;
  if (!cookieToken) {
    throw new ApiError(401, "Refresh token missing.");
  }

  let decoded;
  try {
    decoded = verifyRefreshToken(cookieToken);
  } catch {
    throw new ApiError(401, "Invalid or expired refresh token.");
  }

  const user = await User.findById(decoded.sub).select("+refreshTokenHash");
  if (!user || !user.refreshTokenHash) {
    throw new ApiError(401, "Session expired. Please sign in again.");
  }

  if (hashToken(cookieToken) !== user.refreshTokenHash) {
    user.refreshTokenHash = null;
    await user.save();
    throw new ApiError(401, "Refresh token revoked. Please sign in again.");
  }

  const accessToken = signAccessToken(user);
  const newRefreshToken = signRefreshToken(user);
  user.refreshTokenHash = hashToken(newRefreshToken);
  await user.save();

  res.cookie("refreshToken", newRefreshToken, getRefreshCookieOptions());

  res.status(200).json({
    success: true,
    accessToken,
    user: user.toSafeJSON(),
  });
});

export const logout = asyncHandler(async (req, res) => {
  const cookieToken = req.cookies?.refreshToken;
  if (cookieToken) {
    try {
      const decoded = verifyRefreshToken(cookieToken);
      await User.findByIdAndUpdate(decoded.sub, { refreshTokenHash: null });
    } catch {
      // Ignore invalid token during logout
    }
  }

  const cookieOpts = getRefreshCookieOptions();
  res.clearCookie("refreshToken", {
    httpOnly: cookieOpts.httpOnly,
    secure: cookieOpts.secure,
    sameSite: cookieOpts.sameSite,
    path: cookieOpts.path,
  });

  res.status(200).json({
    success: true,
    message: "Logged out successfully",
  });
});

export const getMe = asyncHandler(async (req, res) => {
  res.status(200).json({
    success: true,
    user: req.authUser.toSafeJSON(),
  });
});

export const forgotPassword = asyncHandler(async (req, res) => {
  const { email } = req.body;
  const user = await User.findOne({ email });

  if (!user) {
    return res.status(200).json({
      success: true,
      message: "If an account exists for that email, reset instructions have been issued.",
    });
  }

  const { rawToken, tokenHash } = generateResetToken();
  user.passwordResetTokenHash = tokenHash;
  user.passwordResetExpires = new Date(Date.now() + 30 * 60 * 1000);
  await user.save();

  const primaryClientUrl =
    env.clientUrl.split(",")[0]?.trim().replace(/\/+$/, "") || "http://localhost:5173";
  const resetUrl = `${primaryClientUrl}/reset-password?token=${rawToken}`;
  const mailResult = await sendEmail({
    to: user.email,
    subject: "Reset your Smart Expense Tracker password",
    text: `Use this link within 30 minutes to reset your password: ${resetUrl}`,
    html: `<p>Use the link below within 30 minutes to reset your password:</p><p><a href="${resetUrl}">${resetUrl}</a></p>`,
  });

  res.status(200).json({
    success: true,
    message: mailResult.delivered
      ? "Password reset link sent to your email."
      : "Reset token generated. Configure SMTP in server/.env to deliver emails automatically.",
    ...(env.nodeEnv !== "production" && !mailResult.delivered
      ? { devResetToken: rawToken }
      : {}),
  });
});

export const resetPassword = asyncHandler(async (req, res) => {
  const { token, password } = req.body;
  const tokenHash = hashToken(token);

  const user = await User.findOne({
    passwordResetTokenHash: tokenHash,
    passwordResetExpires: { $gt: new Date() },
  }).select("+password +passwordResetTokenHash +passwordResetExpires");

  if (!user) {
    throw new ApiError(400, "Reset token is invalid or has expired.");
  }

  user.password = password;
  user.passwordResetTokenHash = null;
  user.passwordResetExpires = null;
  user.refreshTokenHash = null;
  await user.save();

  await Notification.create({
    user: user._id,
    type: "account_activity",
    title: "Password Reset",
    message: "Your account password was successfully reset.",
  });

  res.status(200).json({
    success: true,
    message: "Password has been reset successfully. Please log in.",
  });
});

export const changePassword = asyncHandler(async (req, res) => {
  const { currentPassword, newPassword } = req.body;

  const user = await User.findById(req.user.id).select("+password");
  if (!user) {
    throw new ApiError(404, "User not found.");
  }

  const matches = await user.comparePassword(currentPassword);
  if (!matches) {
    throw new ApiError(400, "Current password is incorrect.");
  }

  user.password = newPassword;
  await user.save();

  await Notification.create({
    user: user._id,
    type: "account_activity",
    title: "Password Updated",
    message: "Your account password was updated from Account Settings.",
  });

  res.status(200).json({
    success: true,
    message: "Password updated successfully.",
  });
});
