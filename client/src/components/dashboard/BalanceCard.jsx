import { motion } from "framer-motion";
import { ArrowUpRight, Wallet } from "lucide-react";
import { Link } from "react-router-dom";
import { formatCurrency } from "../../utils/formatters";

export default function BalanceCard({ summary = {}, currency = "INR" }) {
  const balance = summary.availableBalance || 0;
  const monthlyNet = summary.monthlyNet || 0;

  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.25 }}
      className="relative overflow-hidden rounded-2xl p-6 bg-gradient-to-br from-indigo-600 via-blue-600 to-cyan-600 text-white shadow-xl shadow-indigo-500/20 flex flex-col justify-between"
    >
      <div className="absolute -right-8 -top-8 w-40 h-40 rounded-full bg-white/10 blur-xl pointer-events-none" />
      <div className="flex items-start justify-between gap-4 relative z-10">
        <div>
          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-white/15 text-xs font-semibold">
            <Wallet className="w-3.5 h-3.5" />
            Available Net Balance
          </span>
          <h2 className="text-3xl sm:text-4xl font-extrabold mt-3 tracking-tight">
            {formatCurrency(balance, currency)}
          </h2>
          <p className="text-xs sm:text-sm text-indigo-100 mt-1.5">
            Monthly Net Cashflow:{" "}
            <span className="font-semibold text-white">
              {monthlyNet >= 0 ? "+" : ""}
              {formatCurrency(monthlyNet, currency)}
            </span>
          </p>
        </div>
        <Link
          to="/transactions/new"
          className="inline-flex items-center gap-1 px-3 py-2 rounded-xl bg-white/20 hover:bg-white/30 text-xs font-semibold transition backdrop-blur-xs shrink-0"
        >
          Quick Add
          <ArrowUpRight className="w-3.5 h-3.5" />
        </Link>
      </div>

      <div className="grid grid-cols-2 gap-4 mt-6 pt-4 border-t border-white/20 relative z-10 text-xs">
        <div>
          <p className="text-indigo-100">Monthly Income</p>
          <p className="text-base font-bold mt-0.5">
            {formatCurrency(summary.monthlyIncome, currency)}
          </p>
        </div>
        <div>
          <p className="text-indigo-100">Monthly Expenses</p>
          <p className="text-base font-bold mt-0.5">
            {formatCurrency(summary.monthlyExpenses, currency)}
          </p>
        </div>
      </div>
    </motion.div>
  );
}
