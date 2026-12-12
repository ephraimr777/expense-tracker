import { AlertTriangle, CheckCircle2, Gauge } from "lucide-react";
import { Link } from "react-router-dom";
import { formatCurrency } from "../../utils/formatters";

export default function BudgetCard({ summary = {}, currency = "INR" }) {
  const limit = summary.monthlyBudget || 0;
  const spent = summary.monthlyExpenses || 0;
  const remaining = summary.budgetRemaining || 0;
  const pct = summary.budgetUtilization || 0;

  const isExceeded = limit > 0 && spent > limit;
  const isWarning = limit > 0 && !isExceeded && pct >= 80;

  const barColor = isExceeded
    ? "bg-rose-500"
    : isWarning
    ? "bg-amber-500"
    : "bg-emerald-500";

  return (
    <div className="card flex flex-col justify-between">
      <div className="flex items-start justify-between gap-3">
        <div>
          <span className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
            <Gauge className="w-4 h-4 text-indigo-600 dark:text-indigo-400" />
            Monthly Budget Utilization
          </span>
          <h3 className="text-2xl font-bold text-slate-900 dark:text-white mt-2">
            {limit > 0 ? formatCurrency(limit, currency) : "No Budget Set"}
          </h3>
        </div>
        <Link
          to="/budgets"
          className="text-xs font-semibold text-indigo-600 dark:text-indigo-400 hover:underline"
        >
          Manage
        </Link>
      </div>

      {limit > 0 ? (
        <div className="mt-5 space-y-3">
          <div className="flex items-center justify-between text-xs font-semibold">
            <span className="text-slate-600 dark:text-slate-300">
              Spent: {formatCurrency(spent, currency)}
            </span>
            <span
              className={
                isExceeded
                  ? "text-rose-600 dark:text-rose-400"
                  : isWarning
                  ? "text-amber-600 dark:text-amber-400"
                  : "text-emerald-600 dark:text-emerald-400"
              }
            >
              {pct}% used
            </span>
          </div>

          <div className="h-3 w-full rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
            <div
              className={`h-full rounded-full transition-all duration-500 ${barColor}`}
              style={{ width: `${Math.min(100, pct)}%` }}
            />
          </div>

          <div className="flex items-center justify-between text-xs pt-1">
            <span className="inline-flex items-center gap-1.5 font-medium text-slate-600 dark:text-slate-300">
              {isExceeded ? (
                <>
                  <AlertTriangle className="w-4 h-4 text-rose-500" />
                  Exceeded by {formatCurrency(Math.abs(remaining), currency)}
                </>
              ) : (
                <>
                  <CheckCircle2 className="w-4 h-4 text-emerald-500" />
                  Remaining: {formatCurrency(remaining, currency)}
                </>
              )}
            </span>
          </div>
        </div>
      ) : (
        <div className="mt-5 p-4 rounded-xl bg-slate-50 dark:bg-slate-800/60 text-xs text-slate-600 dark:text-slate-300 flex items-center justify-between gap-3">
          <span>Set a monthly budget ceiling to unlock automatic 80% &amp; 100% alerts.</span>
          <Link
            to="/budgets"
            className="px-3 py-1.5 rounded-lg bg-indigo-600 text-white font-semibold shrink-0"
          >
            Set Budget
          </Link>
        </div>
      )}
    </div>
  );
}
