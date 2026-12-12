# Smart Expense Tracker — Personal Finance Management System (MERN Stack)

**Brand / Author Attribution:** `E_SHAWN PROJECTS`  
**Original Baseline Repository:** `https://github.com/ephraimr777/expense-tracker`

> **Workspace Recovery & Upgrade Note:**  
> Before this MERN transformation began, an earlier Android/Kotlin conversion attempt had overwritten the original React source files in this workspace (leaving only `src/assets/hero.png`, which is preserved in `client/src/assets/hero.png`). Following your directive, all leftover Android/Kotlin/Firebase files were removed and the complete application has been rebuilt from the ground up as a full-stack **MERN Stack Web Application** (`client/` + `server/`) preserving the original app's identity, INR-first defaults, Poppins/Inter glassmorphic aesthetics, CSV/PDF exports, and chart suite—upgraded with MongoDB, Express.js, JWT authentication, budgets, savings goals, recurring schedules, notifications, and Smart Financial Insights.

---

## Key Features

- **Authentication & Security:** JWT access tokens + HTTP-only refresh token rotation, `bcryptjs` password hashing, forgot/reset password, change password, Helmet, CORS, rate limiting, Zod validation, and recursive NoSQL sanitization.
- **Financial Dashboard:** Real-time MongoDB aggregations for Available Net Balance, Monthly Income/Expenses, Budget Utilization, Savings Rate, Average Daily Spend, Highest Category, Month-over-Month Comparison, and **7 Interactive Recharts Visualizations**.
- **Transactions Ledger:** Full CRUD, optional receipt image/PDF upload (Cloudinary or dev image fallback), backend search, type/category/payment-method/date-range filters, sorting, and pagination.
- **Categories & Monthly Budgets:** 16 auto-seeded categories plus custom icon/color categories; overall & per-category monthly budgets with automatic 80% warning and 100% exceeded notifications.
- **Savings Goals & Recurring Schedules:** Milestone progress bars, contribution history, goal completion alerts, and automated `node-cron` recurring schedules (daily/weekly/monthly/yearly) with pause/resume and manual trigger.
- **Reports, Exports & Smart Insights:** Monthly, Annual, Category, Budget, Savings, and Custom Date Range reports; client-side CSV (PapaParse), server-side CSV, and formatted PDF statements (`jsPDF` + `jspdf-autotable`); rule-based Smart Financial Insights.
- **Responsive SaaS UI:** Desktop sidebar, mobile drawer, Light & Dark modes, and customizable currency (`INR ₹`, `USD $`, `EUR €`, `GBP £`) and date format preferences.

---

## Project Structure

```text
├── client/                 # React 19 + Vite + Tailwind CSS v4 frontend
│   ├── src/
│   │   ├── assets/hero.png # Preserved from original repository
│   │   ├── components/     # Charts, Dashboard cards, Transactions, Reports, Common UI
│   │   ├── context/        # AuthContext & ThemeContext
│   │   ├── pages/          # 17 public & protected application pages
│   │   ├── routes/         # ProtectedRoute guard
│   │   ├── services/       # Axios client with 401 refresh queue & API wrappers
│   │   └── utils/          # Currency/date formatters & category icon mappings
│   ├── vercel.json         # Vercel SPA rewrite rules
│   └── .env.example
├── server/                 # Node.js + Express + Mongoose backend (MVC)
│   ├── src/
│   │   ├── config/         # Environment, MongoDB, Cloudinary, Nodemailer
│   │   ├── controllers/    # Route handlers for 10 API domains
│   │   ├── middleware/     # JWT protect, Zod validate, rate limits, sanitization, errors
│   │   ├── models/         # 8 Mongoose schemas with compound indexes
│   │   ├── routes/         # Express routers
│   │   ├── services/       # Aggregations, insights, alerts, cron scheduler, tokens
│   │   ├── utils/          # ApiError, asyncHandler, demoSeed.js
│   │   ├── validators/     # Zod schemas
│   │   ├── app.js
│   │   └── server.js
│   ├── tests/api.test.js   # Supertest + mongodb-memory-server integration suite
│   ├── render.yaml         # Render deployment blueprint
│   └── .env.example
├── docs/                   # Final Year Project documentation & Mermaid diagrams
│   ├── architecture.md
│   ├── database-design.md
│   ├── api-documentation.md
│   ├── testing.md
│   └── project-report.md
└── package.json            # Monorepo root scripts
```

---

## Local Setup & Installation

### 1. Prerequisites
- **Node.js** v20+ and **npm** v10+
- A **MongoDB Atlas** cluster URI (or local MongoDB instance)

### 2. Install Dependencies
```bash
npm run install:all
```

### 3. Configure Environment Variables
Copy the example environment files and insert your MongoDB Atlas URI and strong JWT secrets:

```bash
cp server/.env.example server/.env
cp client/.env.example client/.env
```

Required variables in `server/.env`:
- `MONGODB_URI` — Your MongoDB Atlas connection string (keep empty in repo; paste locally in `.env`).
- `JWT_ACCESS_SECRET` & `JWT_REFRESH_SECRET` — Strong random secrets (32+ characters).
- `CLIENT_URL` — Frontend origin (`http://localhost:5173` locally, or your Vercel URL in production).
- Optional: `CLOUDINARY_*` for persistent receipt/avatar cloud storage, `SMTP_*` for email alerts.

Required variable in `client/.env`:
- `VITE_API_URL` — Leave as `/api` for Vite proxy in development, or set to `https://your-render-api.onrender.com/api` in production.

### 4. Seed Sample Data (Optional)
You can seed a demo account (`demo@expensetracker.app`) from CLI:
```bash
npm --prefix server run seed
```
Or check **"Load sample financial dataset"** directly on the `/register` page when creating your account.

### 5. Run Development Servers
Start backend (`http://localhost:5000`) and frontend (`http://localhost:5173`) in separate terminals:
```bash
npm run dev:server
npm run dev:client
```

---

## Running Tests & Production Build

```bash
# Backend integration tests (uses in-memory MongoDB; no local daemon required)
npm --prefix server test

# Frontend unit & component tests
npm --prefix client test

# Production Vite build
npm --prefix client run build
```

---

## Deployment Guide

### MongoDB Atlas
1. Create a free M0 cluster on MongoDB Atlas and whitelist Render's outbound IPs (or `0.0.0.0/0` for dynamic hosting).
2. Copy the connection string into `MONGODB_URI`.

### Backend on Render (`server/render.yaml`)
1. Connect your GitHub repository to Render as a Blueprint or Web Service with root directory `server`.
2. Build Command: `npm install` · Start Command: `npm start` · Health Check: `/api/health`.
3. Set `MONGODB_URI`, `CLIENT_URL` (your Vercel domain), `JWT_ACCESS_SECRET`, and `JWT_REFRESH_SECRET` in Render Environment Variables.

### Frontend on Vercel (`client/vercel.json`)
1. Import the repository on Vercel with **Root Directory** set to `client`.
2. Framework Preset: `Vite` · Build Command: `npm run build` · Output Directory: `dist`.
3. Add environment variable `VITE_API_URL=https://<your-render-service>.onrender.com/api`.
4. `client/vercel.json` automatically rewrites client routes to `/index.html`.
