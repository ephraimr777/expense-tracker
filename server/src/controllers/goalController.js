import mongoose from "mongoose";
import { SavingsContribution, SavingsGoal } from "../models/SavingsGoal.js";
import { User } from "../models/User.js";
import { createDeduplicatedNotification } from "../services/notificationService.js";
import { ApiError } from "../utils/ApiError.js";
import { asyncHandler } from "../utils/asyncHandler.js";

function enrichGoal(goal, contributions = []) {
  const current = goal.currentAmount || 0;
  const target = goal.targetAmount || 1;
  const remaining = Number(Math.max(0, target - current).toFixed(2));
  const percentage = Math.min(100, Number(((current / target) * 100).toFixed(1)));
  return {
    ...goal,
    remaining,
    percentage,
    contributions,
  };
}

export const getGoals = asyncHandler(async (req, res) => {
  const [goals, contributions] = await Promise.all([
    SavingsGoal.find({ user: req.user.id }).sort({ status: 1, targetDate: 1 }).lean(),
    SavingsContribution.find({ user: req.user.id })
      .sort({ date: -1, createdAt: -1 })
      .limit(100)
      .lean(),
  ]);

  const contribByGoal = new Map();
  for (const c of contributions) {
    const key = String(c.goal);
    if (!contribByGoal.has(key)) contribByGoal.set(key, []);
    contribByGoal.get(key).push(c);
  }

  const enriched = goals.map((g) => enrichGoal(g, contribByGoal.get(String(g._id)) || []));

  res.status(200).json({
    success: true,
    data: enriched,
  });
});

export const createGoal = asyncHandler(async (req, res) => {
  const { title, targetAmount, currentAmount, targetDate, color, icon, notes } = req.body;
  const status = (currentAmount || 0) >= targetAmount ? "completed" : "active";

  const goal = await SavingsGoal.create({
    user: req.user.id,
    title,
    targetAmount,
    currentAmount: currentAmount || 0,
    targetDate,
    color,
    icon,
    notes,
    status,
  });

  const initialContributions = [];
  if (currentAmount > 0) {
    const initial = await SavingsContribution.create({
      user: req.user.id,
      goal: goal._id,
      amount: currentAmount,
      date: new Date(),
      note: "Initial goal allocation",
    });
    initialContributions.push(initial.toObject());
  }

  res.status(201).json({
    success: true,
    message: "Savings goal created successfully",
    data: enrichGoal(goal.toObject(), initialContributions),
  });
});

export const updateGoal = asyncHandler(async (req, res) => {
  const { id } = req.params;
  if (!mongoose.Types.ObjectId.isValid(id)) {
    throw new ApiError(400, "Invalid savings goal ID.");
  }

  const goal = await SavingsGoal.findOne({ _id: id, user: req.user.id });
  if (!goal) {
    throw new ApiError(404, "Savings goal not found.");
  }

  const fields = ["title", "targetAmount", "currentAmount", "targetDate", "color", "icon", "notes"];
  for (const f of fields) {
    if (req.body[f] !== undefined) goal[f] = req.body[f];
  }

  if (req.body.status !== undefined) {
    goal.status = req.body.status;
  } else {
    goal.status = goal.currentAmount >= goal.targetAmount ? "completed" : "active";
  }

  await goal.save();

  const contributions = await SavingsContribution.find({
    user: req.user.id,
    goal: goal._id,
  })
    .sort({ date: -1 })
    .lean();

  res.status(200).json({
    success: true,
    message: "Savings goal updated successfully",
    data: enrichGoal(goal.toObject(), contributions),
  });
});

export const addGoalContribution = asyncHandler(async (req, res) => {
  const { id } = req.params;
  if (!mongoose.Types.ObjectId.isValid(id)) {
    throw new ApiError(400, "Invalid savings goal ID.");
  }

  const goal = await SavingsGoal.findOne({ _id: id, user: req.user.id });
  if (!goal) {
    throw new ApiError(404, "Savings goal not found.");
  }

  const { amount, date, note } = req.body;
  const wasCompleted = goal.status === "completed";

  const contribution = await SavingsContribution.create({
    user: req.user.id,
    goal: goal._id,
    amount,
    date: date || new Date(),
    note: note || "",
  });

  goal.currentAmount = Number((goal.currentAmount + amount).toFixed(2));
  if (goal.currentAmount >= goal.targetAmount) {
    goal.status = "completed";
  }
  await goal.save();

  if (!wasCompleted && goal.status === "completed") {
    const userDoc = await User.findById(req.user.id)
      .select("notificationPreferences")
      .lean();
    if (userDoc?.notificationPreferences?.goalAlerts !== false) {
      await createDeduplicatedNotification({
        user: req.user.id,
        type: "goal_completed",
        title: `Goal Achieved: ${goal.title}`,
        message: `Congratulations! You reached your savings target of ${goal.targetAmount.toFixed(
          2
        )} for "${goal.title}".`,
        dedupeKey: `goal-complete-${goal._id}`,
        metadata: { goalId: goal._id },
      });
    }
  }

  const contributions = await SavingsContribution.find({
    user: req.user.id,
    goal: goal._id,
  })
    .sort({ date: -1 })
    .lean();

  res.status(201).json({
    success: true,
    message: "Contribution added successfully",
    contribution,
    data: enrichGoal(goal.toObject(), contributions),
  });
});

export const deleteGoal = asyncHandler(async (req, res) => {
  const { id } = req.params;
  if (!mongoose.Types.ObjectId.isValid(id)) {
    throw new ApiError(400, "Invalid savings goal ID.");
  }

  const deleted = await SavingsGoal.findOneAndDelete({ _id: id, user: req.user.id });
  if (!deleted) {
    throw new ApiError(404, "Savings goal not found.");
  }

  await SavingsContribution.deleteMany({ user: req.user.id, goal: id });

  res.status(200).json({
    success: true,
    message: "Savings goal deleted successfully",
  });
});
