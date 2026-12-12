import { env } from "../config/env.js";
import { connectDB } from "../config/db.js";
import { Budget } from "../models/Budget.js";
import { Category } from "../models/Category.js";
import { Challenge } from "../models/Challenge.js";
import { Notification } from "../models/Notification.js";
import { RecurringTransaction } from "../models/RecurringTransaction.js";
import { SavingsContribution, SavingsGoal } from "../models/SavingsGoal.js";
import { Transaction } from "../models/Transaction.js";
import { User } from "../models/User.js";
import { seedDefaultCategoriesForUser } from "../services/categorySeedService.js";
import { evaluateBudgetAlertsForDate } from "../services/budgetAlertService.js";

export async function seedDemoDatasetForUser(user) {
  const categories = await seedDefaultCategoriesForUser(user._id);
  const catMap = new Map(
    categories.map((c) => [`${c.type}:${c.name.toLowerCase()}`, c._id])
  );

  const getCat = (type, name) =>
    catMap.get(`${type}:${name.toLowerCase()}`) ||
    categories.find((c) => c.type === type)?._id;

  const existingTxCount = await Transaction.countDocuments({ user: user._id });
  if (existingTxCount > 0) {
    return { alreadySeeded: true };
  }

  const now = new Date();
  const curYear = now.getUTCFullYear();
  const curMonth = now.getUTCMonth(); // 0-indexed

  const makeDate = (monthsAgo, day) => {
    const d = new Date(Date.UTC(curYear, curMonth - monthsAgo, day, 10, 30, 0));
    if (d > now) {
      return new Date(now.getTime() - 24 * 60 * 60 * 1000);
    }
    return d;
  };

  const sampleTransactions = [
    // Current month
    { title: "Monthly Software Engineering Salary", amount: 85000, type: "income", cat: "Salary", monthsAgo: 0, day: 1, method: "Bank Transfer" },
    { title: "UI Consulting Freelance Milestone", amount: 18500, type: "income", cat: "Freelancing", monthsAgo: 0, day: 6, method: "UPI" },
    { title: "Apartment Rent", amount: 18000, type: "expense", cat: "Rent", monthsAgo: 0, day: 2, method: "Bank Transfer" },
    { title: "Monthly Groceries & Fresh Produce", amount: 5400, type: "expense", cat: "Food", monthsAgo: 0, day: 4, method: "UPI" },
    { title: "Electricity & Fiber Internet Bills", amount: 3250, type: "expense", cat: "Bills", monthsAgo: 0, day: 5, method: "UPI" },
    { title: "Metro Pass & Fuel Refill", amount: 2450, type: "expense", cat: "Transportation", monthsAgo: 0, day: 7, method: "Card" },
    { title: "Cloud Computing Certification Prep", amount: 2999, type: "expense", cat: "Education", monthsAgo: 0, day: 8, method: "Card" },
    { title: "Weekend Dinner & Coffee", amount: 1850, type: "expense", cat: "Food", monthsAgo: 0, day: 9, method: "UPI" },
    { title: "Pharmacy & Health Checkup", amount: 1450, type: "expense", cat: "Healthcare", monthsAgo: 0, day: 10, method: "Cash" },
    { title: "Running Shoes & Apparel", amount: 3600, type: "expense", cat: "Shopping", monthsAgo: 0, day: 11, method: "Card" },

    // 1 month ago
    { title: "Monthly Salary", amount: 85000, type: "income", cat: "Salary", monthsAgo: 1, day: 1, method: "Bank Transfer" },
    { title: "Dividend Payout", amount: 4200, type: "income", cat: "Investments", monthsAgo: 1, day: 14, method: "Bank Transfer" },
    { title: "Apartment Rent", amount: 18000, type: "expense", cat: "Rent", monthsAgo: 1, day: 2, method: "Bank Transfer" },
    { title: "Supermarket & Dining", amount: 7200, type: "expense", cat: "Food", monthsAgo: 1, day: 8, method: "UPI" },
    { title: "Utility Bills", amount: 3400, type: "expense", cat: "Bills", monthsAgo: 1, day: 11, method: "UPI" },
    { title: "Weekend Getaway Train & Stay", amount: 6800, type: "expense", cat: "Travel", monthsAgo: 1, day: 18, method: "Card" },
    { title: "Streaming & Concert Tickets", amount: 2200, type: "expense", cat: "Entertainment", monthsAgo: 1, day: 21, method: "Card" },
    { title: "Commute & Cab Rides", amount: 2900, type: "expense", cat: "Transportation", monthsAgo: 1, day: 25, method: "UPI" },

    // 2 months ago
    { title: "Monthly Salary", amount: 82000, type: "income", cat: "Salary", monthsAgo: 2, day: 1, method: "Bank Transfer" },
    { title: "Web App Side Project", amount: 12000, type: "income", cat: "Freelancing", monthsAgo: 2, day: 16, method: "Bank Transfer" },
    { title: "Apartment Rent", amount: 18000, type: "expense", cat: "Rent", monthsAgo: 2, day: 2, method: "Bank Transfer" },
    { title: "Groceries & Meal Prep", amount: 6400, type: "expense", cat: "Food", monthsAgo: 2, day: 9, method: "UPI" },
    { title: "Electronics Accessories", amount: 4800, type: "expense", cat: "Shopping", monthsAgo: 2, day: 15, method: "Card" },
    { title: "Electricity & Water", amount: 3100, type: "expense", cat: "Bills", monthsAgo: 2, day: 19, method: "UPI" },

    // 3 months ago
    { title: "Monthly Salary", amount: 82000, type: "income", cat: "Salary", monthsAgo: 3, day: 1, method: "Bank Transfer" },
    { title: "Apartment Rent", amount: 18000, type: "expense", cat: "Rent", monthsAgo: 3, day: 2, method: "Bank Transfer" },
    { title: "Food & Restaurants", amount: 6100, type: "expense", cat: "Food", monthsAgo: 3, day: 12, method: "UPI" },
    { title: "Technical Books & Course", amount: 3500, type: "expense", cat: "Education", monthsAgo: 3, day: 17, method: "Card" },
    { title: "Dental Checkup", amount: 2600, type: "expense", cat: "Healthcare", monthsAgo: 3, day: 22, method: "Card" },

    // 4 months ago
    { title: "Monthly Salary", amount: 80000, type: "income", cat: "Salary", monthsAgo: 4, day: 1, method: "Bank Transfer" },
    { title: "Apartment Rent", amount: 18000, type: "expense", cat: "Rent", monthsAgo: 4, day: 2, method: "Bank Transfer" },
    { title: "Groceries & Dining", amount: 5900, type: "expense", cat: "Food", monthsAgo: 4, day: 10, method: "UPI" },
    { title: "Bills & Mobile Recharge", amount: 2950, type: "expense", cat: "Bills", monthsAgo: 4, day: 14, method: "UPI" },

    // 5 months ago
    { title: "Monthly Salary", amount: 80000, type: "income", cat: "Salary", monthsAgo: 5, day: 1, method: "Bank Transfer" },
    { title: "Apartment Rent", amount: 18000, type: "expense", cat: "Rent", monthsAgo: 5, day: 2, method: "Bank Transfer" },
    { title: "Groceries & Coffee", amount: 5600, type: "expense", cat: "Food", monthsAgo: 5, day: 11, method: "UPI" },
    { title: "Movie & Gaming", amount: 1900, type: "expense", cat: "Entertainment", monthsAgo: 5, day: 20, method: "Wallet" },
  ];

  await Transaction.insertMany(
    sampleTransactions.map((t) => ({
      user: user._id,
      title: t.title,
      amount: t.amount,
      type: t.type,
      category: getCat(t.type, t.cat),
      paymentMethod: t.method,
      date: makeDate(t.monthsAgo, t.day),
      description: `${t.title} (${t.method})`,
    }))
  );

  // Budgets for current month
  const m = now.getUTCMonth() + 1;
  const y = now.getUTCFullYear();
  await Budget.insertMany([
    {
      user: user._id,
      month: m,
      year: y,
      scope: "overall",
      category: null,
      amount: 45000,
      alertThreshold: 80,
      notes: "Monthly total household & lifestyle ceiling",
    },
    {
      user: user._id,
      month: m,
      year: y,
      scope: "category",
      category: getCat("expense", "Food"),
      amount: 9000,
      alertThreshold: 80,
    },
    {
      user: user._id,
      month: m,
      year: y,
      scope: "category",
      category: getCat("expense", "Shopping"),
      amount: 6000,
      alertThreshold: 80,
    },
  ]);

  // Savings Goals + Contributions
  const goal1 = await SavingsGoal.create({
    user: user._id,
    title: "Emergency Fund (6 Months)",
    targetAmount: 300000,
    currentAmount: 185000,
    targetDate: new Date(Date.UTC(y + 1, 5, 30)),
    color: "#10B981",
    icon: "ShieldCheck",
    notes: "Liquid safety reserve in high-yield savings",
  });

  const goal2 = await SavingsGoal.create({
    user: user._id,
    title: "MacBook Pro Upgrade",
    targetAmount: 160000,
    currentAmount: 96000,
    targetDate: new Date(Date.UTC(y, 11, 20)),
    color: "#4F46E5",
    icon: "Laptop",
    notes: "Workstation fund for software development",
  });

  await SavingsContribution.insertMany([
    { user: user._id, goal: goal1._id, amount: 25000, date: makeDate(1, 5), note: "Monthly emergency transfer" },
    { user: user._id, goal: goal1._id, amount: 20000, date: makeDate(0, 3), note: "Current month allocation" },
    { user: user._id, goal: goal2._id, amount: 16000, date: makeDate(0, 6), note: "Freelance bonus allocation" },
  ]);

  // Recurring Transactions
  const nextMonthFirst = new Date(Date.UTC(y, m, 1, 9, 0, 0));
  await RecurringTransaction.insertMany([
    {
      user: user._id,
      title: "Monthly Software Engineering Salary",
      amount: 85000,
      type: "income",
      category: getCat("income", "Salary"),
      paymentMethod: "Bank Transfer",
      frequency: "monthly",
      startDate: makeDate(5, 1),
      nextExecutionDate: nextMonthFirst,
      isActive: true,
      description: "Automated salary credit",
    },
    {
      user: user._id,
      title: "Apartment Rent",
      amount: 18000,
      type: "expense",
      category: getCat("expense", "Rent"),
      paymentMethod: "Bank Transfer",
      frequency: "monthly",
      startDate: makeDate(5, 2),
      nextExecutionDate: new Date(Date.UTC(y, m, 2, 9, 0, 0)),
      isActive: true,
      description: "Monthly apartment lease",
    },
    {
      user: user._id,
      title: "Cloud Hosting & Fiber Internet",
      amount: 1499,
      type: "expense",
      category: getCat("expense", "Bills"),
      paymentMethod: "Card",
      frequency: "monthly",
      startDate: makeDate(2, 15),
      nextExecutionDate: new Date(Date.UTC(y, m, 15, 9, 0, 0)),
      isActive: true,
      isSubscription: true,
      provider: "Cloud & Fiber",
      description: "Internet & developer tools subscription",
    },
  ]);

  const monthStart = new Date(Date.UTC(y, m - 1, 1, 0, 0, 0));
  const monthEnd = new Date(Date.UTC(y, m, 0, 23, 59, 59));
  await Challenge.create({
    user: user._id,
    title: "Monthly Discipline Spending Cap",
    description: "Keep overall monthly expenses below 45,000 through month end.",
    type: "monthly_spending_limit",
    targetAmount: 45000,
    startDate: monthStart,
    endDate: monthEnd,
    badgeName: "Budget Guardian",
    badgeIcon: "ShieldCheck",
  });

  await evaluateBudgetAlertsForDate(user._id, now);
  await Notification.create({
    user: user._id,
    type: "account_activity",
    title: "Welcome to Smart Expense Tracker",
    message: "Sample financial records have been loaded so you can explore charts, budgets, goals, and reports immediately.",
  });

  return { alreadySeeded: false };
}

// Standalone CLI execution (`npm run seed`)
if (process.argv[1] && process.argv[1].endsWith("demoSeed.js")) {
  (async () => {
    try {
      await connectDB(env.mongodbUri);
      const demoEmail = "demo@expensetracker.app";
      let user = await User.findOne({ email: demoEmail });
      if (!user) {
        if (!env.demoSeedPassword) {
          throw new Error(
            "DEMO_SEED_PASSWORD is required to create the demo seed user."
          );
        }
        user = await User.create({
          name: "Aarav Sharma",
          email: demoEmail,
          password: env.demoSeedPassword,
          currency: "INR",
        });
      }
      const result = await seedDemoDatasetForUser(user);
      console.log("Demo seed completed:", { email: demoEmail, ...result });
      process.exit(0);
    } catch (err) {
      console.error("Demo seed failed:", err);
      process.exit(1);
    }
  })();
}
