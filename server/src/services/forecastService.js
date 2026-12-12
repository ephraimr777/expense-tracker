import mongoose from "mongoose";
import { RecurringTransaction } from "../models/RecurringTransaction.js";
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

function linearRegressionPredict(values) {
  const n = values.length;
  if (n < 2) return values[n - 1] || 0;
  let sumX = 0;
  let sumY = 0;
  let sumXY = 0;
  let sumXX = 0;
  for (let i = 0; i < n; i++) {
    sumX += i;
    sumY += values[i];
    sumXY += i * values[i];
    sumXX += i * i;
  }
  const denom = n * sumXX - sumX * sumX;
  if (denom === 0) return sumY / n;
  const slope = (n * sumXY - sumX * sumY) / denom;
  const intercept = (sumY - slope * sumX) / n;
  return Math.max(0, intercept + slope * n);
}

function weightedMovingAverage(values) {
  if (values.length === 0) return 0;
  let weightedSum = 0;
  let weightTotal = 0;
  for (let i = 0; i < values.length; i++) {
    const w = i + 1;
    weightedSum += values[i] * w;
    weightTotal += w;
  }
  return weightedSum / weightTotal;
}

function monthlyRecurringBaseline(rules) {
  let total = 0;
  for (const r of rules) {
    if (!r.isActive || r.type !== "expense") continue;
    if (r.frequency === "daily") total += r.amount * 30;
    else if (r.frequency === "weekly") total += r.amount * 4.33;
    else if (r.frequency === "monthly") total += r.amount;
    else if (r.frequency === "yearly") total += r.amount / 12;
  }
  return Number(total.toFixed(2));
}

