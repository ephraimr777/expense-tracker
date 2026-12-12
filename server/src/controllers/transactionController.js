import mongoose from "mongoose";
import { uploadBufferToCloudinary } from "../config/cloudinary.js";
import { Category } from "../models/Category.js";
import { Transaction } from "../models/Transaction.js";
import { evaluateBudgetAlertsForDate } from "../services/budgetAlertService.js";
import { ApiError } from "../utils/ApiError.js";
import { asyncHandler } from "../utils/asyncHandler.js";

function escapeRegex(value) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

export const getTransactions = asyncHandler(async (req, res) => {
  const q = req.validatedQuery || req.query;
  const userObjectId = new mongoose.Types.ObjectId(req.user.id);

  const filter = { user: userObjectId };

  if (q.type && q.type !== "all") {
    filter.type = q.type;
  }

  if (q.category && q.category !== "all") {
    if (!mongoose.Types.ObjectId.isValid(q.category)) {
      throw new ApiError(400, "Invalid category filter ID.");
    }
    filter.category = new mongoose.Types.ObjectId(q.category);
  }

  if (q.paymentMethod && q.paymentMethod !== "all") {
    filter.paymentMethod = q.paymentMethod;
  }

  if (q.search) {
    const regex = new RegExp(escapeRegex(q.search), "i");
    filter.$or = [{ title: regex }, { description: regex }, { notes: regex }];
  }

  if (q.month && q.year) {
    const start = new Date(Date.UTC(Number(q.year), Number(q.month) - 1, 1, 0, 0, 0, 0));
    const end = new Date(Date.UTC(Number(q.year), Number(q.month), 0, 23, 59, 59, 999));
    filter.date = { $gte: start, $lte: end };
  } else if (q.startDate || q.endDate) {
    filter.date = {};
    if (q.startDate) {
      const start = new Date(q.startDate);
      if (Number.isNaN(start.getTime())) throw new ApiError(400, "Invalid startDate");
      filter.date.$gte = start;
    }
    if (q.endDate) {
      const end = new Date(q.endDate);
      if (Number.isNaN(end.getTime())) throw new ApiError(400, "Invalid endDate");
      end.setUTCHours(23, 59, 59, 999);
      filter.date.$lte = end;
    }
  }

  if (q.minAmount !== undefined || q.maxAmount !== undefined) {
    filter.amount = {};
    if (q.minAmount !== undefined) filter.amount.$gte = Number(q.minAmount);
    if (q.maxAmount !== undefined) filter.amount.$lte = Number(q.maxAmount);
  }

  const page = Number(q.page) || 1;
  const limit = Number(q.limit) || 15;
  const skip = (page - 1) * limit;

  const sortField = q.sortBy || "date";
  const sortDirection = q.sortOrder === "asc" ? 1 : -1;
  const sort = { [sortField]: sortDirection, createdAt: -1 };

  const [transactions, total, summaryAgg] = await Promise.all([
    Transaction.find(filter)
      .populate("category", "name type color icon")
      .sort(sort)
      .skip(skip)
      .limit(limit)
      .lean(),
    Transaction.countDocuments(filter),
    Transaction.aggregate([
      { $match: filter },
      { $group: { _id: "$type", total: { $sum: "$amount" } } },
    ]),
  ]);

  let filteredIncome = 0;
  let filteredExpense = 0;
  for (const row of summaryAgg) {
    if (row._id === "income") filteredIncome = row.total;
    if (row._id === "expense") filteredExpense = row.total;
  }

  res.status(200).json({
    success: true,
    data: transactions,
    pagination: {
      total,
      page,
      limit,
      totalPages: Math.max(1, Math.ceil(total / limit)),
    },
    totals: {
      income: Number(filteredIncome.toFixed(2)),
      expense: Number(filteredExpense.toFixed(2)),
      net: Number((filteredIncome - filteredExpense).toFixed(2)),
    },
  });
});

export const getTransactionById = asyncHandler(async (req, res) => {
  const { id } = req.params;
  if (!mongoose.Types.ObjectId.isValid(id)) {
    throw new ApiError(400, "Invalid transaction ID.");
  }

  const transaction = await Transaction.findOne({
    _id: id,
    user: req.user.id,
  }).populate("category", "name type color icon");

  if (!transaction) {
    throw new ApiError(404, "Transaction not found.");
  }

  res.status(200).json({
    success: true,
    data: transaction,
  });
});

export const createTransaction = asyncHandler(async (req, res) => {
  const { title, amount, type, category, description, date, paymentMethod, notes } =
    req.body;

  const categoryDoc = await Category.findOne({
    _id: category,
    user: req.user.id,
  });
  if (!categoryDoc) {
    throw new ApiError(400, "Selected category does not belong to your account.");
  }
  if (categoryDoc.type !== type) {
    throw new ApiError(400, `Category "${categoryDoc.name}" is for ${categoryDoc.type}, not ${type}.`);
  }

  let receiptUrl = "";
  if (req.file) {
    receiptUrl =
      (await uploadBufferToCloudinary(req.file, "expense-tracker/receipts")) || "";
  }

  const transaction = await Transaction.create({
    user: req.user.id,
    title,
    amount,
    type,
    category: categoryDoc._id,
    description,
    date,
    paymentMethod,
    notes,
    receiptUrl,
  });

  await transaction.populate("category", "name type color icon");

  if (type === "expense") {
    await evaluateBudgetAlertsForDate(req.user.id, date);
  }

  res.status(201).json({
    success: true,
    message: "Transaction created successfully",
    data: transaction,
  });
});

export const updateTransaction = asyncHandler(async (req, res) => {
  const { id } = req.params;
  if (!mongoose.Types.ObjectId.isValid(id)) {
    throw new ApiError(400, "Invalid transaction ID.");
  }

  const transaction = await Transaction.findOne({
    _id: id,
    user: req.user.id,
  });
  if (!transaction) {
    throw new ApiError(404, "Transaction not found.");
  }

  const nextCategoryId = req.body.category || transaction.category;
  const nextType = req.body.type || transaction.type;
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

  if (req.file) {
    const receiptUrl = await uploadBufferToCloudinary(
      req.file,
      "expense-tracker/receipts"
    );
    if (receiptUrl) {
      transaction.receiptUrl = receiptUrl;
    }
  }

  const updatableFields = [
    "title",
    "amount",
    "type",
    "category",
    "description",
    "date",
    "paymentMethod",
    "notes",
  ];
  for (const field of updatableFields) {
    if (req.body[field] !== undefined) {
      transaction[field] = req.body[field];
    }
  }

  await transaction.save();
  await transaction.populate("category", "name type color icon");

  if (transaction.type === "expense") {
    await evaluateBudgetAlertsForDate(req.user.id, transaction.date);
  }

  res.status(200).json({
    success: true,
    message: "Transaction updated successfully",
    data: transaction,
  });
});

export const deleteTransaction = asyncHandler(async (req, res) => {
  const { id } = req.params;
  if (!mongoose.Types.ObjectId.isValid(id)) {
    throw new ApiError(400, "Invalid transaction ID.");
  }

  const deleted = await Transaction.findOneAndDelete({
    _id: id,
    user: req.user.id,
  });
  if (!deleted) {
    throw new ApiError(404, "Transaction not found.");
  }

  res.status(200).json({
    success: true,
    message: "Transaction deleted successfully",
  });
});
