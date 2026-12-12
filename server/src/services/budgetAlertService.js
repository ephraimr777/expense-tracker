import mongoose from "mongoose";
import { Budget } from "../models/Budget.js";
import { Transaction } from "../models/Transaction.js";
import { User } from "../models/User.js";
import { sendEmail } from "../config/mailer.js";
import { createDeduplicatedNotification } from "./notificationService.js";

export async function evaluateBudgetAlertsForDate(userId, dateInput) {
  const date = new Date(dateInput);
  if (Number.isNaN(date.getTime())) return;

  const user = await User.findById(userId).lean();
  if (!user || user.notificationPreferences?.budgetAlerts === false) {
    return;
  }

  const year = date.getUTCFullYear();
  const month = date.getUTCMonth() + 1;

  const budgets = await Budget.find({ user: userId, year, month })
    .populate("category", "name")
    .lean();

  if (!budgets.length) return;

  const startOfMonth = new Date(Date.UTC(year, month - 1, 1, 0, 0, 0, 0));
  const endOfMonth = new Date(Date.UTC(year, month, 0, 23, 59, 59, 999));

  const userObjectId = new mongoose.Types.ObjectId(userId);
  const spendAgg = await Transaction.aggregate([
    {
      $match: {
        user: userObjectId,
        type: "expense",
        date: { $gte: startOfMonth, $lte: endOfMonth },
      },
    },
    {
      $group: {
        _id: "$category",
        spent: { $sum: "$amount" },
      },
    },
  ]);

  const totalSpent = spendAgg.reduce((sum, item) => sum + item.spent, 0);
  const spentByCategory = new Map(
    spendAgg.map((item) => [String(item._id), item.spent])
  );

  for (const budget of budgets) {
    if (!budget.amount || budget.amount <= 0) continue;

    const spent =
      budget.scope === "overall"
        ? totalSpent
        : spentByCategory.get(String(budget.category?._id || budget.category)) || 0;

    const pct = Math.round((spent / budget.amount) * 100);
    const label =
      budget.scope === "overall"
        ? "Overall Monthly Budget"
        : `${budget.category?.name || "Category"} Budget`;

    if (spent > budget.amount) {
      const dedupeKey = `budget-${budget._id}-${year}-${month}-exceeded`;
      const message = `${label} for ${month}/${year} exceeded (${pct}% used: ${spent.toFixed(
        2
      )} / ${budget.amount.toFixed(2)} ${user.currency}).`;
      const { created } = await createDeduplicatedNotification({
        user: userId,
        type: "budget_exceeded",
        title: `${label} Exceeded`,
        message,
        dedupeKey,
        metadata: { budgetId: budget._id, month, year, spent, limit: budget.amount, pct },
      });
      if (created && user.notificationPreferences?.emailNotifications) {
        sendEmail({
          to: user.email,
          subject: `Alert: ${label} Exceeded`,
          text: message,
        }).catch(() => {});
      }
    } else if (pct >= (budget.alertThreshold || 80)) {
      const dedupeKey = `budget-${budget._id}-${year}-${month}-warning`;
      const message = `You have used ${pct}% of your ${label} for ${month}/${year} (${spent.toFixed(
        2
      )} / ${budget.amount.toFixed(2)} ${user.currency}).`;
      await createDeduplicatedNotification({
        user: userId,
        type: "budget_warning",
        title: `${label} Warning (${pct}%)`,
        message,
        dedupeKey,
        metadata: { budgetId: budget._id, month, year, spent, limit: budget.amount, pct },
      });
    }
  }
}
