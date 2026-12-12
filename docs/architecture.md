# System Architecture — Smart Expense Tracker

## 1. High-Level MERN Architecture

The application strictly separates concerns across a responsive **React + Vite** Single-Page Application (`client/`), a stateless **Express.js** REST API (`server/`), and **MongoDB Atlas** (`Mongoose ODM`).

```mermaid
flowchart LR
  User["Desktop / Tablet / Mobile Browser"] -->|HTTPS + Cookies| Client["React 19 + Vite + Tailwind CSS v4 (Vercel)"]
  Client -->|REST JSON / FormData + Bearer JWT| API["Node.js + Express.js API (Render)"]
  API -->|Helmet + Rate Limit + Zod + Sanitize| Controllers["MVC Controllers & Services"]
  Controllers -->|Mongoose ODM| DB[(MongoDB Atlas)]
  Controllers -->|Stream Upload| Cloudinary["Cloudinary (Optional Receipts/Avatars)"]
  Controllers -->|Nodemailer SMTP| Mail["Email Alerts (Optional)"]
  Cron["node-cron Scheduler"] -->|Hourly Check| Controllers
```

## 2. Backend MVC & Service Layering

- **Routes (`server/src/routes/`)**: Bind HTTP verbs, `protect` JWT middleware, Multer file upload, and Zod `validate()` middleware.
- **Validators (`server/src/validators/`)**: Strict runtime schema coercion and boundary checks (`amount > 0`, valid ObjectIds, valid ISO dates).
- **Controllers (`server/src/controllers/`)**: Orchestrate HTTP requests/responses and delegate heavy logic to domain services.
- **Services (`server/src/services/`)**:
  - `tokenService.js`: Short-lived access JWTs (15m) + rotating HTTP-only refresh tokens hashed with SHA-256.
  - `categorySeedService.js`: Provisions 16 default income & expense categories on registration.
  - `budgetAlertService.js`: Evaluates overall & category spending thresholds (80% warning / 100% exceeded) with deduplicated alerts.
  - `dashboardService.js`: Executes parallel MongoDB aggregation pipelines for KPIs and 7 Recharts datasets.
  - `insightsService.js`: Computes actionable financial recommendations from real transaction metrics.
  - `recurringScheduler.js`: Runs hourly via `node-cron` and on-demand to materialize due recurring transactions without duplicates.

## 3. JWT Access + Refresh Flow

```mermaid
sequenceDiagram
  participant C as React Client
  participant A as Express Auth API
  participant M as MongoDB User
  C->>A: POST /api/auth/login (email, password)
  A->>M: Verify bcryptjs password hash
  A-->>C: Set-Cookie refreshToken (HttpOnly) + accessToken (15m)
  C->>A: GET /api/dashboard (Authorization: Bearer accessToken)
  A-->>C: 200 JSON Aggregated Analytics
  Note over C,A: When accessToken expires (401)
  C->>A: POST /api/auth/refresh (with HttpOnly cookie)
  A->>M: Compare SHA-256 hash & rotate refresh token
  A-->>C: New accessToken + rotated refreshToken cookie
```
