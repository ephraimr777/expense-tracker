import mongoose from "mongoose";
import { RecurringTransaction } from "../models/RecurringTransaction.js";
import { Transaction } from "../models/Transaction.js";
import { User } from "../models/User.js";
import { createDeduplicatedNotification } from "./notificationService.js";

export function normalizeMonthlyCost(amount, frequency) {
  if (frequency === "daily") return amount * 30;
  if (frequency === "weekly") return amount * 4.33;
  if (frequency === "monthly") return amount;
  if (frequency === "yearly") return amount / 12;
  return amount;
}

export function normalizeAnnualCost(amount, frequency) {
  if (frequency === "daily") return amount * 365;
  if (frequency === "weekly") return amount * 52;
  if (frequency === "monthly") return amount * 12;
  if (frequency === "yearly") return amount;
  return amount * 12;
}

export async function emitUpcomingRenewalAlerts(userId, now = new Date()) {
  const user = await User.findById(userId).select("notificationPreferences").lean();
  if (!user || user.notificationPreferences?.recurringAlerts === false) {
    return 0;
  }

  const windowEnd = new Date(now.getTime() + 3 * 24 * 60 * 60 * 1000);
  const windowStart = new Date(now.getTime() - 24 * 60 * 60 * 1000);

  const dueSoon = await RecurringTransaction.find({
    user: userId,
    type: "expense",
    isSubscription: true,
    isActive: true,
    nextExecutionDate: { $gte: windowStart, $lte: windowEnd },
  });

  let created = 0;
  for (const sub of dueSoon) {
    const nextDate = new Date(sub.nextExecutionDate);
    const nextTime = nextDate.getTime();
    const lastAlertTime = sub.lastRenewalAlertForDate
      ? new Date(sub.lastRenewalAlertForDate).getTime()
      : null;

    if (lastAlertTime === nextTime) continue;

    const daysRemaining = Math.max(
      0,
      Math.ceil((nextTime - now.getTime()) / (24 * 60 * 60 * 1000))
    );
    const dueLabel =
      daysRemaining === 0
        ? "today"
        : daysRemaining === 1
        ? "tomorrow"
        : `in ${daysRemaining} days`;

    const dateKey = nextDate.toISOString().slice(0, 10);
    const dedupeKey = `sub-${sub._id}-${dateKey}`;

    const result = await createDeduplicatedNotification({
      user: userId,
      type: "subscription_renewal",
      title: `Subscription Renewal Due: ${sub.title}`,
      message: `${sub.provider || sub.title} (${sub.amount.toFixed(
        2
      )}) renews ${dueLabel} on ${dateKey}.`,
      dedupeKey,
      metadata: {
        recurringId: sub._id,
        renewalDate: sub.nextExecutionDate,
        amount: sub.amount,
      },
    });

    sub.lastRenewalAlertForDate = sub.nextExecutionDate;
    await sub.save();
    if (result.created) {
      created += 1;
    }
  }

  return created;
}

export async function detectSubscriptionCandidates(userId, trackedTitlesSet) {
  const userObjectId = new mongoose.Types.ObjectId(userId);
  const expenses = await Transaction.find({
    user: userObjectId,
    type: "expense",
  })
    .populate("category", "name color icon")
    .sort({ date: 1 })
    .lean();

  const grouped = new Map();
  for (const tx of expenses) {
    const key = tx.title.trim().toLowerCase();
    if (!key || trackedTitlesSet.has(key)) continue;
    if (!grouped.has(key)) grouped.set(key, []);
    grouped.get(key).push(tx);
  }

  const candidates = [];
  for (const [, list] of grouped.entries()) {
    if (list.length < 2) continue;
    const amounts = list.map((t) => t.amount);
    const avgAmount = amounts.reduce((a, b) => a + b, 0) / amounts.length;
    const maxDeviation = Math.max(
      ...amounts.map((a) => Math.abs(a - avgAmount) / Math.max(avgAmount, 1))
    );
    if (maxDeviation > 0.15) continue;

    const intervals = [];
    for (let i = 1; i < list.length; i++) {
      const diffDays =
        (new Date(list[i].date).getTime() - new Date(list[i - 1].date).getTime()) /
        (24 * 60 * 60 * 1000);
      if (diffDays > 0) intervals.push(diffDays);
    }
    if (intervals.length === 0) continue;

    const avgInterval =
      intervals.reduce((a, b) => a + b, 0) / intervals.length;
    let detectedFrequency = null;
    if (avgInterval >= 5 && avgInterval <= 10) detectedFrequency = "weekly";
    else if (avgInterval >= 24 && avgInterval <= 36) detectedFrequency = "monthly";
    else if (avgInterval >= 345 && avgInterval <= 385) detectedFrequency = "yearly";

    if (!detectedFrequency) continue;

    const latest = list[list.length - 1];
    candidates.push({
      title: latest.title,
      amount: Number(avgAmount.toFixed(2)),
      frequency: detectedFrequency,
      occurrences: list.length,
      lastPaidDate: latest.date,
      category: latest.category,
      paymentMethod: latest.paymentMethod,
    });
  }

  return candidates.slice(0, 6);
}

export async function getSubscriptionsOverview(userId) {
  const now = new Date();
  await emitUpcomingRenewalAlerts(userId, now);

  const subscriptions = await RecurringTransaction.find({
    user: userId,
    type: "expense",
    isSubscription: true,
  })
    .populate("category", "name type color icon")
    .sort({ isActive: -1, nextExecutionDate: 1 })
    .lean();

  let monthlyTotal = 0;
  let annualTotal = 0;
  let activeCount = 0;

  const upcomingWindowEnd = new Date(now.getTime() + 14 * 24 * 60 * 60 * 1000);

  const enriched = subscriptions.map((sub) => {
    const monthlyEquivalent = Number(
      normalizeMonthlyCost(sub.amount, sub.frequency).toFixed(2)
    );
    const annualEquivalent = Number(
      normalizeAnnualCost(sub.amount, sub.frequency).toFixed(2)
    );
    if (sub.isActive) {
      activeCount += 1;
      monthlyTotal += monthlyEquivalent;
      annualTotal += annualEquivalent;
    }

    const nextDate = new Date(sub.nextExecutionDate);
    const daysUntilRenewal = Math.ceil(
      (nextDate.getTime() - now.getTime()) / (24 * 60 * 60 * 1000)
    );

    return {
      ...sub,
      monthlyEquivalent,
      annualEquivalent,
      daysUntilRenewal,
      dueSoon: sub.isActive && nextDate <= upcomingWindowEnd,
    };
  });

  const upcomingRenewals = enriched.filter((s) => s.dueSoon);
  const trackedTitlesSet = new Set(
    subscriptions.map((s) => s.title.trim().toLowerCase())
  );
  const detectedCandidates = await detectSubscriptionCandidates(
    userId,
    trackedTitlesSet
  );

  return {
    summary: {
      totalCount: enriched.length,
      activeCount,
      monthlyTotal: Number(monthlyTotal.toFixed(2)),
      annualTotal: Number(annualTotal.toFixed(2)),
      upcomingCount: upcomingRenewals.length,
    },
    subscriptions: enriched,
    upcomingRenewals,
    detectedCandidates,
  };
}
