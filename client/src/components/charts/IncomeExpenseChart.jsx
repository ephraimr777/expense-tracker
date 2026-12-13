import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { formatCompactCurrency, formatCurrency } from "../../utils/formatters";
import EmptyState from "../common/EmptyState";

export default function IncomeExpenseChart({ data = [], currency = "INR" }) {
  const hasData = data.some((d) => d.amount > 0);

  return (
    <div className="card h-full flex flex-col">
      <div className="flex items-center justify-between mb-4">
        <div>
          <h3 className="text-base font-bold text-slate-900 dark:text-white">
            Income vs Expenses
          </h3>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Monthly inflow vs outflow comparison
          </p>
        </div>
      </div>

      {!hasData ? (
        <EmptyState
          title="No monthly cashflow yet"
          description="Record income or expense transactions for this month to view comparison."
        />
      ) : (
        <div className="h-64 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={data} margin={{ top: 10, right: 12, left: 0, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#94a3b8" strokeOpacity={0.2} />
              <XAxis dataKey="name" tick={{ fontSize: 12, fill: "#64748b" }} />
              <YAxis
                tickFormatter={(v) => formatCompactCurrency(v, currency)}
                tick={{ fontSize: 11, fill: "#64748b" }}
                width={65}
              />
              <Tooltip
                formatter={(value) => formatCurrency(value, currency)}
                contentStyle={{
                  borderRadius: "12px",
                  border: "1px solid rgba(148,163,184,0.25)",
                }}
              />
              <Bar dataKey="amount" radius={[10, 10, 0, 0]} maxBarSize={72}>
                {data.map((entry, idx) => (
                  <Cell
                    key={idx}
                    fill={entry.name === "Income" ? "#00D6C5" : "#D66BFF"}
                  />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </div>
      )}
    </div>
  );
}
