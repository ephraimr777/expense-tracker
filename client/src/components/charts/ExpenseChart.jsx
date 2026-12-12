import {
  Cell,
  Legend,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
} from "recharts";
import { formatCurrency } from "../../utils/formatters";
import EmptyState from "../common/EmptyState";

export default function ExpenseChart({ data = [], currency = "INR" }) {
  return (
    <div className="card h-full flex flex-col">
      <div className="mb-4">
        <h3 className="text-base font-bold text-slate-900 dark:text-white">
          Category Distribution
        </h3>
        <p className="text-xs text-slate-500 dark:text-slate-400">
          Expense share across categories this month
        </p>
      </div>

      {!data.length ? (
        <EmptyState
          title="No category expenses yet"
          description="Add expenses to see category proportions."
        />
      ) : (
        <div className="h-64 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <PieChart>
              <Pie
                data={data}
                dataKey="amount"
                nameKey="name"
                cx="50%"
                cy="48%"
                innerRadius={52}
                outerRadius={82}
                paddingAngle={3}
              >
                {data.map((entry, index) => (
                  <Cell key={index} fill={entry.color || "#4F46E5"} />
                ))}
              </Pie>
              <Tooltip
                formatter={(value, _name, item) => [
                  `${formatCurrency(value, currency)} (${item?.payload?.percentage || 0}%)`,
                  item?.payload?.name,
                ]}
                contentStyle={{ borderRadius: "12px" }}
              />
              <Legend wrapperStyle={{ fontSize: "12px" }} />
            </PieChart>
          </ResponsiveContainer>
        </div>
      )}
    </div>
  );
}
