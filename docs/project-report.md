# Final Year Project Report: Smart Expense Tracker — Personal Finance Management System

**Organization / Project Series:** E_SHAWN PROJECTS  
**Architecture:** Full-Stack MERN (MongoDB, Express.js, React 19, Node.js)

---

## 1. Abstract
Smart Expense Tracker is a full-stack Personal Finance Management System engineered using the MERN stack. Moving beyond client-side single-user spreadsheets or basic Firebase prototypes, the system delivers private multi-user workspaces backed by MongoDB Atlas, JWT access and HTTP-only refresh token authentication, dynamic budgeting with threshold notifications, automated recurring transactions via `node-cron`, savings goal contribution tracking, 7 interactive Recharts analytics visualizations, rule-based Smart Financial Insights, and sanitized CSV/PDF statement exports.

## 2. Introduction
Effective personal financial literacy requires real-time visibility into cash flow, category-level consumption habits, budget adherence, and long-term savings discipline. Smart Expense Tracker unifies ledger tracking, proactive alerting, and visual analytics inside a responsive web interface tailored for desktop, tablet, and mobile browsers.

## 3. Problem Statement
Existing lightweight trackers frequently suffer from:
1. Lack of server-side persistence, cross-device synchronization, and multi-user privacy boundaries.
2. Inability to separate overall monthly caps from granular category budgets with automated threshold warnings.
3. Manual re-entry of predictable recurring obligations (rent, salaries, subscriptions).
4. Static dashboards lacking actionable spending intelligence or formal PDF/CSV statement exports.

## 4. Objectives
- Design and implement a modular MVC Express.js REST API backed by MongoDB and Mongoose ODM.
- Secure user accounts using `bcryptjs` password hashing, short-lived Bearer JWTs, and rotating HTTP-only refresh cookies.
- Deliver complete CRUD workflows across transactions, custom categories, monthly budgets, savings goals, and recurring schedules.
- Compute real-time KPIs, 7 interactive charts, and rule-based Smart Financial Insights directly from persisted database aggregations.
- Support sanitized CSV and formatted PDF exports alongside responsive light and dark UI themes.

## 5. Scope of the Project
The system supports individual users managing personal income, expenses, budgets, savings reserves, and financial reports across INR (₹ default), USD, EUR, and GBP currencies. It is cloud-deployment ready for Vercel (frontend), Render (backend), and MongoDB Atlas (database).

## 6. Existing System vs. Proposed System

| Aspect | Original Client Baseline | Proposed MERN System |
|--------|--------------------------|----------------------|
| Persistence | Client-side / Firebase prototype | MongoDB Atlas with 8 Mongoose collections & compound indexes |
| Authentication | Basic client auth | JWT Access + HTTP-only Refresh Cookie rotation + bcryptjs |
| Budgeting | Single static budget card | Overall + per-category monthly caps with 80%/100% alert engine |
| Automation | Manual transaction entry | `node-cron` recurring transaction scheduler with history |
| Savings | None | Dedicated Savings Goals & Contributions log |
| Analytics | 3 basic charts | 7 Recharts visualizations + Smart Insights engine |
| Security | Client-trusted queries | Zod validation, Helmet, rate limiting, NoSQL sanitization |

## 7. Feasibility Study
- **Technical Feasibility:** Built on widely adopted open-source JavaScript ecosystems (Node.js 22, Express 4, React 19, Vite 7, Tailwind CSS v4, Mongoose 8).
- **Economic Feasibility:** Zero licensing costs; compatible with free tiers of MongoDB Atlas, Render, and Vercel.
- **Operational Feasibility:** Responsive sidebar/drawer navigation, one-click sample dataset initialization, and intuitive CRUD modals minimize onboarding friction.

## 8. Software & Hardware Requirements
- **Software:** Node.js >= 20 LTS, npm >= 10, MongoDB Atlas (or local MongoDB), modern browser (Chrome, Edge, Firefox, Safari).
- **Hardware (Minimum):** Dual-core CPU, 4 GB RAM, 500 MB free disk space for workspace dependencies.

## 9. System Architecture
Detailed in `docs/architecture.md` with Mermaid component and sequence diagrams showing client-server REST communication, middleware security pipeline, and MongoDB aggregation flows.

## 9.1 Use Case Diagram

```mermaid
flowchart LR
  User((Registered User))
  Guest((Guest Visitor))

  Guest --> UC1([Register / Sign In / Reset Password])
  User --> UC2([Manage Transactions & Receipts])
  User --> UC3([Customize Categories])
  User --> UC4([Configure Monthly & Category Budgets])
  User --> UC5([Track Savings Goals & Contributions])
  User --> UC6([Automate Recurring Schedules])
  User --> UC7([View 7 Charts & Smart Insights])
  User --> UC8([Export CSV & PDF Reports])
  User --> UC9([Manage Profile, Theme & Alerts])
```

## 10. Data Flow Diagrams (DFD Level 0 & Level 1)

```mermaid
flowchart TB
  U((Authenticated User)) -->|1. Login / Register| Auth[Auth & Security Layer]
  U -->|2. Record Tx / Budget / Goal| API[Express MVC Controllers]
  Auth -->|JWT Verified| API
  API <-->|Mongoose Queries & Aggregations| DB[(MongoDB Atlas)]
  API -->|Threshold Check| Alerts[Budget & Goal Alert Engine]
  Alerts -->|Store| DB
  API -->|Aggregated JSON| Charts[Dashboard & Reports UI]
```

## 11. UML Sequence Diagram — Transaction Creation & Budget Alerting

