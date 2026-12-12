import mongoose from "mongoose";
import { uploadBufferToCloudinary } from "../config/cloudinary.js";
import { Category } from "../models/Category.js";
import { Transaction } from "../models/Transaction.js";
import { evaluateBudgetAlertsForDate } from "../services/budgetAlertService.js";
import { computeReceiptHash, scanReceiptBuffer } from "../services/receiptOcrService.js";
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

export const scanReceipt = asyncHandler(async (req, res) => {
  if (!req.file) {
    throw new ApiError(400, "Please upload a receipt image or PDF file.");
  }

  const manualText = req.body?.ocrText || "";
  const result = await scanReceiptBuffer({
    buffer: req.file.buffer,
    mimetype: req.file.mimetype,
    userId: req.user.id,
    manualText,
  });

  res.status(200).json({
    success: true,
    data: result,
  });
});

export const createTransaction = asyncHandler(async (req, res) => {
  const {
    title,
    amount,
    type,
    category,
    description,
    date,
    paymentMethod,
    notes,
    receiptHash: bodyReceiptHash,
    allowDuplicate,
  } = req.body;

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

  let receiptHash = bodyReceiptHash || null;
  if (req.file && !receiptHash) {
    receiptHash = computeReceiptHash(req.file.buffer);
  }

  const bypassDuplicate = allowDuplicate === true || allowDuplicate === "true";
  if (!bypassDuplicate) {
    const dupOr = [];
    if (receiptHash) {
      dupOr.push({ receiptHash });
    }
    const txDate = new Date(date);
    if (!Number.isNaN(txDate.getTime()) && receiptHash) {
      const startWin = new Date(txDate.getTime() - 24 * 60 * 60 * 1000);
      const endWin = new Date(txDate.getTime() + 24 * 60 * 60 * 1000);
      dupOr.push({
        title: new RegExp(`^${escapeRegex(title)}$`, "i"),
        amount,
        type,
        date: { $gte: startWin, $lte: endWin },
      });
    }

    if (dupOr.length > 0) {
      const duplicates = await Transaction.find({
        user: req.user.id,
        $or: dupOr,
      })
        .select("title amount date paymentMethod receiptHash")
        .limit(3)
        .lean();

      if (duplicates.length > 0) {
        return res.status(409).json({
          success: false,
          potentialDuplicate: true,
          message:
            "A matching receipt or transaction already exists. Confirm if you still want to save this entry.",
          duplicates,
        });
      }
    }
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
    receiptHash,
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

  const previousDate = transaction.date ? new Date(transaction.date) : null;

  if (req.file) {
    transaction.receiptHash = computeReceiptHash(req.file.buffer);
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
    if (
      previousDate &&
      (previousDate.getUTCFullYear() !== new Date(transaction.date).getUTCFullYear() ||
        previousDate.getUTCMonth() !== new Date(transaction.date).getUTCMonth())
    ) {
      await evaluateBudgetAlertsForDate(req.user.id, previousDate);
    }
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
