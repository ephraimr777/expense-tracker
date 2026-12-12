import mongoose from "mongoose";
import { Budget } from "../models/Budget.js";
import { Category } from "../models/Category.js";
import { Transaction } from "../models/Transaction.js";
import { evaluateBudgetAlertsForDate } from "../services/budgetAlertService.js";
import { ApiError } from "../utils/ApiError.js";
import { asyncHandler } from "../utils/asyncHandler.js";
import { parsePeriodQuery } from "../utils/periodQuery.js";

function enrichBudget(budget, spent) {
  const amount = budget.amount || 0;
  const remaining = Number((amount - spent).toFixed(2));
  const utilization = amount > 0 ? Number(((spent / amount) * 100).toFixed(1)) : 0;
  let status = "healthy";
  if (amount > 0 && spent > amount) status = "exceeded";
  else if (amount > 0 && utilization >= (budget.alertThreshold || 80)) status = "warning";

  return {
    ...budget,
    spent: Number(spent.toFixed(2)),
    remaining,
    utilization,
    status,
  };
}

export const getBudgets = asyncHandler(async (req, res) => {
  const { month, year } = parsePeriodQuery(req.query);
  const userObjectId = new mongoose.Types.ObjectId(req.user.id);

  const monthStart = new Date(Date.UTC(year, month - 1, 1, 0, 0, 0, 0));
  const monthEnd = new Date(Date.UTC(year, month, 0, 23, 59, 59, 999));

  const [budgets, spendAgg, allOverallBudgets] = await Promise.all([
    Budget.find({ user: userObjectId, month, year })
      .populate("category", "name color icon type")
      .sort({ scope: 1, createdAt: 1 })
      .lean(),
    Transaction.aggregate([
      {
        $match: {
          user: userObjectId,
          type: "expense",
          date: { $gte: monthStart, $lte: monthEnd },
        },
      },
      { $group: { _id: "$category", total: { $sum: "$amount" } } },
    ]),
    Budget.find({ user: userObjectId, scope: "overall" })
      .sort({ year: -1, month: -1 })
      .limit(6)
      .lean(),
  ]);

  const totalSpent = spendAgg.reduce((sum, r) => sum + r.total, 0);
  const spentByCategory = new Map(spendAgg.map((r) => [String(r._id), r.total]));

  const enrichedBudgets = budgets.map((b) => {
    const spent =
      b.scope === "overall"
        ? totalSpent
        : spentByCategory.get(String(b.category?._id || b.category)) || 0;
    return enrichBudget(b, spent);
  });

  // Compute historical overall budget performance in a single aggregation
  let history = [];
  if (allOverallBudgets.length > 0) {
    const oldest = allOverallBudgets[allOverallBudgets.length - 1];
    const newest = allOverallBudgets[0];
    const histStart = new Date(Date.UTC(oldest.year, oldest.month - 1, 1, 0, 0, 0, 0));
    const histEnd = new Date(Date.UTC(newest.year, newest.month, 0, 23, 59, 59, 999));

    const histAgg = await Transaction.aggregate([
      {
        $match: {
          user: userObjectId,
          type: "expense",
          date: { $gte: histStart, $lte: histEnd },
        },
      },
      {
        $group: {
          _id: { year: { $year: "$date" }, month: { $month: "$date" } },
          total: { $sum: "$amount" },
        },
      },
    ]);

    const histSpentMap = new Map(
      histAgg.map((row) => [`${row._id.year}-${row._id.month}`, row.total])
    );

    history = allOverallBudgets.map((b) => {
      const spent = histSpentMap.get(`${b.year}-${b.month}`) || 0;
      return enrichBudget(b, spent);
    });
  }

  res.status(200).json({
    success: true,
    period: { month, year },
    data: enrichedBudgets,
    history,
  });
});

export const upsertBudget = asyncHandler(async (req, res) => {
  const { month, year, scope, category, amount, alertThreshold, notes } = req.body;

  let categoryId = null;
  if (scope === "category") {
    const catDoc = await Category.findOne({ _id: category, user: req.user.id });
    if (!catDoc) {
      throw new ApiError(400, "Selected category does not belong to your account.");
    }
    if (catDoc.type !== "expense") {
      throw new ApiError(400, "Category budgets can only target expense categories.");
    }
    categoryId = catDoc._id;
  }

  const budget = await Budget.findOneAndUpdate(
    {
      user: req.user.id,
      year,
      month,
      scope,
      category: categoryId,
    },
    {
      $set: {
        amount,
        alertThreshold,
        notes,
      },
    },
    { upsert: true, new: true, runValidators: true }
  ).populate("category", "name color icon type");

  const refDate = new Date(Date.UTC(year, month - 1, 15));
  await evaluateBudgetAlertsForDate(req.user.id, refDate);

  const monthStart = new Date(Date.UTC(year, month - 1, 1, 0, 0, 0, 0));
  const monthEnd = new Date(Date.UTC(year, month, 0, 23, 59, 59, 999));
  const match = {
    user: new mongoose.Types.ObjectId(req.user.id),
    type: "expense",
    date: { $gte: monthStart, $lte: monthEnd },
  };
  if (scope === "category" && categoryId) {
    match.category = categoryId;
  }
  const agg = await Transaction.aggregate([
    { $match: match },
    { $group: { _id: null, total: { $sum: "$amount" } } },
  ]);

  res.status(200).json({
    success: true,
    message: "Budget saved successfully",
    data: enrichBudget(budget.toObject(), agg[0]?.total || 0),
  });
});

export const updateBudget = asyncHandler(async (req, res) => {
  const { id } = req.params;
  if (!mongoose.Types.ObjectId.isValid(id)) {
    throw new ApiError(400, "Invalid budget ID.");
  }

  const budget = await Budget.findOne({ _id: id, user: req.user.id });
  if (!budget) {
    throw new ApiError(404, "Budget not found.");
  }

  if (req.body.amount !== undefined) budget.amount = req.body.amount;
  if (req.body.alertThreshold !== undefined) budget.alertThreshold = req.body.alertThreshold;
  if (req.body.notes !== undefined) budget.notes = req.body.notes;

  await budget.save();
  await budget.populate("category", "name color icon type");
  await evaluateBudgetAlertsForDate(
    req.user.id,
    new Date(Date.UTC(budget.year, budget.month - 1, 15))
  );

  const monthStart = new Date(Date.UTC(budget.year, budget.month - 1, 1, 0, 0, 0, 0));
  const monthEnd = new Date(Date.UTC(budget.year, budget.month, 0, 23, 59, 59, 999));
  const match = {
    user: new mongoose.Types.ObjectId(req.user.id),
    type: "expense",
    date: { $gte: monthStart, $lte: monthEnd },
  };
  if (budget.scope === "category" && budget.category) {
    match.category = budget.category._id || budget.category;
  }
  const agg = await Transaction.aggregate([
    { $match: match },
    { $group: { _id: null, total: { $sum: "$amount" } } },
  ]);

  res.status(200).json({
    success: true,
    message: "Budget updated successfully",
    data: enrichBudget(budget.toObject(), agg[0]?.total || 0),
  });
});

export const deleteBudget = asyncHandler(async (req, res) => {
  const { id } = req.params;
  if (!mongoose.Types.ObjectId.isValid(id)) {
    throw new ApiError(400, "Invalid budget ID.");
  }

  const deleted = await Budget.findOneAndDelete({ _id: id, user: req.user.id });
  if (!deleted) {
    throw new ApiError(404, "Budget not found.");
  }

  res.status(200).json({
    success: true,
    message: "Budget deleted successfully",
  });
});