export async function buildExpenseForecast(userId, { month, year } = {}) {
  const now = new Date();
  const targetYear = Number(year) || now.getUTCFullYear();
  const targetMonth = Number(month) || now.getUTCMonth() + 1;
  const userObjectId = new mongoose.Types.ObjectId(userId);

  const windowEnd = new Date(Date.UTC(targetYear, targetMonth, 0, 23, 59, 59, 999));
  const windowStart = new Date(Date.UTC(targetYear, targetMonth - 12, 1, 0, 0, 0, 0));

  const nextMonthDate = new Date(Date.UTC(targetYear, targetMonth, 1));
  const nextMonthLabel = `${MONTH_NAMES[nextMonthDate.getUTCMonth()]} ${String(
    nextMonthDate.getUTCFullYear()
  ).slice(-2)}`;

  const [monthlyAgg, categoryAgg, recurringRules] = await Promise.all([
    Transaction.aggregate([
      {
        $match: {
          user: userObjectId,
          type: "expense",
          date: { $gte: windowStart, $lte: windowEnd },
        },
      },
      {
        $group: {
          _id: { year: { $year: "$date" }, month: { $month: "$date" } },
          total: { $sum: "$amount" },
          count: { $sum: 1 },
        },
      },
      { $sort: { "_id.year": 1, "_id.month": 1 } },
    ]),
    Transaction.aggregate([
      {
        $match: {
          user: userObjectId,
          type: "expense",
          date: { $gte: windowStart, $lte: windowEnd },
        },
      },
      {
        $group: {
          _id: {
            category: "$category",
            year: { $year: "$date" },
            month: { $month: "$date" },
          },
          total: { $sum: "$amount" },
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
    ]),
    RecurringTransaction.find({
      user: userObjectId,
      type: "expense",
      isActive: true,
    }).lean(),
  ]);

  const historical = monthlyAgg.map((row) => ({
    year: row._id.year,
    month: row._id.month,
    label: `${MONTH_NAMES[row._id.month - 1]} ${String(row._id.year).slice(-2)}`,
    actual: Number(row.total.toFixed(2)),
    count: row.count,
  }));

  const recurringBaseline = monthlyRecurringBaseline(recurringRules);
  const monthsAnalyzed = historical.length;

  if (monthsAnalyzed < 2) {
    return {
      sufficientData: false,
      predictedNextMonth: null,
      predictedRange: null,
      nextMonthLabel,
      confidence: "insufficient",
      confidenceScore: 0,
      monthsAnalyzed,
      minMonthsRequired: 2,
      recurringBaseline,
      historical,
      predictedVsActual: historical.map((h) => ({
        label: h.label,
        actual: h.actual,
        predicted: null,
      })),
      categoryForecasts: [],
      limitations: [
        `Only ${monthsAnalyzed} month(s) of recorded expense history found. At least 2 distinct months of expenses are required before predicting future spending.`,
        "No fabricated projections are generated when historical records are insufficient.",
      ],
    };
  }

  const values = historical.map((h) => h.actual);
  const mean = values.reduce((a, b) => a + b, 0) / values.length;
  const variance =
    values.reduce((acc, v) => acc + Math.pow(v - mean, 2), 0) / values.length;
  const stdDev = Math.sqrt(variance);
  const cv = mean > 0 ? stdDev / mean : 1;

  const wmaPrediction = weightedMovingAverage(values);
  const trendPrediction = linearRegressionPredict(values);
  let blendedPrediction = 0.65 * wmaPrediction + 0.35 * trendPrediction;
  if (recurringBaseline > 0 && blendedPrediction < recurringBaseline) {
    blendedPrediction = recurringBaseline;
  }
  const predictedNextMonth = Number(blendedPrediction.toFixed(2));

  // Walk-forward predicted vs actual on historical months
  const predictedVsActual = historical.map((item, idx) => {
    if (idx === 0) {
      return {
        label: item.label,
        actual: item.actual,
        predicted: item.actual,
        isForecast: false,
      };
    }
    const prior = values.slice(0, idx);
    const backtest =
      prior.length >= 2
        ? 0.65 * weightedMovingAverage(prior) + 0.35 * linearRegressionPredict(prior)
        : prior[0];
    return {
      label: item.label,
      actual: item.actual,
      predicted: Number(backtest.toFixed(2)),
      isForecast: false,
    };
  });

  predictedVsActual.push({
    label: `${nextMonthLabel} (Est.)`,
    actual: null,
    predicted: predictedNextMonth,
    isForecast: true,
  });

  // Residual-based confidence score
  const backtestErrors = predictedVsActual
    .slice(1, -1)
    .filter((p) => p.actual > 0)
    .map((p) => Math.abs(p.actual - p.predicted) / p.actual);
  const meanAbsPctError =
    backtestErrors.length > 0
      ? backtestErrors.reduce((a, b) => a + b, 0) / backtestErrors.length
      : cv;

  const sampleBonus = Math.min(20, monthsAnalyzed * 3.5);
  const rawScore = 80 - meanAbsPctError * 55 - cv * 20 + sampleBonus;
  const confidenceScore = Math.max(20, Math.min(95, Math.round(rawScore)));
  const confidence =
    confidenceScore >= 75 ? "high" : confidenceScore >= 50 ? "medium" : "low";

  const margin = Math.max(stdDev * 0.85, predictedNextMonth * 0.08);
  const predictedRange = {
    low: Number(Math.max(recurringBaseline, predictedNextMonth - margin).toFixed(2)),
    high: Number((predictedNextMonth + margin).toFixed(2)),
  };

  // Top category breakdown predictions
  const byCategory = new Map();
  for (const row of categoryAgg) {
    const key = String(row._id.category);
    if (!byCategory.has(key)) {
      byCategory.set(key, {
        categoryId: key,
        name: row.cat?.name || "Uncategorized",
        color: row.cat?.color || "#64748B",
        totals: [],
      });
    }
    byCategory.get(key).totals.push(row.total);
  }

  const categoryForecasts = Array.from(byCategory.values())
    .map((c) => {
      const avg = c.totals.reduce((s, v) => s + v, 0) / monthsAnalyzed;
      const share = predictedNextMonth > 0 ? (avg / predictedNextMonth) * 100 : 0;
      return {
        categoryId: c.categoryId,
        name: c.name,
        color: c.color,
        predictedAmount: Number(avg.toFixed(2)),
        sharePct: Number(share.toFixed(1)),
      };
    })
    .sort((a, b) => b.predictedAmount - a.predictedAmount)
    .slice(0, 5);

  const limitations = [
    `Based on ${monthsAnalyzed} month(s) of recorded expense history using weighted moving average + linear trend.`,
    "Large one-off purchases, seasonal events, or unscheduled expenses can cause actual spending to fall outside the projected range.",
  ];
  if (monthsAnalyzed < 4) {
    limitations.push(
      "Confidence improves once 4 or more complete months of expenses are recorded."
    );
  }
  if (recurringBaseline > 0) {
    limitations.push(
      `Includes a committed monthly recurring expense floor of ${recurringBaseline.toFixed(
        2
      )}.`
    );
  }

  return {
    sufficientData: true,
    predictedNextMonth,
    predictedRange,
    nextMonthLabel,
    confidence,
    confidenceScore,
    monthsAnalyzed,
    minMonthsRequired: 2,
    recurringBaseline,
    averageMonthlyExpense: Number(mean.toFixed(2)),
    historical,
    predictedVsActual,
    categoryForecasts,
    limitations,
  };
}
