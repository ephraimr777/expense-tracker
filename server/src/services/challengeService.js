import mongoose from "mongoose";
import { Challenge } from "../models/Challenge.js";
import { SavingsContribution, SavingsGoal } from "../models/SavingsGoal.js";
import { Transaction } from "../models/Transaction.js";
import { createDeduplicatedNotification } from "./notificationService.js";

export function getChallengePresets() {
  const now = new Date();
  const y = now.getUTCFullYear();
  const m = now.getUTCMonth();

  const weekStart = new Date(Date.UTC(y, m, now.getUTCDate()));
  const weekEnd = new Date(weekStart.getTime() + 7 * 24 * 60 * 60 * 1000);

  const monthStart = new Date(Date.UTC(y, m, 1, 0, 0, 0, 0));
  const monthEnd = new Date(Date.UTC(y, m + 1, 0, 23, 59, 59, 999));

  const quarterEnd = new Date(Date.UTC(y, m + 3, 0, 23, 59, 59, 999));

  return [
    {
      key: "weekly_saver_3000",
      title: "Weekly Net Saver Sprint",
      description:
        "Save at least 3,000 in net cashflow or savings goal contributions over 7 days.",
      type: "weekly_savings",
      targetAmount: 3000,
      startDate: weekStart.toISOString(),
      endDate: weekEnd.toISOString(),
      badgeName: "7-Day Savings Sprinter",
      badgeIcon: "Zap",
    },
    {
      key: "monthly_cap_25000",
      title: "Monthly Discipline Spending Cap",
      description:
        "Keep total monthly expenses under 25,000 through the end of the current month.",
      type: "monthly_spending_limit",
      targetAmount: 25000,
      startDate: monthStart.toISOString(),
      endDate: monthEnd.toISOString(),
      badgeName: "Budget Guardian",
      badgeIcon: "ShieldCheck",
    },
    {
      key: "savings_milestone_100k",
      title: "100K Reserve Milestone",
      description:
        "Reach 100,000 in cumulative Savings Goals toward your long-term safety net.",
      type: "savings_milestone",
      targetAmount: 100000,
      startDate: monthStart.toISOString(),
      endDate: quarterEnd.toISOString(),
      badgeName: "Milestone Builder",
      badgeIcon: "Trophy",
    },
  ];
}

export async function syncAndListChallenges(userId) {
  const userObjectId = new mongoose.Types.ObjectId(userId);
  const now = new Date();

  const [challenges, goals] = await Promise.all([
    Challenge.find({ user: userObjectId })
      .populate("category", "name color icon")
      .sort({ status: 1, endDate: 1 }),
    SavingsGoal.find({ user: userObjectId }).lean(),
  ]);

  const totalGoalSavings = goals.reduce(
    (sum, g) => sum + (g.currentAmount || 0),
    0
  );

  const updated = [];

  for (const challenge of challenges) {
    let currentProgress = 0;

    if (challenge.type === "weekly_savings") {
      const [txAgg, contribAgg] = await Promise.all([
        Transaction.aggregate([
          {
            $match: {
              user: userObjectId,
              date: { $gte: challenge.startDate, $lte: challenge.endDate },
            },
          },
          { $group: { _id: "$type", total: { $sum: "$amount" } } },
        ]),
        SavingsContribution.aggregate([
          {
            $match: {
              user: userObjectId,
              date: { $gte: challenge.startDate, $lte: challenge.endDate },
            },
          },
          { $group: { _id: null, total: { $sum: "$amount" } } },
        ]),
      ]);

      let inc = 0;
      let exp = 0;
      for (const row of txAgg) {
        if (row._id === "income") inc = row.total;
        if (row._id === "expense") exp = row.total;
      }
      const net = Math.max(0, inc - exp);
      const contribs = contribAgg[0]?.total || 0;
      currentProgress = Number(Math.max(net, contribs).toFixed(2));

      if (currentProgress >= challenge.targetAmount) {
        if (challenge.status !== "completed") {
          challenge.status = "completed";
          challenge.completedAt = now;
        }
      } else if (now > challenge.endDate) {
        challenge.status = "failed";
      } else {
        challenge.status = "active";
      }
    } else if (challenge.type === "monthly_spending_limit") {
      const match = {
        user: userObjectId,
        type: "expense",
        date: { $gte: challenge.startDate, $lte: challenge.endDate },
      };
      if (challenge.category) {
        match.category = challenge.category._id || challenge.category;
      }
      const spentAgg = await Transaction.aggregate([
        { $match: match },
        { $group: { _id: null, total: { $sum: "$amount" } } },
      ]);
      currentProgress = Number((spentAgg[0]?.total || 0).toFixed(2));

      if (currentProgress > challenge.targetAmount) {
        challenge.status = "failed";
      } else if (now > challenge.endDate) {
        if (challenge.status !== "completed") {
          challenge.status = "completed";
          challenge.completedAt = now;
        }
      } else {
        challenge.status = "active";
      }
    } else if (challenge.type === "savings_milestone") {
      currentProgress = Number(totalGoalSavings.toFixed(2));
      if (currentProgress >= challenge.targetAmount) {
        if (challenge.status !== "completed") {
          challenge.status = "completed";
          challenge.completedAt = now;
        }
      } else if (now > challenge.endDate) {
        challenge.status = "failed";
      } else {
        challenge.status = "active";
      }
    }

    const wasCompletedNow =
      challenge.status === "completed" &&
      challenge.isModified("status");

    challenge.currentProgress = currentProgress;
    await challenge.save();

    if (wasCompletedNow) {
      await createDeduplicatedNotification({
        user: userId,
        type: "challenge_completed",
        title: `Challenge Completed: ${challenge.title}`,
        message: `You earned the "${challenge.badgeName}" badge by hitting your ${challenge.type.replace(
          /_/g,
          " "
        )} target!`,
        dedupeKey: `challenge-complete-${challenge._id}`,
        metadata: {
          challengeId: challenge._id,
          badgeName: challenge.badgeName,
        },
      });
    }

    const plain = challenge.toObject();
    const pct = Math.min(
      100,
      Number(((currentProgress / challenge.targetAmount) * 100).toFixed(1))
    );

    updated.push({
      ...plain,
      progressPercentage: pct,
    });
  }

  const badges = updated
    .filter((c) => c.status === "completed")
    .map((c) => ({
      challengeId: c._id,
      badgeName: c.badgeName,
      badgeIcon: c.badgeIcon,
      challengeTitle: c.title,
      earnedAt: c.completedAt || c.updatedAt,
    }));

  return {
    challenges: updated,
    badges,
    summary: {
      total: updated.length,
      activeCount: updated.filter((c) => c.status === "active").length,
      completedCount: updated.filter((c) => c.status === "completed").length,
      failedCount: updated.filter((c) => c.status === "failed").length,
      badgeCount: badges.length,
    },
  };
}
