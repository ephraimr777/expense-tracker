import cron from "node-cron";
import { Notification } from "../models/Notification.js";
import { RecurringTransaction } from "../models/RecurringTransaction.js";
import { Transaction } from "../models/Transaction.js";
import { evaluateBudgetAlertsForDate } from "./budgetAlertService.js";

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

let isProcessing = false;

export async function processDueRecurringTransactions({ userId = null, asOfDate = new Date() } = {}) {
  if (isProcessing) return { processedCount: 0, skipped: true };
  isProcessing = true;

  let processedCount = 0;

  try {
    const query = {
      isActive: true,
      nextExecutionDate: { $lte: asOfDate },
    };
    if (userId) {
      query.user = userId;
    }

    const dueRules = await RecurringTransaction.find(query);

    for (const rule of dueRules) {
      let guard = 0;
      while (
        rule.isActive &&
        rule.nextExecutionDate <= asOfDate &&
        guard < 24
      ) {
        if (rule.endDate && rule.nextExecutionDate > rule.endDate) {
          rule.isActive = false;
          break;
        }

        const executionDate = new Date(rule.nextExecutionDate);

        const createdTx = await Transaction.create({
          user: rule.user,
          title: rule.title,
          amount: rule.amount,
          type: rule.type,
          category: rule.category,
          paymentMethod: rule.paymentMethod,
          description:
            rule.description || `Auto-generated from recurring schedule (${rule.frequency})`,
          date: executionDate,
          isRecurringInstance: true,
          recurringId: rule._id,
        });

        rule.executionCount += 1;
        rule.lastExecutedAt = executionDate;
        rule.executionHistory.push({
          executedAt: executionDate,
          transactionId: createdTx._id,
          amount: rule.amount,
        });

        const nextDate = computeNextExecutionDate(executionDate, rule.frequency);
        rule.nextExecutionDate = nextDate;
        if (rule.endDate && nextDate > rule.endDate) {
          rule.isActive = false;
        }

        processedCount += 1;
        guard += 1;

        await Notification.create({
          user: rule.user,
          type: "recurring_generated",
          title: "Recurring Transaction Recorded",
          message: `${rule.title} (${rule.type}: ${rule.amount.toFixed(
            2
          )}) was automatically recorded.`,
          metadata: {
            recurringId: rule._id,
            transactionId: createdTx._id,
          },
        });

        if (rule.type === "expense") {
          await evaluateBudgetAlertsForDate(rule.user, executionDate);
        }
      }

      await rule.save();
    }

    return { processedCount, skipped: false };
  } finally {
    isProcessing = false;
  }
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
