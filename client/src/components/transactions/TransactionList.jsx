import { Edit3, Eye, Paperclip, Repeat, Trash2 } from "lucide-react";
import { getCategoryIcon } from "../../utils/categoryIcons";
import { formatCurrency, formatDate } from "../../utils/formatters";
import EmptyState from "../common/EmptyState";

export default function TransactionList({
  transactions = [],
  currency = "INR",
  dateFormat = "YYYY-MM-DD",
  onView,
  onEdit,
  onDelete,
  compact = false,
}) {
  if (!transactions.length) {
    return (
      <EmptyState
        title="No transactions match your criteria"
        description="Try adjusting your filters or record a new income or expense transaction."
      />
    );
  }

  return (
    <div className="space-y-3">
      {/* Desktop Table */}
      <div className="hidden md:block overflow-x-auto">
        <table className="w-full text-left border-collapse">
          <thead>
            <tr className="border-b border-slate-200 dark:border-slate-800 text-[11px] font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
              <th className="py-3 pr-4">Transaction</th>
              <th className="py-3 px-3">Category</th>
              <th className="py-3 px-3">Date</th>
              <th className="py-3 px-3">Method</th>
              <th className="py-3 px-3 text-right">Amount</th>
              {!compact ? <th className="py-3 pl-3 text-right">Actions</th> : null}
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 dark:divide-slate-800/70 text-sm">
            {transactions.map((tx) => {
              const Icon = getCategoryIcon(tx.category?.icon);
              const isIncome = tx.type === "income";
              return (
                <tr
                  key={tx._id}
                  className="hover:bg-slate-50/80 dark:hover:bg-slate-800/40 transition"
                >
                  <td className="py-3.5 pr-4">
                    <div className="flex items-center gap-3">
                      <div
                        className="w-9 h-9 rounded-xl flex items-center justify-center shrink-0 text-white"
                        style={{ backgroundColor: tx.category?.color || "#4F46E5" }}
                      >
                        <Icon className="w-4 h-4" />
                      </div>
                      <div className="min-w-0">
                        <div className="flex items-center gap-1.5">
                          <p className="font-semibold text-slate-900 dark:text-white truncate max-w-[240px]">
                            {tx.title}
                          </p>
                          {tx.isRecurringInstance ? (
                            <Repeat
                              className="w-3.5 h-3.5 text-indigo-500 shrink-0"
                              title="Generated from recurring schedule"
                            />
                          ) : null}
                          {tx.receiptUrl ? (
                            <Paperclip
                              className="w-3.5 h-3.5 text-cyan-500 shrink-0"
                              title="Has receipt attachment"
                            />
                          ) : null}
                        </div>
                        {tx.description ? (
                          <p className="text-xs text-slate-500 dark:text-slate-400 truncate max-w-[260px]">
                            {tx.description}
                          </p>
                        ) : null}
                      </div>
                    </div>
                  </td>
                  <td className="py-3.5 px-3">
                    <span className="inline-flex items-center px-2.5 py-1 rounded-lg text-xs font-medium bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300">
                      {tx.category?.name || "Uncategorized"}
                    </span>
                  </td>
                  <td className="py-3.5 px-3 text-xs text-slate-600 dark:text-slate-400 whitespace-nowrap">
                    {formatDate(tx.date, dateFormat)}
                  </td>
                  <td className="py-3.5 px-3 text-xs text-slate-600 dark:text-slate-400">
                    {tx.paymentMethod || "UPI"}
                  </td>
                  <td
                    className={`py-3.5 px-3 text-right font-bold whitespace-nowrap ${
                      isIncome
                        ? "text-emerald-600 dark:text-emerald-400"
                        : "text-rose-600 dark:text-rose-400"
                    }`}
                  >
                    {isIncome ? "+" : "-"}
                    {formatCurrency(tx.amount, currency)}
                  </td>
                  {!compact ? (
                    <td className="py-3.5 pl-3 text-right">
                      <div className="inline-flex items-center gap-1">
                        {onView ? (
                          <button
                            type="button"
                            onClick={() => onView(tx)}
                            aria-label="View transaction details"
                            className="p-2 rounded-lg text-slate-500 hover:text-indigo-600 hover:bg-indigo-50 dark:hover:bg-indigo-950/50"
                          >
                            <Eye className="w-4 h-4" />
                          </button>
                        ) : null}
                        {onEdit ? (
                          <button
                            type="button"
                            onClick={() => onEdit(tx)}
                            aria-label="Edit transaction"
                            className="p-2 rounded-lg text-slate-500 hover:text-amber-600 hover:bg-amber-50 dark:hover:bg-amber-950/50"
                          >
                            <Edit3 className="w-4 h-4" />
                          </button>
                        ) : null}
                        {onDelete ? (
                          <button
                            type="button"
                            onClick={() => onDelete(tx)}
                            aria-label="Delete transaction"
                            className="p-2 rounded-lg text-slate-500 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/50"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        ) : null}
                      </div>
                    </td>
                  ) : null}
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {/* Mobile Cards */}
      <div className="md:hidden space-y-2.5">
        {transactions.map((tx) => {
          const Icon = getCategoryIcon(tx.category?.icon);
          const isIncome = tx.type === "income";
          return (
            <div
              key={tx._id}
              className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 flex flex-col gap-3"
            >
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-center gap-3 min-w-0">
                  <div
                    className="w-10 h-10 rounded-xl flex items-center justify-center shrink-0 text-white"
                    style={{ backgroundColor: tx.category?.color || "#4F46E5" }}
                  >
                    <Icon className="w-4 h-4" />
                  </div>
                  <div className="min-w-0">
                    <p className="font-semibold text-sm text-slate-900 dark:text-white truncate">
                      {tx.title}
                    </p>
                    <p className="text-xs text-slate-500 dark:text-slate-400">
                      {tx.category?.name || "Uncategorized"} · {formatDate(tx.date, dateFormat)}
                    </p>
                  </div>
                </div>
                <span
                  className={`text-sm font-bold whitespace-nowrap ${
                    isIncome
                      ? "text-emerald-600 dark:text-emerald-400"
                      : "text-rose-600 dark:text-rose-400"
                  }`}
                >
                  {isIncome ? "+" : "-"}
                  {formatCurrency(tx.amount, currency)}
                </span>
              </div>

              {!compact ? (
                <div className="flex items-center justify-between pt-2 border-t border-slate-100 dark:border-slate-800 text-xs">
                  <span className="text-slate-500 dark:text-slate-400">
                    {tx.paymentMethod || "UPI"}
                  </span>
                  <div className="flex items-center gap-2">
                    {onView ? (
                      <button
                        type="button"
                        onClick={() => onView(tx)}
                        className="text-indigo-600 dark:text-indigo-400 font-semibold"
                      >
                        Details
                      </button>
                    ) : null}
                    {onEdit ? (
                      <button
                        type="button"
                        onClick={() => onEdit(tx)}
                        className="text-amber-600 dark:text-amber-400 font-semibold"
                      >
                        Edit
                      </button>
                    ) : null}
                    {onDelete ? (
                      <button
                        type="button"
                        onClick={() => onDelete(tx)}
                        className="text-rose-600 dark:text-rose-400 font-semibold"
                      >
                        Delete
                      </button>
                    ) : null}
                  </div>
                </div>
              ) : null}
            </div>
          );
        })}
      </div>
    </div>
  );
}
