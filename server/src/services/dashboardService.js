import mongoose from "mongoose";
import { Budget } from "../models/Budget.js";
import { SavingsGoal } from "../models/SavingsGoal.js";
import { Transaction } from "../models/Transaction.js";

const MONTH_NAMES = [
  "Jan",
  "Feb",
  "Mar",
  "Apr",
  "May",
  "Jun",
  "Jul",
  "Aug",
  "Sep",
  "Oct",
  "Nov",
  "Dec",
];

function getMonthBounds(year, month) {
  const start = new Date(Date.UTC(year, month - 1, 1, 0, 0, 0, 0));
  const end = new Date(Date.UTC(year, month, 0, 23, 59, 59, 999));
  return { start, end };
}

export async function buildDashboardData(userId, { month, year } = {}) {
  const now = new Date();
  const targetYear = Number(year) || now.getUTCFullYear();
  const targetMonth = Number(month) || now.getUTCMonth() + 1;
  const userObjectId = new mongoose.Types.ObjectId(userId);

  const { start: monthStart, end: monthEnd } = getMonthBounds(targetYear, targetMonth);

  const prevMonthDate = new Date(Date.UTC(targetYear, targetMonth - 2, 1));
  const prevYear = prevMonthDate.getUTCFullYear();
  const prevMonth = prevMonthDate.getUTCMonth() + 1;
  const { start: prevStart, end: prevEnd } = getMonthBounds(prevYear, prevMonth);

  const sixMonthStart = new Date(Date.UTC(targetYear, targetMonth - 6, 1, 0, 0, 0, 0));
  const yearStart = new Date(Date.UTC(targetYear, 0, 1, 0, 0, 0, 0));
  const yearEnd = new Date(Date.UTC(targetYear, 11, 31, 23, 59, 59, 999));

  const [
    overallTotals,
    monthlyTotals,
    prevMonthTotals,
    totalTransactions,
    categoryExpenses,
    monthlyTrendAgg,
    yearlyAgg,
    weeklyRaw,
    budgets,
    goals,
    recentTransactions,
  ] = await Promise.all([
    Transaction.aggregate([
      { $match: { user: userObjectId } },
      { $group: { _id: "$type", total: { $sum: "$amount" }, count: { $sum: 1 } } },
    ]),
    Transaction.aggregate([
      { $match: { user: userObjectId, date: { $gte: monthStart, $lte: monthEnd } } },
      { $group: { _id: "$type", total: { $sum: "$amount" }, count: { $sum: 1 } } },
    ]),
    Transaction.aggregate([
      { $match: { user: userObjectId, date: { $gte: prevStart, $lte: prevEnd } } },
      { $group: { _id: "$type", total: { $sum: "$amount" } } },
    ]),
    Transaction.countDocuments({ user: userObjectId }),
    Transaction.aggregate([
      {
        $match: {
          user: userObjectId,
          type: "expense",
          date: { $gte: monthStart, $lte: monthEnd },
        },
      },
      {
        $group: {
          _id: "$category",
          total: { $sum: "$amount" },
          count: { $sum: 1 },
        },
      },
      {
        $lookup: {
          from: "categories",
          localField: "_id",
          foreignField: "_id",
          as: "cat",
        },
      },
      { $unwind: { path: "$cat", preserveNullAndEmptyArrays: true } },
      { $sort: { total: -1 } },
    ]),
    Transaction.aggregate([
      { $match: { user: userObjectId, date: { $gte: sixMonthStart, $lte: monthEnd } } },
      {
        $group: {
          _id: {
            year: { $year: "$date" },
            month: { $month: "$date" },
            type: "$type",
          },
          total: { $sum: "$amount" },
        },
      },
      { $sort: { "_id.year": 1, "_id.month": 1 } },
    ]),
    Transaction.aggregate([
      { $match: { user: userObjectId, date: { $gte: yearStart, $lte: yearEnd } } },
      {
        $group: {
          _id: { month: { $month: "$date" }, type: "$type" },
          total: { $sum: "$amount" },
        },
      },
    ]),
    Transaction.aggregate([
      {
        $match: {
          user: userObjectId,
          type: "expense",
          date: { $gte: monthStart, $lte: monthEnd },
        },
      },
      {
        $group: {
          _id: { $dayOfWeek: "$date" },
          total: { $sum: "$amount" },
          count: { $sum: 1 },
        },
      },
    ]),
    Budget.find({ user: userObjectId, year: targetYear, month: targetMonth })
      .populate("category", "name color icon")
      .lean(),
    SavingsGoal.find({ user: userObjectId }).sort({ createdAt: 1 }).lean(),
    Transaction.find({ user: userObjectId })
      .populate("category", "name type color icon")
      .sort({ date: -1, createdAt: -1 })
      .limit(8)
      .lean(),
  ]);

  const mapTotals = (arr) => {
    const out = { income: 0, expense: 0, incomeCount: 0, expenseCount: 0 };
    for (const row of arr) {
      if (row._id === "income") {
        out.income = row.total;
        out.incomeCount = row.count || 0;
      } else if (row._id === "expense") {
        out.expense = row.total;
        out.expenseCount = row.count || 0;
      }
    }
    return out;
  };

  const overall = mapTotals(overallTotals);
  const monthly = mapTotals(monthlyTotals);
  const previous = mapTotals(prevMonthTotals);

  const availableBalance = Number((overall.income - overall.expense).toFixed(2));
  const monthlySavingsNet = Number((monthly.income - monthly.expense).toFixed(2));
  const savingsRate =
    monthly.income > 0
      ? Number((((monthly.income - monthly.expense) / monthly.income) * 100).toFixed(1))
      : 0;

  const overallBudgetDoc = budgets.find((b) => b.scope === "overall");
  const monthlyBudget = overallBudgetDoc ? overallBudgetDoc.amount : 0;
  const budgetRemaining = Number((monthlyBudget - monthly.expense).toFixed(2));
  const budgetUtilization =
    monthlyBudget > 0 ? Number(((monthly.expense / monthlyBudget) * 100).toFixed(1)) : 0;

  const totalSavings = Number(
    goals.reduce((sum, g) => sum + (g.currentAmount || 0), 0).toFixed(2)
  );
  const savingsTarget = Number(
    goals.reduce((sum, g) => sum + (g.targetAmount || 0), 0).toFixed(2)
  );

  const daysInMonth = new Date(Date.UTC(targetYear, targetMonth, 0)).getUTCDate();
  const isCurrentMonth =
    targetYear === now.getUTCFullYear() && targetMonth === now.getUTCMonth() + 1;
  const elapsedDays = isCurrentMonth ? Math.max(now.getUTCDate(), 1) : daysInMonth;
  const averageDailySpend = Number((monthly.expense / elapsedDays).toFixed(2));

  const monthOverMonthExpensePct =
    previous.expense > 0
      ? Number((((monthly.expense - previous.expense) / previous.expense) * 100).toFixed(1))
      : null;

  // Chart 1: Income vs Expense
  const incomeVsExpense = [
    { name: "Income", amount: Number(monthly.income.toFixed(2)), fill: "#10B981" },
    { name: "Expenses", amount: Number(monthly.expense.toFixed(2)), fill: "#F43F5E" },
  ];

  // Chart 2: Category Distribution
  const categoryDistribution = categoryExpenses.map((row) => ({
    categoryId: row._id,
    name: row.cat?.name || "Uncategorized",
    color: row.cat?.color || "#64748B",
    icon: row.cat?.icon || "Tag",
    amount: Number(row.total.toFixed(2)),
    count: row.count,
    percentage:
      monthly.expense > 0
        ? Number(((row.total / monthly.expense) * 100).toFixed(1))
        : 0,
  }));

  const highestCategory = categoryDistribution[0] || null;

  // Chart 3: Monthly Trend (Last 6 months ending targetMonth)
  const monthlyTrend = [];
  for (let i = 5; i >= 0; i--) {
    const d = new Date(Date.UTC(targetYear, targetMonth - 1 - i, 1));
    const y = d.getUTCFullYear();
    const m = d.getUTCMonth() + 1;
    let inc = 0;
    let exp = 0;
    for (const row of monthlyTrendAgg) {
      if (row._id.year === y && row._id.month === m) {
        if (row._id.type === "income") inc = row.total;
        if (row._id.type === "expense") exp = row.total;
      }
    }
    monthlyTrend.push({
      label: `${MONTH_NAMES[m - 1]} ${String(y).slice(-2)}`,
      month: m,
      year: y,
      income: Number(inc.toFixed(2)),
      expense: Number(exp.toFixed(2)),
      net: Number((inc - exp).toFixed(2)),
    });
  }

  // Chart 4: Weekly Spending Pattern (Sun..Sat)
  const dayNames = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
  const weeklyMap = new Map(weeklyRaw.map((r) => [r._id, r]));
  const weeklySpending = dayNames.map((day, idx) => {
    const entry = weeklyMap.get(idx + 1);
    return {
      day,
      amount: Number((entry?.total || 0).toFixed(2)),
      count: entry?.count || 0,
    };
  });

  // Chart 5: Yearly Overview (12 months of targetYear)
  const yearlyOverview = MONTH_NAMES.map((name, idx) => {
    const m = idx + 1;
    let inc = 0;
    let exp = 0;
    for (const row of yearlyAgg) {
      if (row._id.month === m) {
        if (row._id.type === "income") inc = row.total;
        if (row._id.type === "expense") exp = row.total;
      }
    }
    return {
      month: name,
      income: Number(inc.toFixed(2)),
      expense: Number(exp.toFixed(2)),
      savings: Number(Math.max(0, inc - exp).toFixed(2)),
    };
  });

  // Chart 6: Budget Utilization Chart (overall + category budgets)
  const spentMap = new Map(
    categoryDistribution.map((c) => [String(c.categoryId), c.amount])
  );
  const budgetUtilizationChart = budgets.map((b) => {
    const spent =
      b.scope === "overall" ? monthly.expense : spentMap.get(String(b.category?._id)) || 0;
    return {
      id: b._id,
      name: b.scope === "overall" ? "Overall Budget" : b.category?.name || "Category",
      budget: Number(b.amount.toFixed(2)),
      spent: Number(spent.toFixed(2)),
      remaining: Number(Math.max(0, b.amount - spent).toFixed(2)),
      utilization: b.amount > 0 ? Number(((spent / b.amount) * 100).toFixed(1)) : 0,
    };
  });

  // Chart 7: Savings Growth / Goal Progress
  const savingsGrowth = goals.map((g) => ({
    id: g._id,
    title: g.title,
    saved: Number((g.currentAmount || 0).toFixed(2)),
    target: Number(g.targetAmount.toFixed(2)),
    remaining: Number(Math.max(0, g.targetAmount - (g.currentAmount || 0)).toFixed(2)),
    progress:
      g.targetAmount > 0
        ? Math.min(100, Number((((g.currentAmount || 0) / g.targetAmount) * 100).toFixed(1)))
        : 0,
  }));

  return {
    period: { month: targetMonth, year: targetYear },
    summary: {
      totalIncome: Number(overall.income.toFixed(2)),
      totalExpenses: Number(overall.expense.toFixed(2)),
      availableBalance,
      monthlyIncome: Number(monthly.income.toFixed(2)),
      monthlyExpenses: Number(monthly.expense.toFixed(2)),
      monthlyNet: monthlySavingsNet,
      previousMonthIncome: Number(previous.income.toFixed(2)),
      previousMonthExpenses: Number(previous.expense.toFixed(2)),
      monthOverMonthExpensePct,
      monthlyBudget: Number(monthlyBudget.toFixed(2)),
      budgetRemaining,
      budgetUtilization,
      totalSavings,
      savingsTarget,
      savingsRate,
      totalTransactions,
      monthlyTransactionCount: monthly.incomeCount + monthly.expenseCount,
      averageDailySpend,
      highestCategory,
    },
    charts: {
      incomeVsExpense,
      categoryDistribution,
      monthlyTrend,
      weeklySpending,
      yearlyOverview,
      budgetUtilizationChart,
      savingsGrowth,
    },
    recentTransactions,
  };
}
