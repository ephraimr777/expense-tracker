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

export default function BudgetUtilizationChart({ data = [], currency = "INR" }) {
  return (
    <div className="card h-full flex flex-col">
      <div className="mb-4">
        <h3 className="text-base font-bold text-slate-900 dark:text-white">
          Budget vs Actual Spending
        </h3>
        <p className="text-xs text-slate-500 dark:text-slate-400">
          Overall and category budget limits compared with real expenses
        </p>
      </div>

      {!data.length ? (
        <EmptyState
          title="No budgets configured"
          description="Set an overall or category budget to track utilization visually."
        />
      ) : (
        <div className="h-64 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={data} margin={{ top: 10, right: 12, left: 0, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#94a3b8" strokeOpacity={0.2} />
              <XAxis dataKey="name" tick={{ fontSize: 11, fill: "#64748b" }} />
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
              <Bar dataKey="budget" name="Budget Limit" fill="#6366F1" radius={[6, 6, 0, 0]} />
              <Bar dataKey="spent" name="Actual Spent" fill="#F59E0B" radius={[6, 6, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      )}
    </div>
  );
}
