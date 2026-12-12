import { Bot, Database, Plus, Trophy } from "lucide-react";
import { useCallback, useEffect, useState } from "react";
import toast from "react-hot-toast";
import { Link } from "react-router-dom";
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
import Modal from "../components/common/Modal";
import BalanceCard from "../components/dashboard/BalanceCard";
import BudgetCard from "../components/dashboard/BudgetCard";
import HealthScoreCard from "../components/dashboard/HealthScoreCard";
import QuickAnalyticsCard from "../components/dashboard/QuickAnalyticsCard";
import SmartInsightsCard from "../components/dashboard/SmartInsightsCard";
import StatsCards from "../components/dashboard/StatsCards";
import UpcomingSubscriptionsCard from "../components/dashboard/UpcomingSubscriptionsCard";
import TransactionForm from "../components/transactions/TransactionForm";
import TransactionList from "../components/transactions/TransactionList";
import { useAuth } from "../context/AuthContext";
import { extractErrorMessage } from "../services/api";
import {
  categoryService,
  dashboardService,
  transactionService,
  userService,
} from "../services/index";
import { MONTH_OPTIONS } from "../utils/formatters";

export default function Dashboard() {
  const { user } = useAuth();
  const now = new Date();
  const [month, setMonth] = useState(now.getUTCMonth() + 1);
  const [year, setYear] = useState(now.getUTCFullYear());

  const [data, setData] = useState(null);
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [showAddModal, setShowAddModal] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [seeding, setSeeding] = useState(false);

  const loadDashboard = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const [dash, cats] = await Promise.all([
        dashboardService.getDashboard({ month, year }),
        categoryService.list(),
      ]);
      setData(dash);
      setCategories(cats);
    } catch (err) {
      setError(extractErrorMessage(err, "Unable to load dashboard analytics."));
    } finally {
      setLoading(false);
    }
  }, [month, year]);

  useEffect(() => {
    loadDashboard();
  }, [loadDashboard]);

  const handleQuickCreate = async (payload, file) => {
    setSubmitting(true);
    try {
      await transactionService.create(payload, file);
      toast.success("Transaction added");
      setShowAddModal(false);
      await loadDashboard();
    } catch (err) {
      toast.error(extractErrorMessage(err, "Failed to save transaction."));
    } finally {
      setSubmitting(false);
    }
  };

  const handleLoadSampleData = async () => {
    setSeeding(true);
    try {
      const res = await userService.loadDemoData();
      toast.success(res.message);
      await loadDashboard();
    } catch (err) {
      toast.error(extractErrorMessage(err, "Failed to load sample dataset."));
    } finally {
      setSeeding(false);
    }
  };

  const currency = user?.currency || "INR";
  const dateFormat = user?.dateFormat || "YYYY-MM-DD";
  const currentYear = now.getUTCFullYear();
  const yearChoices = [currentYear - 2, currentYear - 1, currentYear, currentYear + 1];

  return (
    <div className="space-y-6">
      {/* Page Header & Period Filter */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold text-slate-900 dark:text-white">
            Financial Dashboard
          </h1>
          <p className="text-sm text-slate-500 dark:text-slate-400">
            Real-time overview of balances, budgets, savings, and spending insights
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <select
            value={month}
            onChange={(e) => setMonth(Number(e.target.value))}
            aria-label="Select month"
            className="px-3.5 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-sm font-medium"
          >
            {MONTH_OPTIONS.map((m) => (
              <option key={m.value} value={m.value}>
                {m.label}
              </option>
            ))}
          </select>

          <select
            value={year}
            onChange={(e) => setYear(Number(e.target.value))}
            aria-label="Select year"
            className="px-3.5 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-sm font-medium"
          >
            {yearChoices.map((y) => (
              <option key={y} value={y}>
                {y}
              </option>
            ))}
          </select>

          <button
            type="button"
            onClick={() => setShowAddModal(true)}
            className="btn px-4 py-2 bg-gradient-to-r from-indigo-600 to-cyan-600 hover:from-indigo-700 hover:to-cyan-700 text-white text-sm shadow-sm"
          >
            <Plus className="w-4 h-4" />
            Add Transaction
          </button>
        </div>
      </div>

      <ErrorAlert message={error} onRetry={loadDashboard} />

      {loading && !data ? (
        <CardSkeleton count={4} />
      ) : data ? (
        <>
          {data.summary?.totalTransactions === 0 ? (
            <div className="p-4 rounded-2xl bg-indigo-50 dark:bg-indigo-950/40 border border-indigo-200 dark:border-indigo-900 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <Database className="w-5 h-5 text-indigo-600 dark:text-indigo-400 shrink-0" />
                <p className="text-xs sm:text-sm text-indigo-900 dark:text-indigo-200">
                  Your workspace is currently empty. Add a transaction or load a 6-month
                  sample dataset to explore all 7 analytics charts.
                </p>
              </div>
              <button
                type="button"
                onClick={handleLoadSampleData}
                disabled={seeding}
                className="px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold shrink-0 disabled:opacity-60"
              >
                {seeding ? "Loading Sample Data..." : "Load Sample Data"}
              </button>
            </div>
          ) : null}

          {/* Hero Balance & Monthly Budget Cards */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
            <div className="lg:col-span-7">
              <BalanceCard summary={data.summary} currency={currency} />
            </div>
            <div className="lg:col-span-5">
              <BudgetCard summary={data.summary} currency={currency} />
            </div>
          </div>

          {/* 4 KPI Cards */}
          <StatsCards summary={data.summary} currency={currency} />

          {/* Quick Analytics Strip */}
          <QuickAnalyticsCard summary={data.summary} currency={currency} />

          {/* Financial Health Score */}
          <HealthScoreCard healthScore={data.healthScore} />

          {/* Smart Financial Insights & AI Assistant Entry */}
          <div className="space-y-3">
            <SmartInsightsCard insights={data.insights} />
            <div className="card py-3.5 px-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-gradient-to-r from-indigo-50/80 to-cyan-50/80 dark:from-indigo-950/30 dark:to-cyan-950/30 border-indigo-200/70 dark:border-indigo-900/70">
              <div className="flex items-center gap-3">
                <div className="p-2 rounded-xl bg-indigo-600 text-white shrink-0">
                  <Bot className="w-4 h-4" />
                </div>
                <p className="text-xs sm:text-sm text-slate-700 dark:text-slate-200">
                  Want tailored answers about your spending patterns, monthly surplus, or savings goals?
                </p>
              </div>
              <Link
                to="/assistant"
                className="px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold shrink-0 text-center"
              >
                Ask AI Assistant →
              </Link>
            </div>
          </div>

          {/* Expense Forecast + Subscriptions & Challenges */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
            <div className="lg:col-span-7">
              <ExpenseForecastChart forecast={data.forecast} currency={currency} />
            </div>
            <div className="lg:col-span-5 space-y-5">
              <UpcomingSubscriptionsCard
                subscriptionsOverview={data.subscriptionsOverview}
                currency={currency}
                dateFormat={dateFormat}
              />
              {data.challengesOverview ? (
                <div className="card space-y-3">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <Trophy className="w-5 h-5 text-amber-500" />
                      <h3 className="text-base font-bold text-slate-900 dark:text-white">
                        Challenges & Milestones
                      </h3>
                    </div>
                    <Link
                      to="/challenges"
                      className="text-xs font-semibold text-indigo-600 dark:text-indigo-400 hover:underline"
                    >
                      View All →
                    </Link>
                  </div>
                  <div className="grid grid-cols-3 gap-2 text-center">
                    <div className="p-2.5 rounded-xl bg-slate-50 dark:bg-slate-800/60">
                      <p className="text-[11px] text-slate-500">Active</p>
                      <p className="text-base font-bold text-indigo-600 dark:text-indigo-400">
                        {data.challengesOverview.summary?.activeCount || 0}
                      </p>
                    </div>
                    <div className="p-2.5 rounded-xl bg-slate-50 dark:bg-slate-800/60">
                      <p className="text-[11px] text-slate-500">Completed</p>
                      <p className="text-base font-bold text-emerald-600 dark:text-emerald-400">
                        {data.challengesOverview.summary?.completedCount || 0}
                      </p>
                    </div>
                    <div className="p-2.5 rounded-xl bg-slate-50 dark:bg-slate-800/60">
                      <p className="text-[11px] text-slate-500">Badges</p>
                      <p className="text-base font-bold text-amber-600 dark:text-amber-400">
                        {data.challengesOverview.summary?.badgeCount || 0}
                      </p>
                    </div>
                  </div>
                </div>
              ) : null}
            </div>
          </div>

          {/* Charts Grid Row 1 */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
            <IncomeExpenseChart data={data.charts?.incomeVsExpense} currency={currency} />
            <ExpenseChart data={data.charts?.categoryDistribution} currency={currency} />
          </div>

          {/* Charts Grid Row 2 */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
            <MonthlyTrendChart data={data.charts?.monthlyTrend} currency={currency} />
            <WeeklySpendingChart data={data.charts?.weeklySpending} currency={currency} />
          </div>

          {/* Charts Grid Row 3 */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
            <BudgetUtilizationChart
              data={data.charts?.budgetUtilizationChart}
              currency={currency}
            />
            <SavingsGrowthChart data={data.charts?.savingsGrowth} currency={currency} />
          </div>

          {/* Full Width Yearly Overview */}
          <YearlyOverviewChart
            data={data.charts?.yearlyOverview}
            currency={currency}
            year={year}
          />

          {/* Recent Transactions */}
          <div className="card">
            <div className="flex items-center justify-between mb-4">
              <div>
                <h3 className="text-base font-bold text-slate-900 dark:text-white">
                  Recent Transactions
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Latest financial entries recorded in your account
                </p>
              </div>
              <Link
                to="/transactions"
                className="text-xs font-semibold text-indigo-600 dark:text-indigo-400 hover:underline"
              >
                View All →
              </Link>
            </div>
            <TransactionList
              transactions={data.recentTransactions || []}
              currency={currency}
              dateFormat={dateFormat}
              compact
            />
          </div>
        </>
      ) : null}

      <Modal
        isOpen={showAddModal}
        onClose={() => setShowAddModal(false)}
        title="Add New Transaction"
        subtitle="Record an income or expense entry"
      >
        <TransactionForm
          categories={categories}
          onSubmit={handleQuickCreate}
          onCancel={() => setShowAddModal(false)}
          submitting={submitting}
        />
      </Modal>
    </div>
  );
}
