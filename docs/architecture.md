# System Architecture & Security Workflow — Smart Expense Tracker

## 1. High-Level MERN Architecture

The application strictly separates concerns across a responsive **React 19 + Vite** Single-Page Application (`client/`), a stateless **Express.js** REST API (`server/`), and **MongoDB Atlas** (`Mongoose ODM`).

```mermaid
flowchart LR
  User["Desktop / Tablet / Mobile Browser"] -->|HTTPS + HttpOnly Cookie| Client["React 19 + Vite + Tailwind CSS v4 (Vercel)"]
  Client -->|REST JSON / FormData + Bearer JWT + X-Requested-With| API["Node.js + Express.js API (Render)"]
  API -->|Helmet + CORS + CSRF + Rate Limit + Zod + Sanitize| Controllers["MVC Controllers & Services"]
  Controllers -->|Mongoose ODM| DB[(MongoDB Atlas)]
  Controllers -->|Stream Upload| Cloudinary["Cloudinary (Optional Receipts/Avatars)"]
  Controllers -->|Nodemailer SMTP| Mail["Email Alerts (Optional)"]
  Controllers -->|Server-side Key| AI["Gemini / OpenAI API (Optional)"]
  Cron["node-cron Scheduler"] -->|Hourly Per-Rule Locked Run| Controllers
```

## 2. Backend MVC & Service Layering

- **Routes (`server/src/routes/`)**: Bind HTTP verbs, `protect` JWT authentication, `verifyCookieCsrf` CSRF checks on cookie routes, Multer memory-buffer uploads (`5 MB`, strict MIME allowlist), and Zod `validate()` middleware.
- **Middleware (`server/src/middleware/`)**:
  - `authMiddleware.js`: Verifies Bearer JWTs and injects `req.user` (`id`, `email`) and `req.authUser`.
  - `csrfMiddleware.js`: Enforces `Origin`/`Referer` allowlist verification and `X-Requested-With: XMLHttpRequest` verification on cookie-authenticated endpoints (`/api/auth/refresh`, `/api/auth/logout`).
  - `sanitizeMiddleware.js`: Recursively strips `$` and `.` keys across `req.body`, `req.query`, and `req.params` to prevent NoSQL operator injection.
  - `rateLimitMiddleware.js`: Applies `authRateLimiter` (25 req / 15 min on login/register/reset routes) and `apiRateLimiter` (300 req / 15 min across `/api`).
  - `errorMiddleware.js`: Normalizes `ApiError`, `ZodError`, `MulterError`, and Mongoose validation/cast/duplicate errors cleanly.
- **Services (`server/src/services/`)**:
  - `tokenService.js`: Issues 15m access JWTs and 7d rotating refresh JWTs stored as SHA-256 hashes (`refreshTokenHash`) in MongoDB.
  - `categorySeedService.js`: Provisions 16 default income & expense categories on registration.
  - `notificationService.js`: Atomic deduplicated notification creation (`createDeduplicatedNotification`) backed by a unique partial index.
  - `budgetAlertService.js`: Evaluates overall & category spending thresholds (80% warning / 100% exceeded) cleanly across transaction changes.
  - `dashboardService.js`: Executes parallel MongoDB aggregation pipelines for KPIs and 7 core Recharts datasets (paired with `ExpenseForecastChart` for 8 total dashboard/analytics charts).
  - `insightsService.js`: Computes actionable financial insights from live transaction metrics.
  - `forecastService.js`: Generates weighted moving average + linear regression expense forecasts with recurring baseline flooring, confidence scoring, and strict `< 2` month insufficient-data protection.
  - `healthScoreService.js`: Computes the transparent 0–100 Financial Health Score across 4 weighted pillars (`Savings Rate`, `Budget Adherence`, `Spending Consistency`, `Goals & Cashflow`).
  - `subscriptionService.js`: Normalizes monthly/annual subscription spend, detects repeating payments from transaction history, and emits deduplicated renewal alerts.
  - `challengeService.js`: Evaluates weekly savings, spending limits, and goal milestones against live records and awards achievement badges.
  - `receiptOcrService.js`: Extracts receipt fields via `tesseract.js` or server-side Gemini Vision and detects duplicates via SHA-256 `receiptHash` + amount/date window.
  - `assistantService.js`: Powers the AI Financial Assistant using backend-only LLM keys or the deterministic real-data analytical engine fallback.
  - `recurringScheduler.js`: Runs hourly via `node-cron` and on-demand with per-rule concurrency locks (`activeRuleLocks`).

## 3. Authentication, CSRF & Session Rotation Workflow

```mermaid
sequenceDiagram
  participant C as React Client
  participant A as Express Auth API
  participant M as MongoDB User
  C->>A: POST /api/auth/login (email, password)
  A->>M: Verify bcryptjs password hash (12 rounds)
  A-->>C: Set-Cookie refreshToken (HttpOnly, SameSite=None, Secure) + accessToken (15m)
  C->>A: GET /api/dashboard (Authorization: Bearer accessToken)
  A-->>C: 200 JSON Aggregated Analytics
  Note over C,A: When accessToken expires (401)
  C->>A: POST /api/auth/refresh (Cookie + Origin + X-Requested-With)
  A->>A: verifyCookieCsrf checks Origin/Referer & header
  A->>M: Compare SHA-256 hash & rotate refresh token
  A-->>C: New accessToken + rotated refreshToken cookie
```
