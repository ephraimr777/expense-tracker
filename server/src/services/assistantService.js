import { env } from "../config/env.js";
import { AssistantMessage } from "../models/AssistantMessage.js";
import { Budget } from "../models/Budget.js";
import { SavingsGoal } from "../models/SavingsGoal.js";
import { Transaction } from "../models/Transaction.js";
import { User } from "../models/User.js";
import { syncAndListChallenges } from "./challengeService.js";
import { buildDashboardData } from "./dashboardService.js";
import { buildExpenseForecast } from "./forecastService.js";
import { computeFinancialHealthScore } from "./healthScoreService.js";
import { getSubscriptionsOverview } from "./subscriptionService.js";

function formatMoney(amount, currency = "INR") {
  const num = Number(amount || 0);
  if (currency === "INR") return `Rs. ${num.toLocaleString("en-IN", { maximumFractionDigits: 2 })}`;
  return `${currency} ${num.toLocaleString("en-US", { maximumFractionDigits: 2 })}`;
}

async function gatherUserFinancialSnapshot(userId) {
  const [user, dashboard, forecast, subscriptions, challengesData, recentTx, budgets, goals] =
    await Promise.all([
      User.findById(userId).select("name currency").lean(),
      buildDashboardData(userId),
      buildExpenseForecast(userId),
      getSubscriptionsOverview(userId),
      syncAndListChallenges(userId),
      Transaction.find({ user: userId })
        .populate("category", "name type")
        .sort({ date: -1 })
        .limit(12)
        .lean(),
      Budget.find({ user: userId })
        .populate("category", "name")
        .sort({ year: -1, month: -1 })
        .limit(8)
        .lean(),
      SavingsGoal.find({ user: userId }).lean(),
    ]);

  const healthScore = computeFinancialHealthScore(dashboard, forecast);
  const currency = user?.currency || "INR";

  return {
    userName: user?.name || "User",
    currency,
    dashboard,
    forecast,
    healthScore,
    subscriptions,
    challengesData,
    recentTx,
    budgets,
    goals,
  };
}

