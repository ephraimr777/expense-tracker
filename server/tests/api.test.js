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

  it("18. Registers with loadDemo=true and populates sample transactions, budgets, and goals", async () => {
    const regDemo = await request(app).post("/api/auth/register").send({
      name: "Demo Evaluator",
      email: "demo-eval@example.com",
      password: "Password@123",
      currency: "INR",
      loadDemo: true,
    });

    expect(regDemo.status).toBe(201);
    const demoToken = regDemo.body.accessToken;

    const dashRes = await request(app)
      .get("/api/dashboard")
      .set("Authorization", `Bearer ${demoToken}`);

    expect(dashRes.status).toBe(200);
    expect(dashRes.body.data.summary.totalTransactions).toBeGreaterThan(20);
    expect(dashRes.body.data.summary.monthlyBudget).toBeGreaterThan(0);
    expect(dashRes.body.data.charts.savingsGrowth.length).toBeGreaterThanOrEqual(2);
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
});
