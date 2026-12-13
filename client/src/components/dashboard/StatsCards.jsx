import { ArrowDownRight, ArrowUpRight, ReceiptText, Wallet } from "lucide-react";
import { formatCurrency } from "../../utils/formatters";

export default function StatsCards({ summary = {}, currency = "INR" }) {
  const items = [
    {
      label: "Total income",
      value: formatCurrency(summary.totalIncome, currency),
      sub: `This month: ${formatCurrency(summary.monthlyIncome, currency)}`,
      icon: ArrowUpRight,
      accent: "emerald",
    },
    {
      label: "Total expenses",
      value: formatCurrency(summary.totalExpenses, currency),
      sub: `This month: ${formatCurrency(summary.monthlyExpenses, currency)}`,
      icon: ArrowDownRight,
      accent: "rose",
    },
    {
      label: "Monthly savings",
      value: formatCurrency(summary.monthlyNet, currency),
      sub: `Savings rate: ${summary.savingsRate ?? 0}%`,
      icon: Wallet,
      accent: "violet",
    },
    {
      label: "Total Transactions",
      value: String(summary.totalTransactions ?? 0),
      sub: `This month: ${summary.monthlyTransactionCount ?? 0} entries`,
      icon: ReceiptText,
      accent: "teal",
    },
  ];

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
      {items.map((item) => {
        const Icon = item.icon;
        return (
          <div key={item.label} className="card stat-card flex items-start justify-between gap-3">
            <div className="min-w-0">
              <p className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                {item.label}
              </p>
              <p className="text-xl sm:text-2xl font-bold text-slate-900 dark:text-white mt-1.5 truncate">
                {item.value}
              </p>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 truncate">
                {item.sub}
              </p>
            </div>
            <div className={`stat-icon stat-icon--${item.accent}`}>
              <Icon className="w-5 h-5" />
            </div>
          </div>
        );
      })}
    </div>
  );
}
