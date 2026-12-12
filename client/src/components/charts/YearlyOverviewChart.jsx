import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { formatCompactCurrency, formatCurrency } from "../../utils/formatters";
import EmptyState from "../common/EmptyState";

export default function YearlyOverviewChart({ data = [], currency = "INR", year }) {
  const hasData = data.some((d) => d.income > 0 || d.expense > 0);

  return (
    <div className="card h-full flex flex-col">
      <div className="mb-4">
        <h3 className="text-base font-bold text-slate-900 dark:text-white">
          Yearly Financial Overview {year ? `(${year})` : ""}
        </h3>
        <p className="text-xs text-slate-500 dark:text-slate-400">
          Month-by-month income, expenses, and retained savings
        </p>
      </div>

      {!hasData ? (
        <EmptyState
          title="No annual activity recorded"
          description="Transactions across the year will appear here automatically."
        />
      ) : (
        <div className="h-72 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={data} margin={{ top: 10, right: 12, left: 0, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#94a3b8" strokeOpacity={0.2} />
              <XAxis dataKey="month" tick={{ fontSize: 11, fill: "#64748b" }} />
              <YAxis
                tickFormatter={(v) => formatCompactCurrency(v, currency)}
                tick={{ fontSize: 11, fill: "#64748b" }}
                width={65}
              />
              <Tooltip
                formatter={(value) => formatCurrency(value, currency)}
                contentStyle={{ borderRadius: "12px" }}
              />
              <Legend wrapperStyle={{ fontSize: "12px" }} />
              <Bar dataKey="income" name="Income" fill="#4F46E5" radius={[4, 4, 0, 0]} />
              <Bar dataKey="expense" name="Expenses" fill="#F43F5E" radius={[4, 4, 0, 0]} />
              <Bar dataKey="savings" name="Net Savings" fill="#10B981" radius={[4, 4, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      )}
    </div>
  );
}
