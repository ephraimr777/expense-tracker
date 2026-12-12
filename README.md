# Smart Expense Tracker — Personal Finance Management System (MERN Stack)

**Author / Project Brand:** `E_SHAWN PROJECTS`  
**Original Baseline Repository:** `https://github.com/ephraimr777/expense-tracker`

Smart Expense Tracker is a production-structured, full-stack **MERN** Personal Finance Management System (**MongoDB**, **Express.js**, **React 19**, **Node.js**). It preserves the original `E_SHAWN PROJECTS` identity, INR-first defaults, and glassmorphic design language while providing private multi-user workspaces, real-time financial aggregations, budgeting alerts, automated recurring schedules, an AI Financial Assistant, expense forecasting, subscription tracking, OCR receipt scanning, savings challenges, and CSV/PDF reporting across desktop, tablet, and mobile browsers.

---

## Table of Contents
- [Features](#features)
- [Technology Stack](#technology-stack)
- [Architecture](#architecture)
- [Screenshots & UI Preview](#screenshots--ui-preview)
- [Local Installation](#local-installation)
- [Environment Configuration](#environment-configuration)
- [API Documentation](#api-documentation)
- [Testing Instructions](#testing-instructions)
- [Deployment Instructions](#deployment-instructions)
- [Project Documentation](#project-documentation)

---

## Features

- **Authentication & Multi-User Security:** Registration, login, forgot/reset password, change password, JWT access tokens (15m) + rotating HTTP-only refresh cookies (7d), CSRF protection on cookie endpoints, `bcryptjs` hashing, Helmet, CORS, rate limiting, Zod validation, and recursive NoSQL sanitization.
- **Advanced Financial Dashboard:** Real-time MongoDB aggregations for Available Net Balance, Monthly Income/Expenses, Budget Utilization, Savings Rate, **Financial Health Score (0–100 across 4 transparent pillars)**, **Expense Forecast**, **Upcoming Subscriptions**, **Active Challenges**, and **8 Interactive Recharts Visualizations**.
- **AI Financial Assistant:** Conversational assistant grounded exclusively in the authenticated user's MongoDB financial records (`transactions`, `categories`, `budgets`, `goals`, `subscriptions`, `forecast`, `healthScore`), supporting backend-only `GEMINI_API_KEY` / `OPENAI_API_KEY` integration with a deterministic real-data analytical engine fallback.
- **Expense Forecasting:** Weighted moving average + linear regression trend forecast with committed recurring baseline flooring, confidence score, Predicted vs Actual chart, and strict insufficient-data protection (`< 2` distinct expense months).
- **Subscription Manager:** Tracks recurring subscriptions, normalizes monthly and annualized costs, detects repeating expenses from transaction history, and triggers deduplicated renewal alerts.
- **Financial Challenges & Badges:** Weekly savings sprints, monthly spending caps, and savings milestones synced directly against persisted transactions/goals to award achievement badges.
- **Smart Receipt Scanner (OCR):** Uploads receipt images/PDFs (`tesseract.js` or server-side Gemini Vision), pre-fills merchant, amount, date, payment method, and category, and blocks duplicate entries via SHA-256 `receiptHash` + amount/date matching.
- **Transactions, Categories, Budgets, Goals & Recurring Schedules:** Full CRUD, 16 seeded default categories, overall & category budgets (80% warning / 100% exceeded alerts), savings goals & contributions, hourly `node-cron` recurring scheduler with per-rule concurrency locks, notifications inbox, Light/Dark themes, and CSV/PDF exports.

---

## Technology Stack

| Layer | Technologies |
| --- | --- |
| **Frontend** | React 19, Vite 7, Tailwind CSS v4, React Router DOM v7, Axios, Recharts, Lucide React, Framer Motion, React Hot Toast, jsPDF + AutoTable, PapaParse |
| **Backend** | Node.js (ESM), Express.js, Mongoose ODM, JSON Web Tokens (`jsonwebtoken`), `bcryptjs`, Zod, Multer, `tesseract.js`, `node-cron`, Nodemailer, Cloudinary, Helmet, `express-rate-limit` |
| **Database** | MongoDB Atlas (10 Mongoose collections with compound & partial unique indexes) |
| **Testing** | Vitest, Supertest, `mongodb-memory-server`, React Testing Library, `jsdom` |
| **Deployment** | Vercel (Frontend SPA) + Render (Express API) + MongoDB Atlas (Database) |

---

## Architecture

The codebase follows a clean monorepo split between a React SPA (`client/`) and an MVC/Service Express API (`server/`):

```text
├── client/                     # React 19 + Vite + Tailwind CSS v4 SPA
│   ├── src/
│   │   ├── assets/hero.png     # Preserved original hero artwork
│   │   ├── components/         # Charts, Dashboard cards, Transactions, Reports, Common UI
│   │   ├── context/            # AuthContext & ThemeContext
│   │   ├── pages/              # 20 responsive public & protected pages
│   │   ├── routes/             # ProtectedRoute guard
│   │   ├── services/           # Axios client (401 refresh queue + X-Requested-With CSRF header)
│   │   └── utils/              # Currency/date formatters & category icon mappings
│   ├── vercel.json             # Vercel SPA rewrite configuration
│   └── .env.example
├── server/                     # Node.js + Express + Mongoose API
│   ├── src/
│   │   ├── config/             # Environment, MongoDB, Cloudinary, Nodemailer
│   │   ├── controllers/        # 14 domain controllers
│   │   ├── middleware/         # JWT protect, verifyCookieCsrf, rate limits, Zod validate, sanitize, errors
│   │   ├── models/             # 10 Mongoose schemas
│   │   ├── routes/             # Express routers
│   │   ├── services/           # Aggregations, forecasting, health score, AI, OCR, subscriptions, challenges, cron
│   │   ├── utils/              # ApiError, asyncHandler, periodQuery, demoSeed.js
│   │   └── validators/         # Zod validation schemas
│   ├── tests/api.test.js       # 32 Supertest + mongodb-memory-server integration tests
│   ├── render.yaml             # Render Web Service blueprint
│   └── .env.example
├── docs/                       # Architecture, DB, API, Testing, Deployment & Project Report docs
└── package.json                # Monorepo root scripts
```

See [docs/architecture.md](docs/architecture.md) and [docs/database-design.md](docs/database-design.md) for Mermaid diagrams and schema relationships.

---

## Screenshots & UI Preview

![Smart Expense Tracker Preview](client/src/assets/hero.png)

Interactive browser views implemented in `client/src/pages/`:
- **Public & Auth:** Landing Page (`/`), Sign In (`/login`), Register with optional 6-month sample dataset (`/register`), Forgot/Reset Password.
- **Core Workspace:** Dashboard (`/dashboard`), Transactions & Smart Receipt OCR Modal (`/transactions`), Budgets (`/budgets`), Savings Goals (`/goals`), Recurring Schedules (`/recurring`), Categories (`/categories`), Reports & CSV/PDF Export (`/reports`), Notifications (`/notifications`), Settings & Profile (`/settings`, `/profile`).
- **Intelligence Modules:** AI Financial Assistant (`/assistant`), Subscription Manager (`/subscriptions`), Financial Challenges & Badges (`/challenges`).

---

## Local Installation

### Prerequisites
- **Node.js** `>= 20 LTS` and **npm** `>= 10`
- A **MongoDB Atlas** cluster URI (or local MongoDB instance)

### Steps
```bash
# 1. Clone the repository and enter the workspace
git clone https://github.com/ephraimr777/expense-tracker.git
cd expense-tracker

# 2. Install root, server, and client dependencies
npm run install:all

# 3. Copy environment templates
cp server/.env.example server/.env
cp client/.env.example client/.env

# 4. Edit server/.env to add MONGODB_URI and strong JWT secrets
# 5. (Optional) Seed sample demo account (demo@expensetracker.app)
npm --prefix server run seed

# 6. Start backend (http://localhost:5000) and frontend (http://localhost:5173)
npm run dev
```

---

## Environment Configuration

### Backend (`server/.env`)
| Variable | Required | Description |
| --- | --- | --- |
| `NODE_ENV` | Yes | `development` locally, `production` when deployed |
| `PORT` | Yes | Express HTTP port (`5000` default) |
| `CLIENT_URL` | Yes | Comma-separated frontend origin(s), e.g. `http://localhost:5173` or `https://your-app.vercel.app` |
| `MONGODB_URI` | Yes | MongoDB Atlas connection string |
| `JWT_ACCESS_SECRET` | Yes | 32+ character random secret for signing access tokens |
| `JWT_REFRESH_SECRET` | Yes | 32+ character random secret for signing refresh tokens |
| `JWT_ACCESS_EXPIRES_IN` | Yes | Access token TTL (`15m`) |
| `JWT_REFRESH_EXPIRES_IN` | Yes | Refresh token TTL (`7d`) |
| `GEMINI_API_KEY` | Optional | Server-side Gemini key for AI Assistant & Vision OCR (never exposed to client) |
| `OPENAI_API_KEY` | Optional | Server-side OpenAI key fallback for AI Assistant |
| `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, `CLOUDINARY_API_SECRET` | Optional | Persistent cloud storage for avatars and receipt attachments |
| `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASS`, `EMAIL_FROM` | Optional | Email transport for password reset & budget exceeded alerts |

### Frontend (`client/.env`)
| Variable | Required | Description |
| --- | --- | --- |
| `VITE_API_URL` | Yes | `/api` locally (Vite dev proxy) or `https://<your-render-service>.onrender.com/api` in production |
| `VITE_APP_NAME` | Optional | Display title (`Smart Expense Tracker`) |

---

## API Documentation

All protected routes require `Authorization: Bearer <accessToken>` and strictly isolate queries by the authenticated `req.user.id`. Cookie-authenticated routes (`/api/auth/refresh`, `/api/auth/logout`) enforce CSRF protection via `Origin`/`Referer` allowlists and `X-Requested-With`.

Key endpoint groups:
- **System:** `GET /api/health`
- **Auth:** `/api/auth/{register,login,refresh,logout,forgot-password,reset-password,change-password,me}`
- **Profile:** `/api/users/{profile,avatar,demo-data,account}`
- **Transactions & OCR:** `/api/transactions`, `/api/transactions/scan-receipt`
- **Planning & Tracking:** `/api/categories`, `/api/budgets`, `/api/savings-goals`, `/api/recurring-transactions`, `/api/notifications`
- **Intelligence & Exports:** `/api/dashboard`, `/api/reports`, `/api/reports/export/csv`, `/api/assistant/*`, `/api/analytics/{forecast,health-score}`, `/api/subscriptions`, `/api/challenges`

Full endpoint contracts and query/body rules are documented in [docs/api-documentation.md](docs/api-documentation.md).

---

## Testing Instructions

Automated tests run without an external MongoDB daemon (`mongodb-memory-server` on backend, `jsdom` on frontend):

```bash
# Run production frontend bundle check
npm run build

# Run backend (32 tests) + frontend (8 tests) suites
npm test

# Or run individually:
npm --prefix server test
npm --prefix client test
```

See [docs/testing.md](docs/testing.md) for the complete 40-test matrix.

---

## Deployment Instructions

1. **MongoDB Atlas:** Provision an M0+ cluster, create a `readWrite` database user, whitelist Render outbound IPs (or `0.0.0.0/0`), and copy the `mongodb+srv://...` URI.
2. **Backend (Render via `server/render.yaml`):**
   - Create a Web Service (or Blueprint) with Root Directory `server`, Build Command `npm install`, Start Command `npm start`, Health Check Path `/api/health`.
   - Set `MONGODB_URI`, `CLIENT_URL` (your Vercel URL without trailing slash), `JWT_ACCESS_SECRET`, `JWT_REFRESH_SECRET`, and any optional AI/Cloudinary/SMTP secrets.
3. **Frontend (Vercel via `client/vercel.json`):**
   - Import repository with Root Directory `client`, Framework Preset `Vite`, Build Command `npm run build`, Output Directory `dist`.
   - Set `VITE_API_URL=https://<your-render-service>.onrender.com/api` and deploy.
4. **Post-Deploy Verification:** Verify `GET https://<your-render-service>.onrender.com/api/health` returns `"database": "connected"` and test login/refresh over HTTPS.

See [docs/deployment.md](docs/deployment.md) for architecture diagrams and operational notes.

---

## Project Documentation

- [System Architecture & Security Workflow](docs/architecture.md)
- [Database Schema & ER Diagram](docs/database-design.md)
- [REST API Reference](docs/api-documentation.md)
- [Testing & QA Matrix](docs/testing.md)
- [Deployment Architecture](docs/deployment.md)
- [Final Year Project Report](docs/project-report.md)
