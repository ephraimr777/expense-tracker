# REST API Documentation — Smart Expense Tracker

Base URL (local): `http://localhost:5000/api`  
All protected endpoints require `Authorization: Bearer <accessToken>`. User identity is derived exclusively from the verified JWT (`req.user.id`).  
Cookie-authenticated endpoints (`/api/auth/refresh`, `/api/auth/logout`) additionally require `verifyCookieCsrf` (`Origin` / `Referer` allowlist + `X-Requested-With: XMLHttpRequest`).

## 1. System Health
- `GET /api/health` — Returns `{ success: true, status: "ok", service: "smart-expense-tracker-api", database: "connected" | ..., timestamp }`.

## 2. Authentication (`/api/auth`)
- `POST /api/auth/register` — `{ name, email, password, currency?, loadDemo? }` → `201` `{ accessToken, user }` + HTTP-only `refreshToken` cookie.
- `POST /api/auth/login` — `{ email, password }` → `200` `{ accessToken, user }` + HTTP-only `refreshToken` cookie.
- `POST /api/auth/refresh` (CSRF-protected) — Reads HTTP-only `refreshToken` cookie, rotates hash, returns `{ accessToken, user }`.
- `POST /api/auth/logout` (CSRF-protected) — Clears refresh hash in MongoDB and expires cookie.
- `POST /api/auth/forgot-password` — `{ email }` → issues 30-minute reset token.
- `POST /api/auth/reset-password` — `{ token, password }` → resets password and invalidates sessions.
- `POST /api/auth/change-password` (Protected) — `{ currentPassword, newPassword }`.
- `GET /api/auth/me` (Protected) — Returns safe authenticated user profile.

## 3. User Profile & Settings (`/api/users`)
- `GET /api/users/profile` — Fetch profile & preferences.
- `PUT /api/users/profile` — Update `{ name, currency, dateFormat, theme, notificationPreferences }`.
- `POST /api/users/avatar` — Multipart `avatar` upload (`jpeg/png/webp`, max 5MB).
- `POST /api/users/demo-data` — Seeds sample 6-month INR dataset if user has zero transactions.
- `DELETE /api/users/account` — Permanently deletes user and cascades across all 9 owned collections (`Transaction`, `Category`, `Budget`, `SavingsGoal`, `SavingsContribution`, `RecurringTransaction`, `Notification`, `Challenge`, `AssistantMessage`).

## 4. Transactions (`/api/transactions`)
- `GET /api/transactions` — Query params: `search`, `type`, `category`, `paymentMethod`, `startDate`, `endDate`, `month`, `year`, `minAmount`, `maxAmount`, `sortBy`, `sortOrder`, `page`, `limit`. Returns `{ data, pagination, totals }`.
- `POST /api/transactions/scan-receipt` — Multipart `receipt` upload (`jpeg/png/webp/pdf`, max 5MB). Extracts merchant, amount, date, payment method, and category via OCR/Vision, computes SHA-256 `receiptHash`, and checks for potential duplicate transactions.
- `GET /api/transactions/:id` — Single transaction detail (owner-scoped).
- `POST /api/transactions` — JSON or `multipart/form-data` (`receipt` file optional). Supports `receiptHash` and `allowDuplicate` (returns `409 Conflict` when duplicate detected unless overridden). Re-evaluates budget alerts.
- `PUT /api/transactions/:id` — Updates fields and optional receipt (refreshes `receiptHash` on file replacement and re-evaluates budget alerts across old/new months).
- `DELETE /api/transactions/:id` — Deletes owned transaction (`404` if missing or unauthorized).

## 5. Categories (`/api/categories`)
- `GET /api/categories` — Lists user categories with `transactionCount` & `totalVolume`.
- `POST /api/categories` — `{ name, type, color, icon }`.
- `PUT /api/categories/:id` — Updates name, color, icon.
- `DELETE /api/categories/:id` — Returns `409 Conflict` if referenced by any `Transaction`, `RecurringTransaction`, `Budget`, or `Challenge`.

## 6. Budgets (`/api/budgets`)
- `GET /api/budgets?month=&year=` — Validates `month` (1–12) and `year` (2000–2100); returns enriched budgets (`spent`, `remaining`, `utilization`, `status`) + 6-month `history`.
- `POST /api/budgets` — Upserts `{ month, year, scope, category, amount, alertThreshold, notes }`.
- `PUT /api/budgets/:id` — Updates limit/threshold and returns enriched budget metrics (`spent`, `remaining`, `utilization`, `status`).
- `DELETE /api/budgets/:id` — Removes budget.

