# REST API Documentation — Smart Expense Tracker

Base URL (local): `http://localhost:5000/api`  
All protected endpoints require `Authorization: Bearer <accessToken>`. User identity is derived exclusively from the verified JWT (`req.user.id`).

## 1. System Health
- `GET /api/health` — Returns `{ status: "ok", database: "connected", timestamp }`.

## 2. Authentication (`/api/auth`)
- `POST /api/auth/register` — `{ name, email, password, currency?, loadDemo? }` → `201` `{ accessToken, user }` + HTTP-only `refreshToken` cookie.
- `POST /api/auth/login` — `{ email, password }` → `200` `{ accessToken, user }` + HTTP-only cookie.
- `POST /api/auth/refresh` — Reads HTTP-only `refreshToken` cookie, rotates hash, returns `{ accessToken, user }`.
- `POST /api/auth/logout` — Clears refresh hash in MongoDB and expires cookie.
- `POST /api/auth/forgot-password` — `{ email }` → issues 30-minute reset token.
- `POST /api/auth/reset-password` — `{ token, password }` → resets password and invalidates sessions.
- `POST /api/auth/change-password` (Protected) — `{ currentPassword, newPassword }`.
- `GET /api/auth/me` (Protected) — Returns safe authenticated user profile.

## 3. User Profile & Settings (`/api/users`)
- `GET /api/users/profile` — Fetch profile & preferences.
- `PUT /api/users/profile` — Update `{ name, currency, dateFormat, theme, notificationPreferences }`.
- `POST /api/users/avatar` — Multipart `avatar` upload (`jpeg/png/webp`, max 5MB).
- `POST /api/users/demo-data` — Seeds sample 6-month INR dataset if user has zero transactions.
- `DELETE /api/users/account` — Permanently deletes user and cascades across all 7 owned collections.

## 4. Transactions (`/api/transactions`)
- `GET /api/transactions` — Query params: `search`, `type`, `category`, `paymentMethod`, `startDate`, `endDate`, `month`, `year`, `minAmount`, `maxAmount`, `sortBy`, `sortOrder`, `page`, `limit`. Returns `{ data, pagination, totals }`.
- `GET /api/transactions/:id` — Single transaction detail (owner-scoped).
- `POST /api/transactions` — JSON or `multipart/form-data` (`receipt` file optional). Re-evaluates budget alerts.
- `PUT /api/transactions/:id` — Updates fields and optional receipt.
- `DELETE /api/transactions/:id` — Deletes owned transaction (`404` if missing or unauthorized).

## 5. Categories (`/api/categories`)
- `GET /api/categories` — Lists user categories with `transactionCount` & `totalVolume`.
- `POST /api/categories` — `{ name, type, color, icon }`.
- `PUT /api/categories/:id` — Updates name, color, icon.
- `DELETE /api/categories/:id` — Returns `409 Conflict` if referenced by existing transactions or recurring schedules.

## 6. Budgets (`/api/budgets`)
- `GET /api/budgets?month=&year=` — Returns enriched budgets (`spent`, `remaining`, `utilization`, `status`) + 6-month `history`.
- `POST /api/budgets` — Upserts `{ month, year, scope, category, amount, alertThreshold, notes }`.
- `PUT /api/budgets/:id` — Updates limit/threshold.
- `DELETE /api/budgets/:id` — Removes budget.

## 7. Savings Goals (`/api/savings-goals`)
- `GET /api/savings-goals` — Lists goals with `remaining`, `percentage`, and `contributions` array.
- `POST /api/savings-goals` — Creates goal.
- `PUT /api/savings-goals/:id` — Updates goal fields.
- `POST /api/savings-goals/:id/contribute` — `{ amount, date?, note? }` increments `currentAmount`, auto-completes at 100%, and emits notification.
- `DELETE /api/savings-goals/:id` — Deletes goal and child contributions.

## 8. Recurring Transactions (`/api/recurring-transactions`)
- `GET /api/recurring-transactions` — Lists recurring schedules.
- `POST /api/recurring-transactions` — Creates schedule (`daily | weekly | monthly | yearly`).
- `POST /api/recurring-transactions/process-due` — Immediately materializes any due schedules for the user.
- `PUT /api/recurring-transactions/:id` — Updates schedule.
- `PATCH /api/recurring-transactions/:id/toggle` — Pauses or resumes schedule.
- `DELETE /api/recurring-transactions/:id` — Deletes schedule.

## 9. Notifications (`/api/notifications`)
- `GET /api/notifications?unreadOnly=true|false` — Lists alerts + `unreadCount`.
- `PATCH /api/notifications/read-all` — Marks all user notifications read.
- `PATCH /api/notifications/:id/read` — Marks single notification read.
- `DELETE /api/notifications/:id` — Deletes notification.

## 10. Dashboard & Reports (`/api/dashboard`, `/api/reports`)
- `GET /api/dashboard?month=&year=` — Returns `{ period, summary, charts, recentTransactions, insights }`.
- `GET /api/reports?reportType=&month=&year=&startDate=&endDate=` — Returns compiled financial statement data.
- `GET /api/reports/export/csv` — Streams sanitized RFC-4180 CSV attachment.