function buildAnalyticalReply(question, snap) {
  const q = question.toLowerCase();
  const c = snap.currency;
  const s = snap.dashboard.summary;
  const cats = snap.dashboard.charts.categoryDistribution || [];
  const topCat = cats[0];
  const secondCat = cats[1];

  if (s.totalTransactions === 0) {
    return (
      `Hello ${snap.userName}, your account currently has 0 recorded transactions. ` +
      "Add your income and expense entries (or use the Receipt Scanner / Load Demo Data) so I can analyze your real spending patterns, forecast upcoming expenses, and compute your Financial Health Score."
    );
  }

  // Intent: Forecast / prediction
  if (/forecast|predict|next\s*month|upcoming\s*expense|future/.test(q)) {
    if (!snap.forecast.sufficientData) {
      return (
        `I currently found ${snap.forecast.monthsAnalyzed} month(s) of expense history. ` +
        "At least 2 distinct months of recorded expenses are needed before generating an expense forecast—so I will not fabricate a prediction."
      );
    }
    return (
      `Based on ${snap.forecast.monthsAnalyzed} months of your real expense history, projected spending for ${snap.forecast.nextMonthLabel} is ` +
      `${formatMoney(snap.forecast.predictedNextMonth, c)} (expected range: ${formatMoney(
        snap.forecast.predictedRange.low,
        c
      )} – ${formatMoney(snap.forecast.predictedRange.high, c)}, confidence: ${
        snap.forecast.confidence
      } at ${snap.forecast.confidenceScore}%). ` +
      `Your active recurring expense baseline accounts for ${formatMoney(
        snap.forecast.recurringBaseline,
        c
      )}/month.`
    );
  }

  // Intent: Subscriptions
  if (/subscript|recurring|renewal|netflix|internet|bill/.test(q)) {
    const subSum = snap.subscriptions.summary;
    if (subSum.activeCount === 0) {
      return (
        "You currently have no active tracked subscriptions. Visit the Subscriptions page to flag recurring payments or promote detected repeating expenses so renewal alerts and annual costs are tracked."
      );
    }
    const listText = snap.subscriptions.subscriptions
      .filter((x) => x.isActive)
      .slice(0, 4)
      .map(
        (x) =>
          `${x.title} (${formatMoney(x.amount, c)}/${x.frequency}, next: ${new Date(
            x.nextExecutionDate
          )
            .toISOString()
            .slice(0, 10)})`
      )
      .join("; ");
    return (
      `You have ${subSum.activeCount} active subscription(s) totaling ${formatMoney(
        subSum.monthlyTotal,
        c
      )}/month (${formatMoney(subSum.annualTotal, c)}/year). ` +
      `Active items: ${listText}.`
    );
  }

  // Intent: Health score
  if (/health|score|grade|rating/.test(q)) {
    const hs = snap.healthScore;
    if (!hs.hasEnoughData) return hs.summary;
    const pillarSummary = hs.pillars
      .map((p) => `${p.name}: ${p.score}/${p.maxScore}`)
      .join(" | ");
    return (
      `Your Financial Health Score is ${hs.score}/100 (${hs.grade} — ${hs.statusLabel}). ` +
      `Breakdown: ${pillarSummary}. ` +
      `Priority tip: ${hs.recommendations[0]}`
    );
  }

  // Intent: Savings tips / reduce spending / advice
  if (/save|saving|tip|improv|cut|reduc|advic|goal/.test(q)) {
    const tips = [];
    if (topCat) {
      const cut10 = topCat.amount * 0.1;
      tips.push(
        `Trimming 10% from your top expense category (${topCat.name}: ${formatMoney(
          topCat.amount,
          c
        )}) saves ${formatMoney(cut10, c)} this month.`
      );
    }
    if (secondCat) {
      tips.push(
        `Your second-largest category is ${secondCat.name} at ${formatMoney(
          secondCat.amount,
          c
        )} (${secondCat.percentage}% of monthly spend).`
      );
    }
    if (snap.subscriptions.summary.monthlyTotal > 0) {
      tips.push(
        `Reviewing your ${snap.subscriptions.summary.activeCount} active subscription(s) (${formatMoney(
          snap.subscriptions.summary.monthlyTotal,
          c
        )}/month) can free up recurring cashflow.`
      );
    }
    if (snap.goals.length > 0) {
      const activeGoal = snap.goals[0];
      const remaining = Math.max(0, activeGoal.targetAmount - activeGoal.currentAmount);
      tips.push(
        `Your goal "${activeGoal.title}" still needs ${formatMoney(remaining, c)} to reach target.`
      );
    }
    return (
      `Your current monthly savings rate is ${s.savingsRate}% (net ${formatMoney(
        s.monthlyNet,
        c
      )}). Realistic improvements from your records: ${tips.join(" ")}`
    );
  }

  // Intent: Spending pattern / category / explain
  if (/spend|pattern|where|categor|highest|most|top|explain/.test(q)) {
    if (cats.length === 0) {
      return `No expenses were recorded in the selected month (${snap.dashboard.period.month}/${snap.dashboard.period.year}), while lifetime expenses total ${formatMoney(
        s.totalExpenses,
        c
      )}.`;
    }
    const topThree = cats
      .slice(0, 3)
      .map((item) => `${item.name}: ${formatMoney(item.amount, c)} (${item.percentage}%)`)
      .join(", ");
    const mom =
      s.monthOverMonthExpensePct !== null
        ? `Month-over-month expenses changed by ${
            s.monthOverMonthExpensePct > 0 ? "+" : ""
          }${s.monthOverMonthExpensePct}%.`
        : "No prior month expenses exist for comparison.";
    return (
      `This month you spent ${formatMoney(s.monthlyExpenses, c)} across ${
        s.monthlyTransactionCount
      } transaction(s), averaging ${formatMoney(s.averageDailySpend, c)}/day. ` +
      `Top categories: ${topThree}. ${mom}`
    );
  }

  // Default: Comprehensive Monthly Financial Summary
  const catLine = topCat
    ? `Highest expense category: ${topCat.name} (${formatMoney(topCat.amount, c)}, ${
        topCat.percentage
      }%).`
    : "No category expenses recorded this month.";
  const budgetLine =
    s.monthlyBudget > 0
      ? `Budget utilization is ${s.budgetUtilization}% (${formatMoney(
          s.budgetRemaining,
          c
        )} remaining).`
      : "No monthly overall budget is configured yet.";
  const healthLine = snap.healthScore.hasEnoughData
    ? `Financial Health Score: ${snap.healthScore.score}/100 (${snap.healthScore.statusLabel}).`
    : "";

  return (
    `Monthly Summary for ${snap.userName}: Income ${formatMoney(
      s.monthlyIncome,
      c
    )}, Expenses ${formatMoney(s.monthlyExpenses, c)}, Net Cashflow ${formatMoney(
      s.monthlyNet,
      c
    )} (Savings rate ${s.savingsRate}%). ${catLine} ${budgetLine} ${healthLine}`.trim()
  );
}

