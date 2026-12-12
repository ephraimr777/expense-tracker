import { Activity, Flame, TrendingDown, TrendingUp } from "lucide-react";
import { formatCurrency } from "../../utils/formatters";

export default function QuickAnalyticsCard({ summary = {}, currency = "INR" }) {
  const mom = summary.monthOverMonthExpensePct;
  const highest = summary.highestCategory;

  return (
    <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
      <div className="card flex items-center gap-4">
        <div className="p-3 rounded-xl bg-amber-50 dark:bg-amber-950/50 text-amber-600 dark:text-amber-400 shrink-0">
          <Flame className="w-5 h-5" />
        </div>
        <div className="min-w-0">
          <p className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
            Highest Expense Category
          </p>
          <p className="text-base font-bold text-slate-900 dark:text-white mt-0.5 truncate">
            {highest ? `${highest.name} (${highest.percentage}%)` : "No expenses"}
          </p>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            {highest ? formatCurrency(highest.amount, currency) : "Add an expense to track"}
          </p>
        </div>
      </div>

      <div className="card flex items-center gap-4">
        <div className="p-3 rounded-xl bg-cyan-50 dark:bg-cyan-950/50 text-cyan-600 dark:text-cyan-400 shrink-0">
          <Activity className="w-5 h-5" />
        </div>
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
            Average Daily Spending
          </p>
          <p className="text-base font-bold text-slate-900 dark:text-white mt-0.5">
            {formatCurrency(summary.averageDailySpend || 0, currency)}
          </p>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Based on active month days
          </p>
        </div>
      </div>

      <div className="card flex items-center gap-4">
        <div
          className={`p-3 rounded-xl shrink-0 ${
            mom !== null && mom > 0
              ? "bg-rose-50 dark:bg-rose-950/50 text-rose-600 dark:text-rose-400"
              : "bg-emerald-50 dark:bg-emerald-950/50 text-emerald-600 dark:text-emerald-400"
          }`}
        >
          {mom !== null && mom > 0 ? (
            <TrendingUp className="w-5 h-5" />
          ) : (
            <TrendingDown className="w-5 h-5" />
          )}
        </div>
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
            Month-over-Month Spend
          </p>
          <p className="text-base font-bold text-slate-900 dark:text-white mt-0.5">
            {mom === null ? "First Active Month" : `${mom > 0 ? "+" : ""}${mom}%`}
          </p>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Prev month: {formatCurrency(summary.previousMonthExpenses || 0, currency)}
          </p>
        </div>
      </div>
    </div>
  );
}
