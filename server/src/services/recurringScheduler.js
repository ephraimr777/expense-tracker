import cron from "node-cron";
import { RecurringTransaction } from "../models/RecurringTransaction.js";
import { Transaction } from "../models/Transaction.js";
import { User } from "../models/User.js";
import { evaluateBudgetAlertsForDate } from "./budgetAlertService.js";
import { createDeduplicatedNotification } from "./notificationService.js";

export function computeNextExecutionDate(currentDate, frequency) {
  const next = new Date(currentDate);
  if (frequency === "daily") {
    next.setUTCDate(next.getUTCDate() + 1);
  } else if (frequency === "weekly") {
    next.setUTCDate(next.getUTCDate() + 7);
  } else if (frequency === "monthly") {
    const day = next.getUTCDate();
    next.setUTCMonth(next.getUTCMonth() + 1);
    if (next.getUTCDate() < day) {
      next.setUTCDate(0);
    }
  } else if (frequency === "yearly") {
    next.setUTCFullYear(next.getUTCFullYear() + 1);
  }
  return next;
}

const activeRuleLocks = new Set();

export async function processDueRecurringTransactions({
  userId = null,
  asOfDate = new Date(),
} = {}) {
  let processedCount = 0;

  const query = {
    isActive: true,
    nextExecutionDate: { $lte: asOfDate },
  };
  if (userId) {
    query.user = userId;
  }

  const dueRules = await RecurringTransaction.find(query);
  const userPrefCache = new Map();

  for (const rule of dueRules) {
    const ruleKey = String(rule._id);
    if (activeRuleLocks.has(ruleKey)) {
      continue;
    }
    activeRuleLocks.add(ruleKey);

    try {
      const freshRule = await RecurringTransaction.findById(rule._id);
      if (!freshRule || !freshRule.isActive || freshRule.nextExecutionDate > asOfDate) {
        continue;
      }

      const userKey = String(freshRule.user);
      if (!userPrefCache.has(userKey)) {
        const userDoc = await User.findById(freshRule.user)
          .select("notificationPreferences")
          .lean();
        userPrefCache.set(
          userKey,
          userDoc?.notificationPreferences?.recurringAlerts !== false
        );
      }
      const allowRecurringAlert = userPrefCache.get(userKey);

      let guard = 0;
      while (
        freshRule.isActive &&
        freshRule.nextExecutionDate <= asOfDate &&
        guard < 24
      ) {
        if (freshRule.endDate && freshRule.nextExecutionDate > freshRule.endDate) {
          freshRule.isActive = false;
          break;
        }

        const executionDate = new Date(freshRule.nextExecutionDate);
        const dateKey = executionDate.toISOString().slice(0, 10);

        const createdTx = await Transaction.create({
          user: freshRule.user,
          title: freshRule.title,
          amount: freshRule.amount,
          type: freshRule.type,
          category: freshRule.category,
          paymentMethod: freshRule.paymentMethod,
          description:
            freshRule.description ||
            `Auto-generated from recurring schedule (${freshRule.frequency})`,
          date: executionDate,
          isRecurringInstance: true,
          recurringId: freshRule._id,
        });

        freshRule.executionCount += 1;
        freshRule.lastExecutedAt = executionDate;
        freshRule.executionHistory.push({
          executedAt: executionDate,
          transactionId: createdTx._id,
          amount: freshRule.amount,
        });

        const nextDate = computeNextExecutionDate(executionDate, freshRule.frequency);
        freshRule.nextExecutionDate = nextDate;
        if (freshRule.endDate && nextDate > freshRule.endDate) {
          freshRule.isActive = false;
        }

        processedCount += 1;
        guard += 1;

        if (allowRecurringAlert) {
          await createDeduplicatedNotification({
            user: freshRule.user,
            type: "recurring_generated",
            title: "Recurring Transaction Recorded",
            message: `${freshRule.title} (${freshRule.type}: ${freshRule.amount.toFixed(
              2
            )}) was automatically recorded.`,
            dedupeKey: `rec-${freshRule._id}-${dateKey}-${createdTx._id}`,
            metadata: {
              recurringId: freshRule._id,
              transactionId: createdTx._id,
            },
          });
        }

        if (freshRule.type === "expense") {
          await evaluateBudgetAlertsForDate(freshRule.user, executionDate);
        }
      }

      await freshRule.save();
    } finally {
      activeRuleLocks.delete(ruleKey);
    }
  }

  return { processedCount, skipped: false };
}

export function startRecurringScheduler() {
  // Run hourly at minute 5
  const task = cron.schedule("5 * * * *", () => {
    processDueRecurringTransactions().catch((err) => {
      console.error("Recurring scheduler error:", err.message);
    });
  });
  return task;
}
