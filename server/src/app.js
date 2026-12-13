import cookieParser from "cookie-parser";
import cors from "cors";
import express from "express";
import helmet from "helmet";
import mongoose from "mongoose";
import { env } from "./config/env.js";
import { ApiError } from "./utils/ApiError.js";
import { errorHandler, notFoundHandler } from "./middleware/errorMiddleware.js";
import { apiRateLimiter } from "./middleware/rateLimitMiddleware.js";
import { sanitizeRequest } from "./middleware/sanitizeMiddleware.js";
import analyticsRoutes from "./routes/analyticsRoutes.js";
import assistantRoutes from "./routes/assistantRoutes.js";
import authRoutes from "./routes/authRoutes.js";
import budgetRoutes from "./routes/budgetRoutes.js";
import categoryRoutes from "./routes/categoryRoutes.js";
import challengeRoutes from "./routes/challengeRoutes.js";
import dashboardRoutes from "./routes/dashboardRoutes.js";
import goalRoutes from "./routes/goalRoutes.js";
import notificationRoutes from "./routes/notificationRoutes.js";
import recurringRoutes from "./routes/recurringRoutes.js";
import reportRoutes from "./routes/reportRoutes.js";
import subscriptionRoutes from "./routes/subscriptionRoutes.js";
import transactionRoutes from "./routes/transactionRoutes.js";
import userRoutes from "./routes/userRoutes.js";

export function createApp() {
  const app = express();

  app.set("trust proxy", 1);

  app.use(helmet());

  const allowedOrigins = env.clientUrl
    .split(",")
    .map((s) => s.trim().replace(/\/+$/, ""))
    .filter(Boolean);

  const originLabel = (value) => {
    try {
      return new URL(value).origin;
    } catch {
      return "(invalid origin)";
    }
  };

  app.use(
    cors({
      origin(origin, callback) {
        const normalized = origin ? origin.replace(/\/+$/, "") : origin;
        if (!normalized || allowedOrigins.includes(normalized)) {
          return callback(null, true);
        }
        if (env.nodeEnv === "development") {
          console.warn("[CORS] Rejected origin:", originLabel(origin));
          console.warn(
            "[CORS] Allowed origins:",
            allowedOrigins.map(originLabel).join(", ")
          );
        }
        return callback(new ApiError(403, "Origin not allowed by CORS"));
      },
      credentials: true,
      methods: ["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
      allowedHeaders: ["Content-Type", "Authorization", "X-Requested-With"],
    })
  );

  app.use(express.json({ limit: "1mb" }));
  app.use(express.urlencoded({ extended: true, limit: "1mb" }));
  app.use(cookieParser());
  app.use(sanitizeRequest);
  app.use("/api", apiRateLimiter);

  app.get("/api/health", (_req, res) => {
    const dbStates = ["disconnected", "connected", "connecting", "disconnecting"];
    res.status(200).json({
      success: true,
      status: "ok",
      service: "smart-expense-tracker-api",
      database: dbStates[mongoose.connection.readyState] || "unknown",
      timestamp: new Date().toISOString(),
    });
  });

  app.use("/api/auth", authRoutes);
  app.use("/api/users", userRoutes);
  app.use("/api/transactions", transactionRoutes);
  app.use("/api/categories", categoryRoutes);
  app.use("/api/budgets", budgetRoutes);
  app.use("/api/savings-goals", goalRoutes);
  app.use("/api/recurring-transactions", recurringRoutes);
  app.use("/api/notifications", notificationRoutes);
  app.use("/api/reports", reportRoutes);
  app.use("/api/dashboard", dashboardRoutes);
  app.use("/api/assistant", assistantRoutes);
  app.use("/api/analytics", analyticsRoutes);
  app.use("/api/subscriptions", subscriptionRoutes);
  app.use("/api/challenges", challengeRoutes);

  app.use(notFoundHandler);
  app.use(errorHandler);

  return app;
}

const app = createApp();
export default app;
