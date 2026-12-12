import { AlertTriangle, TrendingUp } from "lucide-react";
import {
  Bar,
  CartesianGrid,
  ComposedChart,
  Legend,
  Line,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { formatCurrency } from "../../utils/formatters";

export default function ExpenseForecastChart({ forecast, currency = "INR" }) {
  if (!forecast) return null;

  if (!forecast.sufficientData) {
    return (
      <div className="card space-y-3">
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <div className="p-2 rounded-xl bg-amber-100 dark:bg-amber-950/50 text-amber-600 dark:text-amber-400">
              <TrendingUp className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-base font-bold text-slate-900 dark:text-white">
                Expense Forecast ({forecast.nextMonthLabel})
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Predicted vs Actual Monthly Spending
              </p>
            </div>
          </div>
          <span className="px-2.5 py-1 rounded-full text-xs font-semibold bg-amber-100 text-amber-700 dark:bg-amber-950/60 dark:text-amber-300">
            Insufficient History
          </span>
        </div>

        <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 space-y-1.5">
          {forecast.limitations?.map((lim, i) => (
            <p key={i} className="text-xs text-slate-600 dark:text-slate-300 flex items-start gap-2">
              <AlertTriangle className="w-3.5 h-3.5 text-amber-500 shrink-0 mt-0.5" />
              <span>{lim}</span>
            </p>
          ))}
        </div>
      </div>
    );
  }

  const confStyles =
    forecast.confidence === "high"
      ? "bg-emerald-100 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300"
      : forecast.confidence === "medium"
      ? "bg-indigo-100 text-indigo-700 dark:bg-indigo-950/60 dark:text-indigo-300"
      : "bg-amber-100 text-amber-700 dark:bg-amber-950/60 dark:text-amber-300";

  return (
    <div className="card space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h3 className="text-base font-bold text-slate-900 dark:text-white">
            Expense Forecast · {forecast.nextMonthLabel}
          </h3>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Predicted vs actual spending from {forecast.monthsAnalyzed} recorded month(s)
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <span className={`px-3 py-1 rounded-full text-xs font-semibold capitalize ${confStyles}`}>
            {forecast.confidence} confidence ({forecast.confidenceScore}%)
          </span>
          <span className="px-3 py-1 rounded-full text-xs font-bold bg-slate-100 dark:bg-slate-800 text-slate-900 dark:text-white">
            Est: {formatCurrency(forecast.predictedNextMonth, currency)}
          </span>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/60">
          <p className="text-[11px] font-semibold uppercase text-slate-500">Projected Spend</p>
          <p className="text-base font-bold text-indigo-600 dark:text-indigo-400 mt-0.5">
            {formatCurrency(forecast.predictedNextMonth, currency)}
          </p>
        </div>
        <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/60">
          <p className="text-[11px] font-semibold uppercase text-slate-500">Expected Range</p>
          <p className="text-sm font-bold text-slate-800 dark:text-slate-100 mt-1">
            {formatCurrency(forecast.predictedRange.low, currency)} –{" "}
            {formatCurrency(forecast.predictedRange.high, currency)}
          </p>
        </div>
        <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/60">
          <p className="text-[11px] font-semibold uppercase text-slate-500">
            Recurring Expense Floor
          </p>
          <p className="text-base font-bold text-slate-800 dark:text-slate-100 mt-0.5">
            {formatCurrency(forecast.recurringBaseline, currency)}/mo
          </p>
        </div>
      </div>

      <div className="h-64 w-full">
        <ResponsiveContainer width="100%" height="100%">
          <ComposedChart data={forecast.predictedVsActual}>
            <CartesianGrid strokeDasharray="3 3" strokeOpacity={0.2} />
            <XAxis dataKey="label" tick={{ fontSize: 11 }} />
            <YAxis tick={{ fontSize: 11 }} />
            <Tooltip formatter={(val) => (val !== null ? formatCurrency(val, currency) : "Forecast")} />
            <Legend wrapperStyle={{ fontSize: 12 }} />
            <Bar dataKey="actual" name="Actual Spend" fill="#6366F1" radius={[6, 6, 0, 0]} />
            <Line
              type="monotone"
              dataKey="predicted"
              name="Predicted Trend"
              stroke="#06B6D4"
              strokeWidth={2.5}
              dot={{ r: 4 }}
            />
          </ComposedChart>
        </ResponsiveContainer>
      </div>

      {forecast.limitations?.length > 0 ? (
        <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/50 border border-slate-200/70 dark:border-slate-700/70 space-y-1">
          <p className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
            Forecast Assumptions & Limitations
          </p>
          {forecast.limitations.map((item, idx) => (
            <p key={idx} className="text-xs text-slate-600 dark:text-slate-300">
              • {item}
            </p>
          ))}
        </div>
      ) : null}
    </div>
  );
}
