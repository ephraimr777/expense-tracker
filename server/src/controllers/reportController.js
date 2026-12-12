import mongoose from "mongoose";
import { Budget } from "../models/Budget.js";
import { SavingsGoal } from "../models/SavingsGoal.js";
import { Transaction } from "../models/Transaction.js";
import { ApiError } from "../utils/ApiError.js";
import { asyncHandler } from "../utils/asyncHandler.js";
import { parsePeriodQuery } from "../utils/periodQuery.js";

function sanitizeCsvCell(value) {
  const str = String(value ?? "");
  const safe = /^[=+\-@\t\r]/.test(str) ? `'${str}` : str;
  if (/[",\n\r]/.test(safe)) {
    return `"${safe.replace(/"/g, '""')}"`;
  }
  return safe;
}

function resolveDateRange(query) {
  const reportType = query.reportType || "monthly";
  const { month, year } = parsePeriodQuery(query);

  if (reportType === "annual") {
    return {
      reportType,
      month,
      year,
      startDate: new Date(Date.UTC(year, 0, 1, 0, 0, 0, 0)),
      endDate: new Date(Date.UTC(year, 11, 31, 23, 59, 59, 999)),
      label: `Annual Report ${year}`,
    };
  }

  if (reportType === "custom" && (query.startDate || query.endDate)) {
    const startDate = query.startDate
      ? new Date(query.startDate)
      : new Date(Date.UTC(year, month - 1, 1, 0, 0, 0, 0));
    const endDate = query.endDate
      ? new Date(query.endDate)
      : new Date(Date.UTC(year, month, 0, 23, 59, 59, 999));

    if (Number.isNaN(startDate.getTime()) || Number.isNaN(endDate.getTime())) {
      throw new ApiError(400, "Invalid custom report date range.");
    }
    endDate.setUTCHours(23, 59, 59, 999);
    if (startDate > endDate) {
      throw new ApiError(400, "Custom report startDate cannot be after endDate.");
    }
    return {
      reportType,
      month,
      year,
      startDate,
      endDate,
      label: `Custom Report (${startDate.toISOString().slice(0, 10)} to ${endDate
        .toISOString()
        .slice(0, 10)})`,
    };
  }

  return {
    reportType,
    month,
    year,
    startDate: new Date(Date.UTC(year, month - 1, 1, 0, 0, 0, 0)),
    endDate: new Date(Date.UTC(year, month, 0, 23, 59, 59, 999)),
    label: `Monthly Report (${month}/${year})`,
  };
}

async function compileReport(userId, query) {
  const range = resolveDateRange(query);
  const userObjectId = new mongoose.Types.ObjectId(userId);

  const txFilter = {
    user: userObjectId,
    date: { $gte: range.startDate, $lte: range.endDate },
  };
  if (query.type && ["income", "expense"].includes(query.type)) {
    txFilter.type = query.type;
  }
  if (query.category && mongoose.Types.ObjectId.isValid(query.category)) {
    txFilter.category = new mongoose.Types.ObjectId(query.category);
  }

  const [transactions, categoryBreakdown, paymentBreakdown, budgets, goals] =
    await Promise.all([
      Transaction.find(txFilter)
        .populate("category", "name type color icon")
        .sort({ date: -1 })
        .lean(),
      Transaction.aggregate([
        { $match: txFilter },
        {
          $group: {
            _id: { category: "$category", type: "$type" },
            total: { $sum: "$amount" },
            count: { $sum: 1 },
          },
        },
        {
          $lookup: {
            from: "categories",
            localField: "_id.category",
            foreignField: "_id",
            as: "cat",
          },
        },
        { $unwind: { path: "$cat", preserveNullAndEmptyArrays: true } },
        { $sort: { total: -1 } },
      ]),
      Transaction.aggregate([
        { $match: txFilter },
        {
          $group: {
            _id: "$paymentMethod",
            total: { $sum: "$amount" },
            count: { $sum: 1 },
          },
        },
        { $sort: { total: -1 } },
      ]),
      Budget.find({ user: userObjectId, year: range.year, month: range.month })
        .populate("category", "name color")
        .lean(),
      SavingsGoal.find({ user: userObjectId }).lean(),
    ]);

  let totalIncome = 0;
  let totalExpenses = 0;
  for (const t of transactions) {
    if (t.type === "income") totalIncome += t.amount;
    else if (t.type === "expense") totalExpenses += t.amount;
  }

  const netSavings = Number((totalIncome - totalExpenses).toFixed(2));
  const savingsRate =
    totalIncome > 0 ? Number(((netSavings / totalIncome) * 100).toFixed(1)) : 0;

  const formattedCategories = categoryBreakdown.map((item) => ({
    categoryId: item._id.category,
    name: item.cat?.name || "Uncategorized",
    type: item._id.type,
    color: item.cat?.color || "#64748B",
    total: Number(item.total.toFixed(2)),
    count: item.count,
  }));

  const expenseCatsMap = new Map(
    formattedCategories
      .filter((c) => c.type === "expense")
      .map((c) => [String(c.categoryId), c.total])
  );

  const budgetPerformance = budgets.map((b) => {
    const spent =
      b.scope === "overall"
        ? totalExpenses
        : expenseCatsMap.get(String(b.category?._id || b.category)) || 0;
    return {
      name: b.scope === "overall" ? "Overall Budget" : b.category?.name || "Category",
      budget: Number(b.amount.toFixed(2)),
      spent: Number(spent.toFixed(2)),
      remaining: Number((b.amount - spent).toFixed(2)),
      utilization: b.amount > 0 ? Number(((spent / b.amount) * 100).toFixed(1)) : 0,
    };
  });

  const savingsSummary = goals.map((g) => ({
    title: g.title,
    currentAmount: g.currentAmount,
    targetAmount: g.targetAmount,
    progress:
      g.targetAmount > 0
        ? Math.min(100, Number(((g.currentAmount / g.targetAmount) * 100).toFixed(1)))
        : 0,
    status: g.status,
  }));

  return {
    meta: {
      reportType: range.reportType,
      label: range.label,
      startDate: range.startDate,
      endDate: range.endDate,
      month: range.month,
      year: range.year,
    },
    summary: {
      totalIncome: Number(totalIncome.toFixed(2)),
      totalExpenses: Number(totalExpenses.toFixed(2)),
      netSavings,
      savingsRate,
      transactionCount: transactions.length,
    },
    categoryBreakdown: formattedCategories,
    paymentBreakdown: paymentBreakdown.map((p) => ({
      method: p._id || "Other",
      total: Number(p.total.toFixed(2)),
      count: p.count,
    })),
    budgetPerformance,
    savingsSummary,
    transactions,
  };
}

export const getReport = asyncHandler(async (req, res) => {
  const report = await compileReport(req.user.id, req.query);
  res.status(200).json({
    success: true,
    data: report,
  });
});

export const exportReportCsv = asyncHandler(async (req, res) => {
  const report = await compileReport(req.user.id, req.query);
  const headers = [
    "Date",
    "Title",
    "Type",
    "Category",
    "Payment Method",
    "Amount",
    "Description",
  ];
  const rows = report.transactions.map((t) => [
    new Date(t.date).toISOString().slice(0, 10),
    t.title,
    t.type,
    t.category?.name || "Uncategorized",
    t.paymentMethod || "Other",
    t.amount.toFixed(2),
    t.description || "",
  ]);

  const csvLines = [headers, ...rows].map((row) =>
    row.map(sanitizeCsvCell).join(",")
  );

  res.setHeader("Content-Type", "text/csv; charset=utf-8");
  res.setHeader(
    "Content-Disposition",
    `attachment; filename="expense-report-${report.meta.year}-${report.meta.month}.csv"`
  );
  res.status(200).send(csvLines.join("\n"));
});