async function callGeminiAssistant(question, snap, history) {
  if (!env.geminiApiKey) return null;
  try {
    const contextPayload = {
      user: snap.userName,
      currency: snap.currency,
      period: snap.dashboard.period,
      summary: snap.dashboard.summary,
      topCategories: snap.dashboard.charts.categoryDistribution.slice(0, 6),
      budgets: snap.dashboard.charts.budgetUtilizationChart,
      goals: snap.goals.map((g) => ({
        title: g.title,
        currentAmount: g.currentAmount,
        targetAmount: g.targetAmount,
      })),
      forecast: snap.forecast.sufficientData
        ? {
            nextMonthLabel: snap.forecast.nextMonthLabel,
            predictedNextMonth: snap.forecast.predictedNextMonth,
            confidence: snap.forecast.confidence,
            confidenceScore: snap.forecast.confidenceScore,
          }
        : { sufficientData: false, monthsAnalyzed: snap.forecast.monthsAnalyzed },
      subscriptions: snap.subscriptions.summary,
      healthScore: snap.healthScore.hasEnoughData
        ? { score: snap.healthScore.score, pillars: snap.healthScore.pillars }
        : { hasEnoughData: false },
      recentTransactions: snap.recentTx.slice(0, 8).map((t) => ({
        title: t.title,
        amount: t.amount,
        type: t.type,
        category: t.category?.name || "Other",
        date: t.date,
      })),
    };

    const recentTurns = history
      .slice(-6)
      .map((h) => `${h.role === "user" ? "User" : "Assistant"}: ${h.content}`)
      .join("\n");

    const prompt =
      "You are the Smart Expense Tracker AI Financial Assistant. Answer strictly using the authenticated user's real MongoDB financial context below. Never invent transactions, balances, or predictions. Keep guidance concise, actionable, and grounded in exact figures.\n\n" +
      `REAL USER FINANCIAL SNAPSHOT:\n${JSON.stringify(contextPayload)}\n\n` +
      (recentTurns ? `RECENT CONVERSATION:\n${recentTurns}\n\n` : "") +
      `USER QUESTION: ${question}`;

    const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${encodeURIComponent(
      env.geminiApiKey
    )}`;
    const response = await fetch(endpoint, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        contents: [{ parts: [{ text: prompt }] }],
      }),
    });
    if (!response.ok) return null;
    const data = await response.json();
    return data?.candidates?.[0]?.content?.parts?.[0]?.text?.trim() || null;
  } catch {
    return null;
  }
}

async function callOpenAiAssistant(question, snap) {
  if (!env.openaiApiKey) return null;
  try {
    const response = await fetch("https://api.openai.com/v1/chat/completions", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${env.openaiApiKey}`,
      },
      body: JSON.stringify({
        model: "gpt-4o-mini",
        temperature: 0.3,
        messages: [
          {
            role: "system",
            content:
              "You are a concise personal finance assistant. Answer ONLY from the provided user financial snapshot. Never fabricate figures. Context: " +
              JSON.stringify({
                currency: snap.currency,
                summary: snap.dashboard.summary,
                categories: snap.dashboard.charts.categoryDistribution.slice(0, 5),
                forecast: snap.forecast,
                healthScore: snap.healthScore,
                subscriptions: snap.subscriptions.summary,
              }),
          },
          { role: "user", content: question },
        ],
      }),
    });
    if (!response.ok) return null;
    const data = await response.json();
    return data?.choices?.[0]?.message?.content?.trim() || null;
  } catch {
    return null;
  }
}

export async function getAssistantHistory(userId) {
  const messages = await AssistantMessage.find({ user: userId })
    .sort({ createdAt: 1 })
    .limit(60)
    .lean();

  const llmConfigured = Boolean(env.geminiApiKey || env.openaiApiKey);
  const activeEngine = env.geminiApiKey
    ? "gemini"
    : env.openaiApiKey
    ? "openai"
    : "analytical";

  return {
    messages,
    llmConfigured,
    activeEngine,
  };
}

export async function clearAssistantHistory(userId) {
  await AssistantMessage.deleteMany({ user: userId });
}

export async function chatWithFinancialAssistant(userId, message) {
  const trimmed = message.trim();
  const [snap, history] = await Promise.all([
    gatherUserFinancialSnapshot(userId),
    AssistantMessage.find({ user: userId }).sort({ createdAt: 1 }).limit(20).lean(),
  ]);

  const userMsg = await AssistantMessage.create({
    user: userId,
    role: "user",
    content: trimmed,
    engine: "user",
  });

  let replyContent = null;
  let engine = "analytical";

  if (env.geminiApiKey) {
    replyContent = await callGeminiAssistant(trimmed, snap, history);
    if (replyContent) engine = "gemini";
  }

  if (!replyContent && env.openaiApiKey) {
    replyContent = await callOpenAiAssistant(trimmed, snap);
    if (replyContent) engine = "openai";
  }

  if (!replyContent) {
    replyContent = buildAnalyticalReply(trimmed, snap);
    engine = "analytical";
  }

  const assistantMsg = await AssistantMessage.create({
    user: userId,
    role: "assistant",
    content: replyContent,
    engine,
  });

  return {
    userMessage: userMsg,
    assistantMessage: assistantMsg,
    engine,
    llmConfigured: Boolean(env.geminiApiKey || env.openaiApiKey),
  };
}
