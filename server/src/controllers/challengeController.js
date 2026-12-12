import mongoose from "mongoose";
import { Category } from "../models/Category.js";
import { Challenge } from "../models/Challenge.js";
import {
  getChallengePresets,
  syncAndListChallenges,
} from "../services/challengeService.js";
import { ApiError } from "../utils/ApiError.js";
import { asyncHandler } from "../utils/asyncHandler.js";

export const listChallenges = asyncHandler(async (req, res) => {
  const data = await syncAndListChallenges(req.user.id);
  res.status(200).json({
    success: true,
    data,
  });
});

export const listChallengePresets = asyncHandler(async (_req, res) => {
  res.status(200).json({
    success: true,
    data: getChallengePresets(),
  });
});

export const createChallenge = asyncHandler(async (req, res) => {
  const {
    title,
    description,
    type,
    targetAmount,
    category,
    startDate,
    endDate,
    badgeName,
    badgeIcon,
  } = req.body;

  if (new Date(endDate) <= new Date(startDate)) {
    throw new ApiError(400, "End date must be after the start date.");
  }

  let categoryId = null;
  if (category) {
    const catDoc = await Category.findOne({ _id: category, user: req.user.id });
    if (!catDoc) {
      throw new ApiError(400, "Selected category does not belong to your account.");
    }
    categoryId = catDoc._id;
  }

  const created = await Challenge.create({
    user: req.user.id,
    title,
    description,
    type,
    targetAmount,
    category: categoryId,
    startDate,
    endDate,
    badgeName,
    badgeIcon,
  });

  const synced = await syncAndListChallenges(req.user.id);
  const current = synced.challenges.find(
    (c) => String(c._id) === String(created._id)
  );

  res.status(201).json({
    success: true,
    message: "Financial challenge created",
    data: current || created,
  });
});

export const deleteChallenge = asyncHandler(async (req, res) => {
  const { id } = req.params;
  if (!mongoose.Types.ObjectId.isValid(id)) {
    throw new ApiError(400, "Invalid challenge ID.");
  }

  const deleted = await Challenge.findOneAndDelete({
    _id: id,
    user: req.user.id,
  });
  if (!deleted) {
    throw new ApiError(404, "Challenge not found.");
  }

  res.status(200).json({
    success: true,
    message: "Challenge deleted",
  });
});
