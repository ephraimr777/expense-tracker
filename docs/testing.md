# Testing & Quality Assurance — Smart Expense Tracker

## 1. Automated Test Stack

- **Backend Integration Tests (`server/tests/api.test.js`)**:
  - **Framework**: Vitest + Supertest + `mongodb-memory-server` (in-memory MongoDB replica/instance requiring zero external database daemon during CI).
  - **Scope**: End-to-end HTTP request lifecycle through Express middleware, Zod validation, JWT Bearer authentication, HTTP-only cookie refresh rotation, Mongoose persistence, aggregation pipelines, and cross-user isolation.
- **Frontend Component & Utility Tests (`client/src/__tests__/app.test.jsx`)**:
  - **Framework**: Vitest + React Testing Library + `@testing-library/jest-dom` + `jsdom`.
  - **Scope**: Currency/date formatters, protected route guard redirection, landing page identity, KPI/Insight cards, and TransactionForm validation & submission.

## 2. Test Case Matrix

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
| FE-01 | Utilities | INR/compact currency formatting | Accurate `₹` and `L`/`Cr` formatting |
| FE-02 | Utilities | User date preference formatting | `YYYY-MM-DD`, `DD/MM/YYYY`, `MM/DD/YYYY` |
| FE-03 | UI | `LandingPage` renders `E_SHAWN PROJECTS` identity | Heading & attribution rendered |
| FE-04 | Routing | `ProtectedRoute` redirects unauthenticated user | Navigates to `/login` |
| FE-05 | Dashboard | KPI, Budget, Stats, and SmartInsights cards | Renders live metrics and insight alerts |
| FE-06 | Forms | `TransactionForm` validation & submit | Emits structured payload on submit |

## 3. Running Tests

```bash
# Run backend integration suite
npm --prefix server test

# Run frontend unit & component suite
npm --prefix client test

# Run both from monorepo root
npm test
```
