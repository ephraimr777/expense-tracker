import mongoose from "mongoose";
import { MongoMemoryServer } from "mongodb-memory-server";
import request from "supertest";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { createApp } from "../src/app.js";
import { User } from "../src/models/User.js";

let mongoServer;
let app;

let userAToken = "";
let userACookies = [];
let userBToken = "";
let expenseCatFood = null;
let incomeCatSalary = null;
let createdExpenseId = "";
let createdGoalId = "";

beforeAll(async () => {
  process.env.NODE_ENV = "test";
  mongoServer = await MongoMemoryServer.create();
  await mongoose.connect(mongoServer.getUri());
  app = createApp();
});

afterAll(async () => {
  await mongoose.disconnect();
  if (mongoServer) {
    await mongoServer.stop();
  }
});

describe("Smart Expense Tracker MERN API", () => {
  it("allows approved Vite development origins with credentialed CORS and CSRF checks", async () => {
    for (const origin of [
      "http://localhost:5173",
      "http://127.0.0.1:5173",
      "http://localhost:5174",
      "http://127.0.0.1:5174",
    ]) {
      const healthRes = await request(app)
        .get("/api/health")
        .set("Origin", origin);

      expect(healthRes.status).toBe(200);
      expect(healthRes.headers["access-control-allow-origin"]).toBe(origin);
      expect(healthRes.headers["access-control-allow-credentials"]).toBe("true");

      const refreshRes = await request(app)
        .post("/api/auth/refresh")
        .set("Origin", origin)
        .set("X-Requested-With", "XMLHttpRequest");

      expect(refreshRes.status).toBe(401);
    }
  });

  it("1. Health check endpoint responds ok", async () => {
    const res = await request(app).get("/api/health");
    expect(res.status).toBe(200);
    expect(res.body.status).toBe("ok");
    expect(res.body.database).toBe("connected");
  });

  it("2. Registers User A, seeds default categories, and hashes password securely", async () => {
    const res = await request(app).post("/api/auth/register").send({
      name: "Aarav Sharma",
      email: "aarav@example.com",
      password: "Password@123",
      currency: "INR",
    });

    expect(res.status).toBe(201);
    expect(res.body.accessToken).toBeTruthy();
    expect(res.body.user.email).toBe("aarav@example.com");
    expect(res.body.user.password).toBeUndefined();

    userAToken = res.body.accessToken;
    userACookies = res.headers["set-cookie"] || [];

    const dbUser = await User.findOne({ email: "aarav@example.com" }).select("+password");
    expect(dbUser.password).not.toBe("Password@123");
    expect(dbUser.password.startsWith("$2")).toBe(true);

    const catRes = await request(app)
      .get("/api/categories")
      .set("Authorization", `Bearer ${userAToken}`);
    expect(catRes.status).toBe(200);
    expect(catRes.body.data.length).toBeGreaterThanOrEqual(16);

    expenseCatFood = catRes.body.data.find(
      (c) => c.type === "expense" && c.name === "Food"
    );
    incomeCatSalary = catRes.body.data.find(
      (c) => c.type === "income" && c.name === "Salary"
    );
    expect(expenseCatFood).toBeTruthy();
    expect(incomeCatSalary).toBeTruthy();
  });

  it("3. Rejects invalid login credentials with 401", async () => {
    const res = await request(app).post("/api/auth/login").send({
      email: "aarav@example.com",
      password: "WrongPassword!",
    });
    expect(res.status).toBe(401);
  });

  it("4. Logs in existing user and issues fresh tokens", async () => {
    const res = await request(app).post("/api/auth/login").send({
      email: "aarav@example.com",
      password: "Password@123",
    });
    expect(res.status).toBe(200);
    expect(res.body.accessToken).toBeTruthy();
    userAToken = res.body.accessToken;
    userACookies = res.headers["set-cookie"] || [];
  });

  it("5. Blocks unauthenticated requests with 401", async () => {
    const res = await request(app).get("/api/transactions");
    expect(res.status).toBe(401);
  });

  it("6. Rejects invalid transaction payloads with 400 validation errors", async () => {
    const res = await request(app)
      .post("/api/transactions")
      .set("Authorization", `Bearer ${userAToken}`)
      .send({
        title: "Bad Expense",
        amount: -100,
        type: "expense",
        category: expenseCatFood._id,
        date: "2026-03-10",
      });

    expect(res.status).toBe(400);
    expect(res.body.success).toBe(false);
  });

  it("7. Sets overall budget and triggers alert when expenses reach threshold/limit", async () => {
    const now = new Date();
    const month = now.getUTCMonth() + 1;
    const year = now.getUTCFullYear();

    const budgetRes = await request(app)
      .post("/api/budgets")
      .set("Authorization", `Bearer ${userAToken}`)
      .send({
        month,
        year,
        scope: "overall",
        amount: 5000,
        alertThreshold: 80,
      });

    expect(budgetRes.status).toBe(200);
    expect(budgetRes.body.data.amount).toBe(5000);
  });

  it("8. Adds income and expense transactions and verifies balance & monthly spending", async () => {
    const todayIso = new Date().toISOString().slice(0, 10);

    const incRes = await request(app)
      .post("/api/transactions")
      .set("Authorization", `Bearer ${userAToken}`)
      .send({
        title: "Monthly Salary",
        amount: 50000,
        type: "income",
        category: incomeCatSalary._id,
        date: todayIso,
        paymentMethod: "Bank Transfer",
      });
    expect(incRes.status).toBe(201);

    const exp1Res = await request(app)
      .post("/api/transactions")
      .set("Authorization", `Bearer ${userAToken}`)
      .send({
        title: "Grocery Supermarket",
        amount: 4500,
        type: "expense",
        category: expenseCatFood._id,
        date: todayIso,
        paymentMethod: "UPI",
      });
    expect(exp1Res.status).toBe(201);
    createdExpenseId = exp1Res.body.data._id;

    const exp2Res = await request(app)
      .post("/api/transactions")
      .set("Authorization", `Bearer ${userAToken}`)
      .send({
        title: "Team Lunch",
        amount: 1000,
        type: "expense",
        category: expenseCatFood._id,
        date: todayIso,
        paymentMethod: "Card",
      });
    expect(exp2Res.status).toBe(201);

    const dashRes = await request(app)
      .get("/api/dashboard")
      .set("Authorization", `Bearer ${userAToken}`);

    expect(dashRes.status).toBe(200);
    expect(dashRes.body.data.summary.totalIncome).toBe(50000);
    expect(dashRes.body.data.summary.totalExpenses).toBe(5500);
    expect(dashRes.body.data.summary.availableBalance).toBe(44500);
    expect(dashRes.body.data.summary.budgetUtilization).toBe(110);
    expect(dashRes.body.data.insights.length).toBeGreaterThan(0);

    // Budget exceeded notification should have been created
    const notifRes = await request(app)
      .get("/api/notifications")
      .set("Authorization", `Bearer ${userAToken}`);
    expect(notifRes.status).toBe(200);
    expect(
      notifRes.body.data.some((n) => n.type === "budget_exceeded")
    ).toBe(true);
  });

  it("9. Updates a transaction and reflects revised budget metrics", async () => {
    const res = await request(app)
      .put(`/api/transactions/${createdExpenseId}`)
      .set("Authorization", `Bearer ${userAToken}`)
      .send({ amount: 3000, title: "Grocery Supermarket Revised" });

    expect(res.status).toBe(200);
    expect(res.body.data.amount).toBe(3000);
    expect(res.body.data.title).toBe("Grocery Supermarket Revised");

    const budgetRes = await request(app)
      .get("/api/budgets")
      .set("Authorization", `Bearer ${userAToken}`);

    expect(budgetRes.status).toBe(200);
    const overall = budgetRes.body.data.find((b) => b.scope === "overall");
    expect(overall.spent).toBe(4000);
    expect(overall.remaining).toBe(1000);
    expect(overall.utilization).toBe(80);
  });

  it("10. Supports search, filtering, sorting, and pagination on transactions", async () => {
    const searchRes = await request(app)
      .get("/api/transactions?search=Grocery&type=expense")
      .set("Authorization", `Bearer ${userAToken}`);

    expect(searchRes.status).toBe(200);
    expect(searchRes.body.data.length).toBe(1);
    expect(searchRes.body.data[0].title).toContain("Grocery");

    const pageRes = await request(app)
      .get("/api/transactions?page=1&limit=2")
      .set("Authorization", `Bearer ${userAToken}`);

    expect(pageRes.status).toBe(200);
    expect(pageRes.body.data.length).toBe(2);
    expect(pageRes.body.pagination.total).toBe(3);
    expect(pageRes.body.pagination.totalPages).toBe(2);
  });

  it("11. Creates savings goal, adds contributions, and completes goal", async () => {
    const createRes = await request(app)
      .post("/api/savings-goals")
      .set("Authorization", `Bearer ${userAToken}`)
      .send({
        title: "Laptop Upgrade",
        targetAmount: 10000,
        currentAmount: 4000,
        targetDate: "2027-12-31",
      });

    expect(createRes.status).toBe(201);
    createdGoalId = createRes.body.data._id;
    expect(createRes.body.data.percentage).toBe(40);

    const contribRes = await request(app)
      .post(`/api/savings-goals/${createdGoalId}/contribute`)
      .set("Authorization", `Bearer ${userAToken}`)
      .send({ amount: 6000, note: "Final milestone deposit" });

    expect(contribRes.status).toBe(201);
    expect(contribRes.body.data.currentAmount).toBe(10000);
    expect(contribRes.body.data.percentage).toBe(100);
    expect(contribRes.body.data.status).toBe("completed");
  });

  it("12. Creates recurring transaction and processes due execution", async () => {
    const pastDate = new Date(Date.now() - 24 * 60 * 60 * 1000)
      .toISOString()
      .slice(0, 10);

    const recRes = await request(app)
      .post("/api/recurring-transactions")
      .set("Authorization", `Bearer ${userAToken}`)
      .send({
        title: "Cloud Subscription",
        amount: 499,
        type: "expense",
        category: expenseCatFood._id,
        frequency: "monthly",
        startDate: pastDate,
      });

    expect(recRes.status).toBe(201);

    const runRes = await request(app)
      .post("/api/recurring-transactions/process-due")
      .set("Authorization", `Bearer ${userAToken}`);

    expect(runRes.status).toBe(200);
    expect(runRes.body.processedCount).toBe(1);
  });

  it("13. Generates reports and CSV exports", async () => {
    const repRes = await request(app)
      .get("/api/reports?reportType=monthly")
      .set("Authorization", `Bearer ${userAToken}`);

    expect(repRes.status).toBe(200);
    expect(repRes.body.data.summary.totalIncome).toBe(50000);
    expect(repRes.body.data.transactions.length).toBeGreaterThanOrEqual(3);

    const csvRes = await request(app)
      .get("/api/reports/export/csv?reportType=monthly")
      .set("Authorization", `Bearer ${userAToken}`);

    expect(csvRes.status).toBe(200);
    expect(csvRes.headers["content-type"]).toContain("text/csv");
    expect(csvRes.text).toContain("Date,Title,Type,Category");
  });

  it("14. Prevents cross-user access to another user's private records", async () => {
    const regB = await request(app).post("/api/auth/register").send({
      name: "Priya Nair",
      email: "priya@example.com",
      password: "Password@123",
    });
    expect(regB.status).toBe(201);
    userBToken = regB.body.accessToken;

    const readAttempt = await request(app)
      .get(`/api/transactions/${createdExpenseId}`)
      .set("Authorization", `Bearer ${userBToken}`);
    expect(readAttempt.status).toBe(404);

    const deleteAttempt = await request(app)
      .delete(`/api/transactions/${createdExpenseId}`)
      .set("Authorization", `Bearer ${userBToken}`);
    expect(deleteAttempt.status).toBe(404);

    const goalAttempt = await request(app)
      .post(`/api/savings-goals/${createdGoalId}/contribute`)
      .set("Authorization", `Bearer ${userBToken}`)
      .send({ amount: 500 });
    expect(goalAttempt.status).toBe(404);
  });

  it("15. Deletes transaction successfully for owning user", async () => {
    const delRes = await request(app)
      .delete(`/api/transactions/${createdExpenseId}`)
      .set("Authorization", `Bearer ${userAToken}`);
    expect(delRes.status).toBe(200);
  });

  it("16. Refreshes token and revokes session on logout", async () => {
    const refreshRes = await request(app)
      .post("/api/auth/refresh")
      .set("Cookie", userACookies);
    expect(refreshRes.status).toBe(200);
    expect(refreshRes.body.accessToken).toBeTruthy();

    const updatedCookies = refreshRes.headers["set-cookie"] || userACookies;

    const logoutRes = await request(app)
      .post("/api/auth/logout")
      .set("Cookie", updatedCookies);
    expect(logoutRes.status).toBe(200);

    const postLogoutRefresh = await request(app)
      .post("/api/auth/refresh")
      .set("Cookie", updatedCookies);
    expect(postLogoutRefresh.status).toBe(401);
  });

  it("17. Rejects mismatched category type on transaction creation", async () => {
    const res = await request(app)
      .post("/api/transactions")
      .set("Authorization", `Bearer ${userAToken}`)
      .send({
        title: "Mismatched Category Test",
        amount: 250,
        type: "expense",
        category: incomeCatSalary._id,
        date: new Date().toISOString().slice(0, 10),
      });

    expect(res.status).toBe(400);
    expect(res.body.message).toContain("income");
  });

let demoToken = "";

  it("18. Registers with loadDemo=true and populates sample transactions, budgets, and goals", async () => {
    const regDemo = await request(app).post("/api/auth/register").send({
      name: "Demo Evaluator",
      email: "demo-eval@example.com",
      password: "Password@123",
      currency: "INR",
      loadDemo: true,
    });

    expect(regDemo.status).toBe(201);
    demoToken = regDemo.body.accessToken;

    const dashRes = await request(app)
      .get("/api/dashboard")
      .set("Authorization", `Bearer ${demoToken}`);

    expect(dashRes.status).toBe(200);
    expect(dashRes.body.data.summary.totalTransactions).toBeGreaterThan(20);
    expect(dashRes.body.data.summary.monthlyBudget).toBeGreaterThan(0);
    expect(dashRes.body.data.charts.savingsGrowth.length).toBeGreaterThanOrEqual(2);
    expect(dashRes.body.data.healthScore.hasEnoughData).toBe(true);
    expect(dashRes.body.data.forecast.sufficientData).toBe(true);
  });

  it("19. Rejects mismatched category type on recurring transaction creation", async () => {
    const res = await request(app)
      .post("/api/recurring-transactions")
      .set("Authorization", `Bearer ${userAToken}`)
      .send({
        title: "Invalid Recurring Category",
        amount: 1200,
        type: "expense",
        category: incomeCatSalary._id,
        frequency: "monthly",
        startDate: new Date().toISOString().slice(0, 10),
      });

    expect(res.status).toBe(400);
    expect(res.body.message).toContain("income");
  });

  it("20. AI Financial Assistant answers from authenticated user's real records and persists history", async () => {
    const chatRes = await request(app)
      .post("/api/assistant/chat")
      .set("Authorization", `Bearer ${userAToken}`)
      .send({ message: "Summarize my finances for this month" });

    expect(chatRes.status).toBe(201);
    expect(chatRes.body.data.assistantMessage.content).toContain("50,000");
    expect(chatRes.body.data.engine).toBeTruthy();

    const histRes = await request(app)
      .get("/api/assistant/history")
      .set("Authorization", `Bearer ${userAToken}`);

    expect(histRes.status).toBe(200);
    expect(histRes.body.data.messages.length).toBe(2);

    const clearRes = await request(app)
      .delete("/api/assistant/history")
      .set("Authorization", `Bearer ${userAToken}`);
    expect(clearRes.status).toBe(200);
  });

  it("21. Expense Forecasting avoids fabricated predictions on sparse data and forecasts multi-month history", async () => {
    const sparseRes = await request(app)
      .get("/api/analytics/forecast")
      .set("Authorization", `Bearer ${userBToken}`);

    expect(sparseRes.status).toBe(200);
    expect(sparseRes.body.data.sufficientData).toBe(false);
    expect(sparseRes.body.data.predictedNextMonth).toBeNull();

    const demoForecastRes = await request(app)
      .get("/api/analytics/forecast")
      .set("Authorization", `Bearer ${demoToken}`);

    expect(demoForecastRes.status).toBe(200);
    expect(demoForecastRes.body.data.sufficientData).toBe(true);
    expect(demoForecastRes.body.data.predictedNextMonth).toBeGreaterThan(0);
    expect(demoForecastRes.body.data.predictedVsActual.length).toBeGreaterThanOrEqual(3);
    expect(demoForecastRes.body.data.limitations.length).toBeGreaterThan(0);
  });

  it("22. Financial Health Score handles 0-transaction users honestly and computes 4 pillars when data exists", async () => {
    const emptyScoreRes = await request(app)
      .get("/api/analytics/health-score")
      .set("Authorization", `Bearer ${userBToken}`);

    expect(emptyScoreRes.status).toBe(200);
    expect(emptyScoreRes.body.data.hasEnoughData).toBe(false);
    expect(emptyScoreRes.body.data.score).toBeNull();

    const demoScoreRes = await request(app)
      .get("/api/analytics/health-score")
      .set("Authorization", `Bearer ${demoToken}`);

    expect(demoScoreRes.status).toBe(200);
    expect(demoScoreRes.body.data.hasEnoughData).toBe(true);
    expect(demoScoreRes.body.data.score).toBeGreaterThanOrEqual(0);
    expect(demoScoreRes.body.data.score).toBeLessThanOrEqual(100);
    expect(demoScoreRes.body.data.pillars.length).toBe(4);
  });

  it("23. Subscription Manager tracks monthly/annual costs, toggles status, and triggers renewal alerts", async () => {
    const tomorrow = new Date(Date.now() + 24 * 60 * 60 * 1000)
      .toISOString()
      .slice(0, 10);

    const createSub = await request(app)
      .post("/api/subscriptions")
      .set("Authorization", `Bearer ${userAToken}`)
      .send({
        title: "GitHub Copilot Pro",
        provider: "GitHub",
        amount: 800,
        category: expenseCatFood._id,
        frequency: "monthly",
        nextExecutionDate: tomorrow,
      });

    expect(createSub.status).toBe(201);
    const subId = createSub.body.data._id;

    const listRes = await request(app)
      .get("/api/subscriptions")
      .set("Authorization", `Bearer ${userAToken}`);

    expect(listRes.status).toBe(200);
    expect(listRes.body.data.summary.activeCount).toBe(1);
    expect(listRes.body.data.summary.monthlyTotal).toBe(800);
    expect(listRes.body.data.summary.annualTotal).toBe(9600);
    expect(listRes.body.data.upcomingRenewals.length).toBe(1);

    const notifRes = await request(app)
      .get("/api/notifications")
      .set("Authorization", `Bearer ${userAToken}`);
    expect(
      notifRes.body.data.some((n) => n.type === "subscription_renewal")
    ).toBe(true);

    // Tenant isolation check
    const crossToggle = await request(app)
      .patch(`/api/subscriptions/${subId}/toggle`)
      .set("Authorization", `Bearer ${userBToken}`);
    expect(crossToggle.status).toBe(404);

    const toggleRes = await request(app)
      .patch(`/api/subscriptions/${subId}/toggle`)
      .set("Authorization", `Bearer ${userAToken}`);
    expect(toggleRes.status).toBe(200);
    expect(toggleRes.body.data.isActive).toBe(false);
  });

  it("24. Financial Challenges evaluate real progress and award completion badges", async () => {
    const presetsRes = await request(app)
      .get("/api/challenges/presets")
      .set("Authorization", `Bearer ${userAToken}`);
    expect(presetsRes.status).toBe(200);
    expect(presetsRes.body.data.length).toBeGreaterThanOrEqual(3);

    const start = new Date(Date.now() - 2 * 24 * 60 * 60 * 1000).toISOString();
    const end = new Date(Date.now() + 5 * 24 * 60 * 60 * 1000).toISOString();

    const createChallenge = await request(app)
      .post("/api/challenges")
      .set("Authorization", `Bearer ${userAToken}`)
      .send({
        title: "7-Day Net Saver",
        type: "weekly_savings",
        targetAmount: 5000,
        startDate: start,
        endDate: end,
        badgeName: "Cashflow Champion",
      });

    expect(createChallenge.status).toBe(201);
    // User A already has net income 50000 - expenses > 5000 in this window -> auto-completes
    expect(createChallenge.body.data.status).toBe("completed");

    const listChallenges = await request(app)
      .get("/api/challenges")
      .set("Authorization", `Bearer ${userAToken}`);
    expect(listChallenges.status).toBe(200);
    expect(listChallenges.body.data.badges.length).toBeGreaterThanOrEqual(1);
    expect(listChallenges.body.data.badges[0].badgeName).toBe("Cashflow Champion");
  });

  it("25. Smart Receipt Scanner extracts fields and blocks duplicate receipt submissions", async () => {
    const receiptBuffer = Buffer.from(
      "RECEIPT_TEXT:Green Valley Supermarket\nDate: 2026-04-10\nUPI Payment\nGrand Total: Rs. 1,245.50"
    );

    const scanRes = await request(app)
      .post("/api/transactions/scan-receipt")
      .set("Authorization", `Bearer ${userAToken}`)
      .attach("receipt", receiptBuffer, {
        filename: "grocery-receipt.png",
        contentType: "image/png",
      });

    expect(scanRes.status).toBe(200);
    expect(scanRes.body.data.receiptHash).toBeTruthy();
    expect(scanRes.body.data.extracted.title).toContain("Green Valley");
    expect(scanRes.body.data.extracted.amount).toBe(1245.5);
    expect(scanRes.body.data.extracted.paymentMethod).toBe("UPI");
    expect(scanRes.body.data.duplicateCheck.isDuplicate).toBe(false);

    const saveFirst = await request(app)
      .post("/api/transactions")
      .set("Authorization", `Bearer ${userAToken}`)
      .send({
        title: scanRes.body.data.extracted.title,
        amount: scanRes.body.data.extracted.amount,
        type: "expense",
        category: scanRes.body.data.extracted.category,
        date: scanRes.body.data.extracted.date,
        paymentMethod: scanRes.body.data.extracted.paymentMethod,
        receiptHash: scanRes.body.data.receiptHash,
      });
    expect(saveFirst.status).toBe(201);

    const saveDup = await request(app)
      .post("/api/transactions")
      .set("Authorization", `Bearer ${userAToken}`)
      .send({
        title: scanRes.body.data.extracted.title,
        amount: scanRes.body.data.extracted.amount,
        type: "expense",
        category: scanRes.body.data.extracted.category,
        date: scanRes.body.data.extracted.date,
        paymentMethod: scanRes.body.data.extracted.paymentMethod,
        receiptHash: scanRes.body.data.receiptHash,
      });
    expect(saveDup.status).toBe(409);
    expect(saveDup.body.potentialDuplicate).toBe(true);
  });

  it("26. Rejects disallowed CORS origins with 403 and strips NoSQL $ operators safely", async () => {
    const corsRes = await request(app)
      .get("/api/health")
      .set("Origin", "https://malicious-site.example");
    expect(corsRes.status).toBe(403);
    expect(corsRes.body.success).toBe(false);

    // Attempt NoSQL injection inside query & body
    const injQueryObj = await request(app)
      .get("/api/transactions?search[$gt]=")
      .set("Authorization", `Bearer ${userAToken}`);
    expect(injQueryObj.status).toBe(400);

    const injTopLevel = await request(app)
      .get("/api/transactions?$where=1")
      .set("Authorization", `Bearer ${userAToken}`);
    expect(injTopLevel.status).toBe(200);

    const injLogin = await request(app)
      .post("/api/auth/login")
      .send({
        email: { $ne: null },
        password: { $gt: "" },
      });
    expect(injLogin.status).toBe(400);
  });

  it("27. Validates month and year query parameters across dashboard, budgets, analytics, and reports", async () => {
    const endpoints = [
      "/api/dashboard?month=13&year=2026",
      "/api/budgets?month=0&year=2026",
      "/api/analytics/forecast?month=abc",
      "/api/reports?year=1990",
    ];
    for (const url of endpoints) {
      const res = await request(app)
        .get(url)
        .set("Authorization", `Bearer ${userAToken}`);
      expect(res.status).toBe(400);
      expect(res.body.success).toBe(false);
    }
  });

  it("28. Blocks deletion of categories linked to budgets or challenges with 409", async () => {
    const catRes = await request(app)
      .post("/api/categories")
      .set("Authorization", `Bearer ${userAToken}`)
      .send({ name: "AuditTestCat", type: "expense", color: "#6366F1", icon: "Tag" });
    expect(catRes.status).toBe(201);
    const customCatId = catRes.body.data._id;

    const now = new Date();
    const budgetRes = await request(app)
      .post("/api/budgets")
      .set("Authorization", `Bearer ${userAToken}`)
      .send({
        month: now.getUTCMonth() + 1,
        year: now.getUTCFullYear(),
        scope: "category",
        category: customCatId,
        amount: 2000,
      });
    expect(budgetRes.status).toBe(200);

    const blockedByBudget = await request(app)
      .delete(`/api/categories/${customCatId}`)
      .set("Authorization", `Bearer ${userAToken}`);
    expect(blockedByBudget.status).toBe(409);

    await request(app)
      .delete(`/api/budgets/${budgetRes.body.data._id}`)
      .set("Authorization", `Bearer ${userAToken}`);

    const chRes = await request(app)
      .post("/api/challenges")
      .set("Authorization", `Bearer ${userAToken}`)
      .send({
        title: "Category Cap Challenge",
        type: "monthly_spending_limit",
        targetAmount: 3000,
        category: customCatId,
        startDate: new Date(Date.now() - 86400000).toISOString(),
        endDate: new Date(Date.now() + 86400000 * 5).toISOString(),
      });
    expect(chRes.status).toBe(201);

    const blockedByChallenge = await request(app)
      .delete(`/api/categories/${customCatId}`)
      .set("Authorization", `Bearer ${userAToken}`);
    expect(blockedByChallenge.status).toBe(409);

    await request(app)
      .delete(`/api/challenges/${chRes.body.data._id}`)
      .set("Authorization", `Bearer ${userAToken}`);

    const delOk = await request(app)
      .delete(`/api/categories/${customCatId}`)
      .set("Authorization", `Bearer ${userAToken}`);
    expect(delOk.status).toBe(200);
  });

  it("29. Returns enriched metrics on PUT /budgets/:id and initial contributions on POST /savings-goals", async () => {
    const budgetsRes = await request(app)
      .get("/api/budgets")
      .set("Authorization", `Bearer ${userAToken}`);
    const overall = budgetsRes.body.data.find((b) => b.scope === "overall");
    expect(overall).toBeTruthy();

    const updateRes = await request(app)
      .put(`/api/budgets/${overall._id}`)
      .set("Authorization", `Bearer ${userAToken}`)
      .send({ amount: 12000, alertThreshold: 80 });
    expect(updateRes.status).toBe(200);
    expect(updateRes.body.data.utilization).toBeTypeOf("number");
    expect(updateRes.body.data.spent).toBeTypeOf("number");
    expect(updateRes.body.data.remaining).toBeTypeOf("number");
    expect(updateRes.body.data.status).toBeTruthy();

    const goalRes = await request(app)
      .post("/api/savings-goals")
      .set("Authorization", `Bearer ${userAToken}`)
      .send({
        title: "Emergency Buffer",
        targetAmount: 20000,
        currentAmount: 2500,
        targetDate: "2027-06-30",
      });
    expect(goalRes.status).toBe(201);
    expect(goalRes.body.data.contributions.length).toBe(1);
    expect(goalRes.body.data.contributions[0].amount).toBe(2500);
  });

  it("30. Deduplicates subscription renewal notifications and respects recurringAlerts preference", async () => {
    const tomorrow = new Date(Date.now() + 24 * 60 * 60 * 1000)
      .toISOString()
      .slice(0, 10);

    await request(app)
      .post("/api/subscriptions")
      .set("Authorization", `Bearer ${userAToken}`)
      .send({
        title: "Music Stream",
        amount: 199,
        category: expenseCatFood._id,
        frequency: "monthly",
        nextExecutionDate: tomorrow,
      });

    await Promise.all([
      request(app).get("/api/subscriptions").set("Authorization", `Bearer ${userAToken}`),
      request(app).get("/api/subscriptions").set("Authorization", `Bearer ${userAToken}`),
    ]);

    const notifRes = await request(app)
      .get("/api/notifications")
      .set("Authorization", `Bearer ${userAToken}`);
    const musicAlerts = notifRes.body.data.filter(
      (n) => n.type === "subscription_renewal" && n.title.includes("Music Stream")
    );
    expect(musicAlerts.length).toBe(1);

    // Disable recurringAlerts and confirm next recurring execution emits no notification
    await request(app)
      .put("/api/users/profile")
      .set("Authorization", `Bearer ${userAToken}`)
      .send({ notificationPreferences: { recurringAlerts: false } });

    const beforeCount = notifRes.body.data.filter(
      (n) => n.type === "recurring_generated"
    ).length;

    const yesterday = new Date(Date.now() - 86400000).toISOString().slice(0, 10);
    await request(app)
      .post("/api/recurring-transactions")
      .set("Authorization", `Bearer ${userAToken}`)
      .send({
        title: "Silent Gym Membership",
        amount: 999,
        type: "expense",
        category: expenseCatFood._id,
        frequency: "monthly",
        startDate: yesterday,
      });

    await request(app)
      .post("/api/recurring-transactions/process-due")
      .set("Authorization", `Bearer ${userAToken}`);

    const afterNotif = await request(app)
      .get("/api/notifications")
      .set("Authorization", `Bearer ${userAToken}`);
    const afterCount = afterNotif.body.data.filter(
      (n) => n.type === "recurring_generated"
    ).length;
    expect(afterCount).toBe(beforeCount);
  });

  it("31. Prevents duplicate transaction creation under concurrent recurring process-due calls", async () => {
    const yesterday = new Date(Date.now() - 86400000).toISOString().slice(0, 10);
    await request(app)
      .post("/api/recurring-transactions")
      .set("Authorization", `Bearer ${userBToken}`)
      .send({
        title: "Concurrent Fiber Bill",
        amount: 799,
        type: "expense",
        category: (
          await request(app)
            .get("/api/categories?type=expense")
            .set("Authorization", `Bearer ${userBToken}`)
        ).body.data[0]._id,
        frequency: "monthly",
        startDate: yesterday,
      });

    const [r1, r2] = await Promise.all([
      request(app)
        .post("/api/recurring-transactions/process-due")
        .set("Authorization", `Bearer ${userBToken}`),
      request(app)
        .post("/api/recurring-transactions/process-due")
        .set("Authorization", `Bearer ${userBToken}`),
    ]);

    expect(r1.status).toBe(200);
    expect(r2.status).toBe(200);
    expect(r1.body.processedCount + r2.body.processedCount).toBe(1);
  });

  it("32. Enforces CSRF Origin/Referer protection on cookie-authenticated refresh and logout routes", async () => {
    const loginRes = await request(app).post("/api/auth/login").send({
      email: "aarav@example.com",
      password: "Password@123",
    });
    expect(loginRes.status).toBe(200);
    const cookies = loginRes.headers["set-cookie"] || [];

    // Spoofed Referer (even without Origin) should be blocked with 403
    const badReferer = await request(app)
      .post("/api/auth/refresh")
      .set("Cookie", cookies)
      .set("Referer", "https://evil-attacker.example/steal");
    expect(badReferer.status).toBe(403);

    const badLogout = await request(app)
      .post("/api/auth/logout")
      .set("Cookie", cookies)
      .set("Referer", "https://evil-attacker.example/logout");
    expect(badLogout.status).toBe(403);

    // Trusted origin + X-Requested-With succeeds
    const validRefresh = await request(app)
      .post("/api/auth/refresh")
      .set("Cookie", cookies)
      .set("Origin", "http://localhost:5173")
      .set("X-Requested-With", "XMLHttpRequest");
    expect(validRefresh.status).toBe(200);
    expect(validRefresh.body.accessToken).toBeTruthy();
  });
});
