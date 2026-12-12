import { CalendarClock, CreditCard } from "lucide-react";
import { Link } from "react-router-dom";
import { formatCurrency, formatDate } from "../../utils/formatters";

export default function UpcomingSubscriptionsCard({
  subscriptionsOverview,
  currency = "INR",
  dateFormat = "YYYY-MM-DD",
}) {
  if (!subscriptionsOverview) return null;

  const { summary, subscriptions = [], upcomingRenewals = [] } = subscriptionsOverview;
  const previewList = upcomingRenewals.length > 0 ? upcomingRenewals : subscriptions.slice(0, 3);

  return (
    <div className="card space-y-4">
      <div className="flex items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <div className="p-2 rounded-xl bg-indigo-100 dark:bg-indigo-950/60 text-indigo-600 dark:text-indigo-400">
            <CreditCard className="w-5 h-5" />
          </div>
          <div>
            <h3 className="text-base font-bold text-slate-900 dark:text-white">
              Subscriptions & Renewals
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              {summary?.activeCount || 0} active · {formatCurrency(summary?.monthlyTotal || 0, currency)}/mo (
              {formatCurrency(summary?.annualTotal || 0, currency)}/yr)
            </p>
          </div>
        </div>
        <Link
          to="/subscriptions"
          className="text-xs font-semibold text-indigo-600 dark:text-indigo-400 hover:underline shrink-0"
        >
          Manage →
        </Link>
      </div>

      {!previewList.length ? (
        <p className="text-xs text-slate-500 dark:text-slate-400 py-2">
          No recurring subscriptions tracked yet. Add subscriptions to monitor monthly/annual cost and renewal alerts.
        </p>
      ) : (
        <div className="space-y-2.5">
          {previewList.slice(0, 4).map((sub) => (
            <div
              key={sub._id}
              className="flex items-center justify-between gap-3 p-3 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200/60 dark:border-slate-700/60"
            >
              <div className="min-w-0">
                <p className="text-sm font-semibold text-slate-900 dark:text-white truncate">
                  {sub.title}
                </p>
                <p className="text-[11px] text-slate-500 dark:text-slate-400 flex items-center gap-1 mt-0.5">
                  <CalendarClock className="w-3 h-3" />
                  Renews {formatDate(sub.nextExecutionDate, dateFormat)} · {sub.frequency}
                </p>
              </div>
              <div className="text-right shrink-0">
                <p className="text-sm font-bold text-slate-900 dark:text-white">
                  {formatCurrency(sub.amount, currency)}
                </p>
                {sub.dueSoon ? (
                  <span className="inline-block text-[10px] font-semibold px-2 py-0.5 rounded-full bg-amber-100 text-amber-700 dark:bg-amber-950/60 dark:text-amber-300">
                    Due in {Math.max(0, sub.daysUntilRenewal)}d
                  </span>
                ) : null}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