## 7. Savings Goals (`/api/savings-goals`)
- `GET /api/savings-goals` — Lists goals with `remaining`, `percentage`, and `contributions` array.
- `POST /api/savings-goals` — Creates goal (returns initial allocation inside `contributions` when `currentAmount > 0`).
- `PUT /api/savings-goals/:id` — Updates goal fields and returns `contributions`.
- `POST /api/savings-goals/:id/contribute` — `{ amount, date?, note? }` increments `currentAmount`, auto-completes at 100%, and emits a deduplicated notification if `goalAlerts` is enabled.
- `DELETE /api/savings-goals/:id` — Deletes goal and child contributions.

## 8. Recurring Transactions (`/api/recurring-transactions`)
- `GET /api/recurring-transactions` — Lists recurring schedules.
- `POST /api/recurring-transactions` — Creates schedule (`daily | weekly | monthly | yearly`).
- `POST /api/recurring-transactions/process-due` — Immediately materializes due schedules with per-rule concurrency lock protection.
- `PUT /api/recurring-transactions/:id` — Updates schedule.
- `PATCH /api/recurring-transactions/:id/toggle` — Pauses or resumes schedule.
- `DELETE /api/recurring-transactions/:id` — Deletes schedule.

## 9. Notifications (`/api/notifications`)
- `GET /api/notifications?unreadOnly=true|false` — Lists alerts + `unreadCount`.
- `PATCH /api/notifications/read-all` — Marks all user notifications read.
- `PATCH /api/notifications/:id/read` — Marks single notification read.
- `DELETE /api/notifications/:id` — Deletes notification.

## 10. Dashboard & Reports (`/api/dashboard`, `/api/reports`)
- `GET /api/dashboard?month=&year=` — Validates period query (`400` on invalid bounds) and returns `{ period, summary, charts, recentTransactions, insights, healthScore, forecast, subscriptionsOverview, challengesOverview }`.
- `GET /api/reports?reportType=&month=&year=&startDate=&endDate=` — Validates period/date bounds and returns compiled financial statement data.
- `GET /api/reports/export/csv` — Streams sanitized RFC-4180 CSV attachment with formula-injection protection.

## 11. AI Financial Assistant (`/api/assistant`)
- `GET /api/assistant/history` — Returns persisted conversation turns (`messages`), `llmConfigured`, and `activeEngine` (`gemini | openai | analytical`).
- `POST /api/assistant/chat` — `{ message }` evaluates the user's real MongoDB financial snapshot and stores both user & assistant messages.
- `DELETE /api/assistant/history` — Clears persisted conversation messages for the authenticated user.

## 12. Advanced Analytics (`/api/analytics`)
- `GET /api/analytics/forecast?month=&year=` — Validates period query and returns historical vs predicted spending, next-month forecast, confidence score, and limitations (`sufficientData: false, predictedNextMonth: null` if `< 2` months exist).
- `GET /api/analytics/health-score?month=&year=` — Validates period query and returns transparent 0–100 score across 4 weighted pillars.

## 13. Subscription Manager (`/api/subscriptions`)
- `GET /api/subscriptions` — Returns tracked subscriptions, monthly/annual cost totals, upcoming renewals (`<= 14 days`), detected repeating-payment candidates, and emits deduplicated renewal alerts (`<= 3 days`) when `recurringAlerts` is enabled.
- `POST /api/subscriptions` — Creates a tracked expense subscription rule.
- `PATCH /api/subscriptions/:id/toggle` — Pauses or resumes a subscription.
- `DELETE /api/subscriptions/:id` — Deletes subscription.

## 14. Financial Challenges & Badges (`/api/challenges`)
- `GET /api/challenges` — Syncs real transaction/goal progress, transitions completed/failed states, emits deduplicated completion alerts, and returns challenges, earned `badges`, and `summary`.
- `GET /api/challenges/presets` — Returns ready-to-launch challenge templates.
- `POST /api/challenges` — Creates a `weekly_savings`, `monthly_spending_limit`, or `savings_milestone` challenge.
- `DELETE /api/challenges/:id` — Deletes challenge.
