import mongoose from "mongoose";
import { Budget } from "../models/Budget.js";
import { Category } from "../models/Category.js";
import { Challenge } from "../models/Challenge.js";
import { RecurringTransaction } from "../models/RecurringTransaction.js";
import { Transaction } from "../models/Transaction.js";
import { ApiError } from "../utils/ApiError.js";
import { asyncHandler } from "../utils/asyncHandler.js";

export const getCategories = asyncHandler(async (req, res) => {
  const userObjectId = new mongoose.Types.ObjectId(req.user.id);
  const filter = { user: userObjectId };
  if (req.query.type && ["income", "expense"].includes(req.query.type)) {
    filter.type = req.query.type;
  }

  const [categories, counts] = await Promise.all([
    Category.find(filter).sort({ type: 1, name: 1 }).lean(),
    Transaction.aggregate([
      { $match: { user: userObjectId } },
      { $group: { _id: "$category", count: { $sum: 1 }, total: { $sum: "$amount" } } },
    ]),
  ]);

  const countMap = new Map(counts.map((c) => [String(c._id), c]));
  const enriched = categories.map((cat) => {
    const stat = countMap.get(String(cat._id));
    return {
      ...cat,
      transactionCount: stat?.count || 0,
      totalVolume: Number((stat?.total || 0).toFixed(2)),
    };
  });

  res.status(200).json({
    success: true,
    data: enriched,
  });
});

export const createCategory = asyncHandler(async (req, res) => {
  const { name, type, color, icon } = req.body;

  const duplicate = await Category.findOne({
    user: req.user.id,
    type,
    name: new RegExp(`^${name.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}$`, "i"),
  });
  if (duplicate) {
    throw new ApiError(409, `Category "${name}" already exists for ${type}.`);
  }

  const category = await Category.create({
    user: req.user.id,
    name,
    type,
    color,
    icon,
    isDefault: false,
  });

  res.status(201).json({
    success: true,
    message: "Category created successfully",
    data: { ...category.toObject(), transactionCount: 0, totalVolume: 0 },
  });
});

export const updateCategory = asyncHandler(async (req, res) => {
  const { id } = req.params;
  if (!mongoose.Types.ObjectId.isValid(id)) {
    throw new ApiError(400, "Invalid category ID.");
  }

  const category = await Category.findOne({ _id: id, user: req.user.id });
  if (!category) {
    throw new ApiError(404, "Category not found.");
  }

  if (req.body.name !== undefined) category.name = req.body.name;
  if (req.body.color !== undefined) category.color = req.body.color;
  if (req.body.icon !== undefined) category.icon = req.body.icon;

  await category.save();

  res.status(200).json({
    success: true,
    message: "Category updated successfully",
    data: category,
  });
});

export const deleteCategory = asyncHandler(async (req, res) => {
  const { id } = req.params;
  if (!mongoose.Types.ObjectId.isValid(id)) {
    throw new ApiError(400, "Invalid category ID.");
  }

  const category = await Category.findOne({ _id: id, user: req.user.id });
  if (!category) {
    throw new ApiError(404, "Category not found.");
  }

  const [txCount, recCount, budgetCount, challengeCount] = await Promise.all([
    Transaction.countDocuments({ user: req.user.id, category: id }),
    RecurringTransaction.countDocuments({ user: req.user.id, category: id }),
    Budget.countDocuments({ user: req.user.id, category: id }),
    Challenge.countDocuments({ user: req.user.id, category: id }),
  ]);

  if (txCount > 0 || recCount > 0 || budgetCount > 0 || challengeCount > 0) {
    throw new ApiError(
      409,
      `Cannot delete "${category.name}" because it is linked to ${txCount} transaction(s), ${recCount} recurring rule(s), ${budgetCount} budget(s), and ${challengeCount} challenge(s).`
    );
  }

  await category.deleteOne();

  res.status(200).json({
    success: true,
    message: "Category deleted successfully",
  });
});
