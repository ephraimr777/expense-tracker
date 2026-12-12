# Database Design — MongoDB & Mongoose Schema Specification

## 1. Entity Relationship Diagram

```mermaid
erDiagram
  USER ||--o{ CATEGORY : owns
  USER ||--o{ TRANSACTION : records
  USER ||--o{ BUDGET : configures
  USER ||--o{ SAVINGS_GOAL : sets
  USER ||--o{ SAVINGS_CONTRIBUTION : logs
  USER ||--o{ RECURRING_TRANSACTION : schedules
  USER ||--o{ NOTIFICATION : receives
  USER ||--o{ CHALLENGE : participates
  USER ||--o{ ASSISTANT_MESSAGE : chats

  CATEGORY ||--o{ TRANSACTION : classifies
  CATEGORY ||--o{ BUDGET : scopes
  CATEGORY ||--o{ RECURRING_TRANSACTION : classifies
  CATEGORY ||--o{ CHALLENGE : constrains
  SAVINGS_GOAL ||--o{ SAVINGS_CONTRIBUTION : accumulates
  RECURRING_TRANSACTION ||--o{ TRANSACTION : generates
```

## 2. Collections & Indexing Strategy (10 Mongoose Models)

1. **`users`**:
   - Core fields: `name`, `email` (unique lowercase), `password` (`select: false`, bcryptjs salt 12), `avatarUrl`, `currency` (`INR | USD | EUR | GBP`), `dateFormat`, `theme` (`light | dark`), `notificationPreferences` (`budgetAlerts`, `goalAlerts`, `recurringAlerts`, `emailNotifications`), `refreshTokenHash`, `passwordResetTokenHash`, `passwordResetExpires`.
2. **`categories`**:
   - Fields: `user` (ObjectId ref), `name`, `type` (`income | expense`), `color` (hex), `icon`, `isDefault`.
   - Index: Compound unique `{ user: 1, name: 1, type: 1 }`.
   - Integrity: Deletion is blocked (`409 Conflict`) if referenced by `Transaction`, `RecurringTransaction`, `Budget`, or `Challenge`.
3. **`transactions`**:
   - Fields: `user`, `title`, `amount` (strictly `>= 0.01`), `type` (`income | expense`), `category` (ObjectId ref), `description`, `date`, `paymentMethod`, `receiptUrl`, `receiptHash` (SHA-256 for duplicate prevention), `notes`, `isRecurringInstance`, `recurringId`.
   - Indexes: `{ user: 1, date: -1 }`, `{ user: 1, type: 1, date: -1 }`, `{ user: 1, category: 1, date: -1 }`, `{ user: 1, receiptHash: 1 }` (`sparse: true`).
4. **`budgets`**:
   - Fields: `user`, `month` (1–12), `year`, `scope` (`overall | category`), `category` (nullable ObjectId), `amount`, `alertThreshold` (default 80), `notes`.
   - Index: Compound unique `{ user: 1, year: 1, month: 1, scope: 1, category: 1 }`.
5. **`savingsgoals` & `savingscontributions`**:
   - Goals: `user`, `title`, `targetAmount`, `currentAmount`, `targetDate`, `color`, `icon`, `status` (`active | completed`), `notes`.
   - Contributions: `user`, `goal` (ObjectId ref), `amount`, `date`, `note`.
6. **`recurringtransactions`** (also backs tracked Subscriptions):
   - Fields: `user`, `title`, `amount`, `type`, `category`, `paymentMethod`, `frequency` (`daily | weekly | monthly | yearly`), `startDate`, `endDate`, `nextExecutionDate`, `lastExecutedAt`, `isActive`, `isSubscription`, `provider`, `lastRenewalAlertForDate`, `executionCount`, `executionHistory`.
   - Index: `{ user: 1, isActive: 1, nextExecutionDate: 1 }`.
7. **`notifications`**:
   - Fields: `user`, `type` (`budget_warning | budget_exceeded | goal_completed | recurring_generated | subscription_renewal | challenge_completed | account_activity`), `title`, `message`, `isRead`, `dedupeKey`, `metadata`.
   - Indexes: `{ user: 1, isRead: 1, createdAt: -1 }`, unique partial index `{ user: 1, dedupeKey: 1 }` (`partialFilterExpression: { dedupeKey: { $type: "string" } }`).
8. **`challenges`**:
   - Fields: `user`, `title`, `description`, `type` (`weekly_savings | monthly_spending_limit | savings_milestone`), `targetAmount`, `currentProgress`, `category` (nullable ObjectId), `startDate`, `endDate`, `status` (`active | completed | failed`), `badgeName`, `badgeIcon`, `completedAt`.
   - Index: `{ user: 1, status: 1, endDate: 1 }`.
9. **`assistantmessages`**:
   - Fields: `user`, `role` (`user | assistant`), `content`, `engine` (`gemini | openai | analytical | user`).
   - Index: `{ user: 1, createdAt: 1 }`.
