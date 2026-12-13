import { useCallback, useEffect, useState } from "react";
import { useAuth } from "../context/AuthContext";
import BudgetUtilizationChart from "../components/charts/BudgetUtilizationChart";
import ExpenseChart from "../components/charts/ExpenseChart";
import ExpenseForecastChart from "../components/charts/ExpenseForecastChart";
import IncomeExpenseChart from "../components/charts/IncomeExpenseChart";
import MonthlyTrendChart from "../components/charts/MonthlyTrendChart";
import SavingsGrowthChart from "../components/charts/SavingsGrowthChart";
import WeeklySpendingChart from "../components/charts/WeeklySpendingChart";
import YearlyOverviewChart from "../components/charts/YearlyOverviewChart";
import ErrorAlert from "../components/common/ErrorAlert";
import { CardSkeleton } from "../components/common/LoadingSkeleton";
import { extractErrorMessage } from "../services/api";
import { dashboardService } from "../services/index";
import { MONTH_OPTIONS, formatCurrency } from "../utils/formatters";

export default function Analytics() {
  const { user } = useAuth();
  const now = new Date();
  const [month, setMonth] = useState(now.getUTCMonth() + 1);
  const [year, setYear] = useState(now.getUTCFullYear());
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const loadAnalytics = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      setData(await dashboardService.getDashboard({ month, year }));
    } catch (err) {
      setError(extractErrorMessage(err, "Unable to load your analytics."));
    } finally {
      setLoading(false);
    }
  }, [month, year]);

  useEffect(() => {
    loadAnalytics();
  }, [loadAnalytics]);

  const summary = data?.summary || {};
  const currency = user?.currency || "INR";
  const yearChoices = [now.getUTCFullYear() - 2, now.getUTCFullYear() - 1, now.getUTCFullYear()];
  const metrics = [
    {
      label: "Total income",
      value: formatCurrency(summary.totalIncome, currency),
      note: `This month ${formatCurrency(summary.monthlyIncome, currency)}`,
      color: "emerald",
    },
    {
      label: "Total expenses",
      value: formatCurrency(summary.totalExpenses, currency),
      note: `This month ${formatCurrency(summary.monthlyExpenses, currency)}`,
      color: "magenta",
    },
    {
      label: "Monthly net",
      value: formatCurrency(summary.monthlyNet, currency),
      note: `${summary.savingsRate ?? 0}% savings rate`,
      color: "violet",
    },
    {
      label: "Transactions",
      value: String(summary.totalTransactions ?? 0),
      note: `${summary.monthlyTransactionCount ?? 0} in selected month`,
      color: "teal",
    },
  ];

  return (
    <div className="page-stack">
      <header className="page-heading">
        <div>
          <span className="page-eyebrow">YOUR FINANCIAL PICTURE</span>
          <h1 className="mt-2">Analytics</h1>
          <p>Trends and breakdowns calculated from your transaction history.</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <label className="sr-only" htmlFor="analytics-month">
            Select month
          </label>
          <select
            id="analytics-month"
            value={month}
            onChange={(event) => setMonth(Number(event.target.value))}
            className="rounded-xl border px-3 py-2 text-sm"
          >
            {MONTH_OPTIONS.map((item) => (
              <option key={item.value} value={item.value}>
                {item.label}
              </option>
            ))}
          </select>
          <label className="sr-only" htmlFor="analytics-year">
            Select year
          </label>
          <select
            id="analytics-year"
            value={year}
            onChange={(event) => setYear(Number(event.target.value))}
            className="rounded-xl border px-3 py-2 text-sm"
          >
            {yearChoices.map((item) => (
              <option key={item} value={item}>
                {item}
              </option>
            ))}
          </select>
        </div>
      </header>

      <ErrorAlert message={error} onRetry={loadAnalytics} />

      {loading && !data ? (
        <CardSkeleton count={4} />
      ) : data ? (
        <>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
            {metrics.map((metric) => (
              <article className="card stat-card" key={metric.label}>
                <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                  {metric.label}
                </p>
                <p className="mt-3 truncate text-2xl font-bold text-slate-100">
                  {metric.value}
                </p>
                <p className={`mt-2 text-xs stat-note--${metric.color}`}>{metric.note}</p>
              </article>
            ))}
          </div>

          <div className="grid grid-cols-1 gap-5 xl:grid-cols-2">
            <IncomeExpenseChart data={data.charts?.incomeVsExpense} currency={currency} />
            <ExpenseChart data={data.charts?.categoryDistribution} currency={currency} />
            <MonthlyTrendChart data={data.charts?.monthlyTrend} currency={currency} />
            <WeeklySpendingChart data={data.charts?.weeklySpending} currency={currency} />
            <BudgetUtilizationChart
              data={data.charts?.budgetUtilizationChart}
              currency={currency}
            />
            <SavingsGrowthChart data={data.charts?.savingsGrowth} currency={currency} />
            <ExpenseForecastChart forecast={data.forecast} currency={currency} />
            <YearlyOverviewChart
              data={data.charts?.yearlyOverview}
              currency={currency}
              year={year}
            />
          </div>
        </>
      ) : null}
    </div>
  );
}
