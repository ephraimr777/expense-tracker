import { ArrowDownRight, ArrowUpRight, PiggyBank, ReceiptText } from "lucide-react";
import { formatCurrency } from "../../utils/formatters";

export default function StatsCards({ summary = {}, currency = "INR" }) {
  const items = [
    {
      label: "Monthly Income",
      value: formatCurrency(summary.monthlyIncome, currency),
      sub: `All-time: ${formatCurrency(summary.totalIncome, currency, { decimals: 0 })}`,
      icon: ArrowUpRight,
      accent: "text-emerald-600 dark:text-emerald-400 bg-emerald-50 dark:bg-emerald-950/50",
    },
    {
      label: "Monthly Expenses",
      value: formatCurrency(summary.monthlyExpenses, currency),
      sub: `All-time: ${formatCurrency(summary.totalExpenses, currency, { decimals: 0 })}`,
      icon: ArrowDownRight,
      accent: "text-rose-600 dark:text-rose-400 bg-rose-50 dark:bg-rose-950/50",
    },
    {
      label: "Savings Goals Total",
      value: formatCurrency(summary.totalSavings, currency),
      sub: `Monthly Savings Rate: ${summary.savingsRate ?? 0}%`,
      icon: PiggyBank,
      accent: "text-indigo-600 dark:text-indigo-400 bg-indigo-50 dark:bg-indigo-950/50",
    },
    {
      label: "Total Transactions",
      value: String(summary.totalTransactions ?? 0),
      sub: `This month: ${summary.monthlyTransactionCount ?? 0} entries`,
      icon: ReceiptText,
      accent: "text-cyan-600 dark:text-cyan-400 bg-cyan-50 dark:bg-cyan-950/50",
    },
  ];

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
      {items.map((item) => {
        const Icon = item.icon;
        return (
          <div key={item.label} className="card flex items-start justify-between gap-3">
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
            <div className={`p-2.5 rounded-xl shrink-0 ${item.accent}`}>
              <Icon className="w-5 h-5" />
            </div>
          </div>
        );
      })}
    </div>
  );
}
