import { createApp } from "./app.js";
import { connectDB } from "./config/db.js";
import { env } from "./config/env.js";
import { startRecurringScheduler } from "./services/recurringScheduler.js";

async function bootstrap() {
  try {
    await connectDB(env.mongodbUri);
    console.log("Connected to MongoDB");

    const app = createApp();
    const cronTask = startRecurringScheduler();

    const server = app.listen(env.port, () => {
      console.log(`Smart Expense Tracker API listening on port ${env.port}`);
    });

    const shutdown = () => {
      cronTask?.stop();
      server.close(() => {
        process.exit(0);
      });
    };

    process.on("SIGINT", shutdown);
    process.on("SIGTERM", shutdown);
  } catch (error) {
    console.error("Failed to start server:", error.message);
    process.exit(1);
  }
}

bootstrap();
