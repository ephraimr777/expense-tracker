import { Download, Printer } from "lucide-react";
import { useCallback, useEffect, useState } from "react";
import toast from "react-hot-toast";
import ErrorAlert from "../components/common/ErrorAlert";
import { CardSkeleton } from "../components/common/LoadingSkeleton";
import ExportButton from "../components/reports/ExportButton";
import ExportPDF from "../components/reports/ExportPDF";
import TransactionList from "../components/transactions/TransactionList";
import { useAuth } from "../context/AuthContext";
import { extractErrorMessage } from "../services/api";
import { reportService } from "../services/index";
import { MONTH_OPTIONS, formatCurrency } from "../utils/formatters";

const REPORT_TABS = [
  { id: "monthly", label: "Monthly Summary" },
  { id: "annual", label: "Annual Summary" },
  { id: "category", label: "Category Breakdown" },
  { id: "budget", label: "Budget Performance" },
  { id: "savings", label: "Savings Progress" },
  { id: "custom", label: "Custom Date Range" },
];

export default function Reports() {
  const { user } = useAuth();
  const now = new Date();
  const [reportType, setReportType] = useState("monthly");
  const [month, setMonth] = useState(now.getUTCMonth() + 1);
  const [year, setYear] = useState(now.getUTCFullYear());
  const [startDate, setStartDate] = useState(
    new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), 1))
      .toISOString()
      .slice(0, 10)
  );
  const [endDate, setEndDate] = useState(now.toISOString().slice(0, 10));

  const [report, setReport] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const loadReport = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const params = { reportType, month, year };
      if (reportType === "custom") {
        params.startDate = startDate;
        params.endDate = endDate;
      }
      const data = await reportService.getReport(params);
      setReport(data);
    } catch (err) {
      setError(extractErrorMessage(err, "Unable to generate financial report."));
    } finally {
      setLoading(false);
    }
  }, [reportType, month, year, startDate, endDate]);

  useEffect(() => {
    loadReport();
  }, [loadReport]);

  const handleServerCsv = async () => {
    try {
      const params = { reportType, month, year };
      if (reportType === "custom") {
        params.startDate = startDate;
        params.endDate = endDate;
      }
      const blob = await reportService.downloadServerCsv(params);
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `report-${reportType}-${year}-${month}.csv`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
      toast.success("Server CSV report downloaded");
    } catch (err) {
      toast.error(extractErrorMessage(err, "Failed to download CSV."));
    }
  };

  const currency = user?.currency || "INR";
  const dateFormat = user?.dateFormat || "YYYY-MM-DD";

  return (
    <div className="page-stack">
      <div className="page-heading">
        <div>
          <span className="page-eyebrow">YOUR FINANCIAL PICTURE</span>
          <h1 className="text-2xl font-bold text-slate-900 dark:text-white">
            Reports &amp; exports
          </h1>
          <p className="text-sm text-slate-500 dark:text-slate-400">
            Generate monthly, annual, category, budget, and custom financial statements
          </p>
        </div>

        {report ? (
          <div className="flex flex-wrap items-center gap-2.5 print:hidden">
            <ExportButton
              transactions={report.transactions}
              filename={`smart-expense-${reportType}-${year}-${month}.csv`}
              label="Client CSV"
            />
            <button
              type="button"
              onClick={handleServerCsv}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 hover:bg-slate-50 dark:hover:bg-slate-800 text-xs sm:text-sm font-semibold"
            >
              <Download className="w-4 h-4 text-cyan-600" />
              Server CSV
            </button>
            <ExportPDF
              transactions={report.transactions}
              summary={report.summary}
              reportLabel={report.meta?.label}
              currency={currency}
              dateFormat={dateFormat}
              userName={user?.name}
              filename={`statement-${reportType}-${year}-${month}.pdf`}
            />
            <button
              type="button"
              onClick={() => window.print()}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 hover:bg-slate-50 dark:hover:bg-slate-800 text-xs sm:text-sm font-semibold"
            >
              <Printer className="w-4 h-4 text-slate-600 dark:text-slate-300" />
              Print
            </button>
          </div>
        ) : null}
      </div>

      {/* Tabs & Period Controls */}
      <div className="card space-y-4">
        <div className="flex flex-wrap gap-2">
          {REPORT_TABS.map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setReportType(tab.id)}
              className={`px-3.5 py-2 rounded-xl text-xs font-semibold transition ${
                reportType === tab.id
                  ? "bg-indigo-600 text-white"
                  : "bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700"
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <div className="flex flex-wrap items-end gap-3 pt-1">
          {reportType !== "annual" && reportType !== "custom" ? (
            <div>
              <label className="block text-[11px] font-semibold uppercase text-slate-400 mb-1">
                Month
              </label>
              <select
                value={month}
                onChange={(e) => setMonth(Number(e.target.value))}
                className="px-3.5 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-sm"
              >
                {MONTH_OPTIONS.map((m) => (
                  <option key={m.value} value={m.value}>
                    {m.label}
                  </option>
                ))}
              </select>
            </div>
          ) : null}

          {reportType !== "custom" ? (
            <div>
              <label className="block text-[11px] font-semibold uppercase text-slate-400 mb-1">
                Year
              </label>
              <select
                value={year}
                onChange={(e) => setYear(Number(e.target.value))}
                className="px-3.5 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-sm"
              >
                {[
                  now.getUTCFullYear() - 2,
                  now.getUTCFullYear() - 1,
                  now.getUTCFullYear(),
                  now.getUTCFullYear() + 1,
                ].map((y) => (
                  <option key={y} value={y}>
                    {y}
                  </option>
                ))}
              </select>
            </div>
          ) : (
            <>
              <div>
                <label className="block text-[11px] font-semibold uppercase text-slate-400 mb-1">
                  Start Date
                </label>
                <input
                  type="date"
                  value={startDate}
                  onChange={(e) => setStartDate(e.target.value)}
                  className="px-3.5 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-sm"
                />
              </div>
              <div>
                <label className="block text-[11px] font-semibold uppercase text-slate-400 mb-1">
                  End Date
                </label>
                <input
                  type="date"
                  value={endDate}
                  onChange={(e) => setEndDate(e.target.value)}
                  className="px-3.5 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-sm"
                />
              </div>
            </>
          )}
        </div>
      </div>

      <ErrorAlert message={error} onRetry={loadReport} />

      {loading ? (
        <CardSkeleton count={4} />
      ) : report ? (
        <div className="space-y-6">
          {/* Summary KPIs */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="card">
              <p className="text-xs font-semibold uppercase text-slate-500">Total Income</p>
              <p className="text-xl font-bold text-emerald-600 dark:text-emerald-400 mt-1">
                {formatCurrency(report.summary.totalIncome, currency)}
              </p>
            </div>
            <div className="card">
              <p className="text-xs font-semibold uppercase text-slate-500">Total Expenses</p>
              <p className="text-xl font-bold text-rose-600 dark:text-rose-400 mt-1">
                {formatCurrency(report.summary.totalExpenses, currency)}
              </p>
            </div>
            <div className="card">
              <p className="text-xs font-semibold uppercase text-slate-500">Net Savings</p>
              <p className="text-xl font-bold text-slate-900 dark:text-white mt-1">
                {formatCurrency(report.summary.netSavings, currency)}
              </p>
            </div>
            <div className="card">
              <p className="text-xs font-semibold uppercase text-slate-500">Savings Rate</p>
              <p className="text-xl font-bold text-indigo-600 dark:text-indigo-400 mt-1">
                {report.summary.savingsRate}%
              </p>
            </div>
          </div>

          {/* Category Breakdown Table */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
            <div className="card">
              <h3 className="text-base font-bold mb-3">Category-wise Breakdown</h3>
              {report.categoryBreakdown?.length ? (
                <div className="space-y-2.5">
                  {report.categoryBreakdown.map((c, idx) => (
                    <div
                      key={idx}
                      className="flex items-center justify-between text-sm py-1.5 border-b border-slate-100 dark:border-slate-800 last:border-0"
                    >
                      <div className="flex items-center gap-2.5">
                        <span
                          className="w-3 h-3 rounded-full"
                          style={{ backgroundColor: c.color }}
                        />
                        <span className="font-medium">{c.name}</span>
                        <span className="text-[11px] uppercase px-2 py-0.5 rounded bg-slate-100 dark:bg-slate-800 text-slate-500">
                          {c.type}
                        </span>
                      </div>
                      <span className="font-bold">
                        {formatCurrency(c.total, currency)} ({c.count})
                      </span>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-xs text-slate-500">No category activity in this period.</p>
              )}
            </div>

            <div className="card">
              <h3 className="text-base font-bold mb-3">Payment Method &amp; Budget Summary</h3>
              <div className="space-y-4">
                <div>
                  <p className="text-xs font-semibold uppercase text-slate-400 mb-2">
                    By Payment Method
                  </p>
                  {report.paymentBreakdown?.length ? (
                    <div className="space-y-1.5">
                      {report.paymentBreakdown.map((p) => (
                        <div key={p.method} className="flex justify-between text-sm">
                          <span>{p.method}</span>
                          <span className="font-semibold">
                            {formatCurrency(p.total, currency)} ({p.count})
                          </span>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <p className="text-xs text-slate-500">No entries.</p>
                  )}
                </div>

                {report.budgetPerformance?.length ? (
                  <div className="pt-3 border-t border-slate-100 dark:border-slate-800">
                    <p className="text-xs font-semibold uppercase text-slate-400 mb-2">
                      Budget Utilization
                    </p>
                    <div className="space-y-2">
                      {report.budgetPerformance.map((b, i) => (
                        <div key={i} className="flex justify-between text-xs">
                          <span className="font-medium">{b.name}</span>
                          <span>
                            {formatCurrency(b.spent, currency)} /{" "}
                            {formatCurrency(b.budget, currency)} ({b.utilization}%)
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>
                ) : null}
              </div>
            </div>
          </div>

          {/* Transactions in Report */}
          <div className="card">
            <h3 className="text-base font-bold mb-4">
              Included Transactions ({report.transactions?.length || 0})
            </h3>
            <TransactionList
              transactions={report.transactions || []}
              currency={currency}
              dateFormat={dateFormat}
              compact
            />
          </div>
        </div>
      ) : null}
    </div>
  );
}
