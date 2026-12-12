# Testing & Quality Assurance — Smart Expense Tracker

## 1. Automated Test Stack

- **Backend Integration Tests (`server/tests/api.test.js`)**:
  - **Framework**: Vitest + Supertest + `mongodb-memory-server` (in-memory MongoDB instance requiring zero external database daemon during local testing or CI).
  - **Scope**: End-to-end HTTP request lifecycle through Express middleware (Helmet, CORS, CSRF, rate limiters, NoSQL sanitization, Zod validation), JWT Bearer authentication, HTTP-only cookie refresh rotation, Mongoose persistence, aggregation pipelines, recurring cron logic, and cross-user tenant isolation.
- **Frontend Component & Utility Tests (`client/src/__tests__/app.test.jsx`)**:
  - **Framework**: Vitest + React Testing Library + `@testing-library/jest-dom` + `jsdom`.
  - **Scope**: Currency/date formatters, protected route redirection, `E_SHAWN PROJECTS` landing identity, KPI/Insight/HealthScore/Forecast/Subscription cards, `TransactionForm` submission, `TransactionDetailModal` URI sanitization, and `Settings`.

## 2. Test Case Matrix (32 Backend + 8 Frontend = 40 Automated Tests)

| ID | Category | Test Case | Expected Result |
|----|----------|-----------|-----------------|
| TC-01 | Health | `GET /api/health` | `200 OK`, database connected |
| TC-02 | Auth | User registration & bcrypt hashing | `201`, hashed password, 16 default categories seeded |
| TC-03 | Auth | Invalid login credentials | `401 Unauthorized` |
| TC-04 | Auth | Valid login & token issuance | `200 OK`, Bearer JWT + HTTP-only cookie |
| TC-05 | Security | Unauthenticated access to `/api/transactions` | `401 Unauthorized` |
| TC-06 | Validation | Negative transaction amount | `400 Bad Request` with Zod message |
| TC-07 | Budgets | Upsert monthly overall budget | `200 OK`, budget threshold stored |
| TC-08 | Analytics | Add income/expense & check dashboard KPIs | Accurate balance, spending, and budget alert notification |
| TC-09 | CRUD | Update transaction amount | `200 OK`, budget utilization recalculated |
| TC-10 | Querying | Search, filter, and pagination | Exact filtered records and pagination totals |
| TC-11 | Goals | Savings goal + contribution | Goal advances to 100% and marks `completed` |
| TC-12 | Scheduler | Create recurring rule & process due | Transaction materialized, count incremented |
| TC-13 | Reports | Compile report JSON & CSV export | Valid summary metrics and RFC-4180 CSV headers |
| TC-14 | Isolation | User B accesses User A's transaction/goal | Blocked (`404 Not Found`) |
| TC-15 | CRUD | Delete owned transaction | `200 OK` |
| TC-16 | Session | Token refresh & logout revocation | Old refresh cookie rejected (`401`) post-logout |
| TC-17 | Validation | Mismatched category type on transaction | `400 Bad Request` |
| TC-18 | Onboarding | Registration with `loadDemo: true` | Sample transactions, budgets, and goals populated |
| TC-19 | Validation | Mismatched category type on recurring rule | `400 Bad Request` |
| TC-20 | AI Assistant | Chat grounded in user records & history lifecycle | Accurate user figures cited, persisted & cleared |
| TC-21 | Forecasting | Sparse user vs 6-month history forecast | `sufficientData: false` (`null`) vs valid forecast |
| TC-22 | Health Score | 0-tx user vs active user 4-pillar score | `score: null` vs `0..100` 4-pillar score |
| TC-23 | Subscriptions | Create, monthly/annual cost, renewal alert, isolation | Cost normalized, renewal alert created, cross-user `404` |
| TC-24 | Challenges | Real progress sync & completion badge award | Challenge completes and earns badge |
| TC-25 | Receipt OCR | Receipt scan extraction & duplicate `409` guard | Fields extracted and duplicate receipt blocked |
| TC-26 | Security | Disallowed CORS origin & NoSQL `$` operator injection | CORS blocked (`403`), object/$ injection blocked (`400`/`200` sanitized) |
| TC-27 | Validation | Out-of-bounds `month`/`year` across analytics & reports | `400 Bad Request` |
| TC-28 | Integrity | Delete category linked to Budget or Challenge | Blocked (`409 Conflict`) until unlinked |
| TC-29 | Enrichment | `PUT /budgets/:id` metrics & initial `POST /savings-goals` contributions | Returns `spent`/`remaining`/`utilization`/`status` and initial contribution |
| TC-30 | Alerts | Repeated subscription polls & `recurringAlerts: false` preference | Zero duplicate alerts; disabled preference suppresses recurring notifications |
| TC-31 | Concurrency | Parallel `POST /recurring-transactions/process-due` calls | Per-rule lock ensures exactly 1 transaction created |
| TC-32 | CSRF | Spoofed `Referer` vs valid `Origin` + `X-Requested-With` on `/refresh` & `/logout` | Spoofed requests blocked (`403`); valid origin succeeds |
| FE-01 | Utilities | INR/compact currency formatting | Accurate `₹` and `L`/`Cr` formatting |
| FE-02 | Utilities | User date preference formatting | `YYYY-MM-DD`, `DD/MM/YYYY`, `MM/DD/YYYY` |
| FE-03 | UI | `LandingPage` renders `E_SHAWN PROJECTS` identity | Heading & attribution rendered |
| FE-04 | Routing | `ProtectedRoute` redirects unauthenticated user | Navigates to `/login` |
| FE-05 | Dashboard | KPI, Budget, Stats, and SmartInsights cards | Renders live metrics and insight alerts |
| FE-06 | Forms | `TransactionForm` validation & submit | Emits structured payload on submit |
| FE-07 | Intelligence UI | `HealthScoreCard`, `ExpenseForecastChart`, `UpcomingSubscriptionsCard` | Renders score pillars, methodology toggle, sparse-data guard, and renewals |
| FE-08 | Security & UI | `TransactionDetailModal` receipt URI guard & `Settings` rendering | Blocks `javascript:` URIs cleanly; renders workspace settings |

## 3. Running Tests

```bash
# Run backend integration suite
npm --prefix server test

# Run frontend unit & component suite
npm --prefix client test

# Run production build + all tests from monorepo root
npm run build && npm test
```
