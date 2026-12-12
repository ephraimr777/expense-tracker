import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { formatCompactCurrency, formatCurrency } from "../../utils/formatters";
import EmptyState from "../common/EmptyState";

export default function WeeklySpendingChart({ data = [], currency = "INR" }) {
  const hasData = data.some((d) => d.amount > 0);

  return (
    <div className="card h-full flex flex-col">
      <div className="mb-4">
        <h3 className="text-base font-bold text-slate-900 dark:text-white">
          Weekly Spending Pattern
        </h3>
        <p className="text-xs text-slate-500 dark:text-slate-400">
          Outflow distribution by day of week
        </p>
      </div>

      {!hasData ? (
        <EmptyState
          title="No weekly pattern yet"
          description="Record expenses this month to discover peak spending days."
        />
      ) : (
        <div className="h-64 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={data} margin={{ top: 10, right: 12, left: 0, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#94a3b8" strokeOpacity={0.2} />
              <XAxis dataKey="day" tick={{ fontSize: 12, fill: "#64748b" }} />
              <YAxis
                tickFormatter={(v) => formatCompactCurrency(v, currency)}
                tick={{ fontSize: 11, fill: "#64748b" }}
                width={65}
              />
              <Tooltip
                formatter={(value) => formatCurrency(value, currency)}
                contentStyle={{ borderRadius: "12px" }}
              />
              <Bar dataKey="amount" name="Spent" fill="#06B6D4" radius={[8, 8, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      )}
    </div>
  );
}