```mermaid
sequenceDiagram
  participant User
  participant ReactUI
  participant ExpressAPI
  participant MongoDB
  User->>ReactUI: Submit Expense Form
  ReactUI->>ExpressAPI: POST /api/transactions (Bearer JWT)
  ExpressAPI->>ExpressAPI: Zod Validate + Verify Category Ownership
  ExpressAPI->>MongoDB: Insert Transaction
  ExpressAPI->>MongoDB: Aggregate Monthly Category & Overall Spend
  alt Spend >= Alert Threshold
    ExpressAPI->>MongoDB: Insert Deduplicated Notification
  end
  ExpressAPI-->>ReactUI: 201 Created + Populated Transaction
```

## 12. Database Design & ER Diagram
See `docs/database-design.md` for the full Mermaid ER diagram and index specifications across `users`, `categories`, `transactions`, `budgets`, `savingsgoals`, `savingscontributions`, `recurringtransactions`, `notifications`, `challenges`, and `assistantmessages`.

## 13. API Architecture
See `docs/api-documentation.md` for all 14 REST API resource groups.

## 14. Module Descriptions
1. **Authentication & Security Module:** Registration, login, refresh token rotation, password reset, account deletion.
2. **Advanced Dashboard & Analytics Module:** Parallel MongoDB aggregations computing balances, savings rate, Financial Health Score (0–100), Expense Forecast, Upcoming Subscriptions, Challenges summary, and 8 interactive Recharts visualizations.
3. **AI Financial Assistant Module:** Context-aware chat backed by real MongoDB records with server-side LLM API key support and an analytical engine fallback.
4. **Transaction Ledger & Smart Receipt Scanner Module:** Full CRUD, OCR receipt extraction (`tesseract.js` / Gemini Vision), SHA-256 duplicate prevention, multi-criteria filtering, and pagination.
5. **Category Customization Module:** 16 seeded defaults plus custom icon/color categories protected against orphan deletions.
6. **Budgeting & Alert Module:** Monthly overall and category caps with 80% warning and 100% exceeded notifications.
7. **Savings Goals & Financial Challenges Module:** Target tracking, contribution ledger, weekly savings challenges, monthly spending caps, and achievement badges.
8. **Recurring & Subscription Manager Module:** Cron-driven automatic execution, monthly/annual cost normalization, repeating-payment detection, and renewal alerts.
9. **Reporting & Export Module:** Monthly, annual, category, budget, savings, and custom date reports with CSV & PDF downloads.

## 15. Security Architecture
- Passwords hashed with `bcryptjs` (12 salt rounds) and excluded from default Mongoose projections (`select: false`).
- Helmet HTTP security headers, strict CORS with `credentials: true`, explicit CSRF protection (`Origin`/`Referer` allowlist + `X-Requested-With` verification on cookie-authenticated refresh/logout routes), Express rate limiting on auth & API routes, recursive NoSQL `$`/`.` sanitization, Zod payload validation, and CSV formula-injection neutralization.
- Every database query filters strictly by `user: req.user.id` derived from verified JWT claims; AI API keys never leave the backend.

## 16. User Interface Design
Preserves the original `E_SHAWN PROJECTS` identity with Poppins headings, Inter body typography, Indigo/Blue/Cyan gradients, glassmorphic cards (`.glass`, `.card`), and full Dark/Light mode support.

## 17. Key Features Implemented
All 20 frontend pages (including `/assistant`, `/subscriptions`, `/challenges`), 8 Recharts components, Smart Receipt Scanner modal, Financial Health Score card, server & client CSV/PDF exports, smart insights, notifications inbox, profile avatar upload, and workspace preferences are implemented end-to-end.

## 18. Implementation Highlights
- **Zero Dummy Totals:** All dashboard, forecast, health score, challenge, and report metrics compute dynamically from persisted MongoDB records and honestly indicate insufficient data when history is sparse.
- **Currency Integrity:** User-selected currency (`INR` default `₹`) formats consistently without mixing symbols across accounts.

## 19. Testing Strategy & Results
Executed 32 backend Supertest + `mongodb-memory-server` integration tests and 8 frontend Vitest + React Testing Library tests (40 automated tests passing). See `docs/testing.md`.

## 20. Sample Input & Output
- Input: `POST /api/transactions` `{ title: "Grocery Supermarket", amount: 4500, type: "expense", category: "<ObjectId>", date: "2026-04-12" }`.
- Output: `201 Created` JSON with populated category object and updated dashboard balance/budget utilization.

## 21. Deployment Guide
Configured for Vercel (`client/vercel.json` SPA rewrites) and Render (`server/render.yaml` with `/api/health` readiness check) connected to MongoDB Atlas. See `docs/deployment.md`.

## 22. Challenges Faced & Solutions
1. **Express Query Mutability:** Avoided reassigning `req.query` directly during NoSQL sanitization by sanitizing keys in place.
2. **Duplicate Budget Alerts:** Introduced deterministic `dedupeKey` indexing per `(budget, year, month, severity)` so repeated expenses do not flood the inbox.

## 23. Limitations
- Multi-currency automatic FX conversion between different currencies within a single account is out of scope; each workspace operates cleanly in its chosen currency.
- Email and Cloudinary receipt uploads degrade gracefully when optional third-party keys are omitted.

## 24. Future Enhancements
- Bank statement CSV/OFX auto-import with ML-assisted category classification.
- Shared family/group household budgets with role-based permissions.
- Progressive Web App (PWA) offline transaction queue synchronization.

## 25. Conclusion
Smart Expense Tracker successfully modernizes the initial React prototype into a secure, extensible, and production-structured MERN Stack Personal Finance Management System suitable for academic evaluation and real-world deployment.

## 26. References
- MongoDB & Mongoose ODM Official Documentation
- Express.js Security Best Practices (OWASP / Helmet)
- React 19, Vite, Tailwind CSS v4, and Recharts Documentation
