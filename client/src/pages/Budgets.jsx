import { AlertTriangle, CheckCircle2, Edit3, Plus, Trash2 } from "lucide-react";
import { useCallback, useEffect, useState } from "react";
import toast from "react-hot-toast";
import ConfirmDialog from "../components/common/ConfirmDialog";
import EmptyState from "../components/common/EmptyState";
import ErrorAlert from "../components/common/ErrorAlert";
import { CardSkeleton } from "../components/common/LoadingSkeleton";
import Modal from "../components/common/Modal";
import { useAuth } from "../context/AuthContext";
import { extractErrorMessage } from "../services/api";
import { budgetService, categoryService } from "../services/index";
import { MONTH_OPTIONS, formatCurrency, formatMonthYear } from "../utils/formatters";

export default function Budgets() {
  const { user } = useAuth();
  const now = new Date();
  const [month, setMonth] = useState(now.getUTCMonth() + 1);
  const [year, setYear] = useState(now.getUTCFullYear());

  const [budgets, setBudgets] = useState([]);
  const [history, setHistory] = useState([]);
  const [expenseCategories, setExpenseCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [deleting, setDeleting] = useState(null);
  const [submitting, setSubmitting] = useState(false);

  const [form, setForm] = useState({
    scope: "overall",
    category: "",
    amount: "",
    alertThreshold: "80",
    notes: "",
  });

  const loadBudgets = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const [res, cats] = await Promise.all([
        budgetService.list({ month, year }),
        categoryService.list({ type: "expense" }),
      ]);
      setBudgets(res.data || []);
      setHistory(res.history || []);
      setExpenseCategories(cats || []);
    } catch (err) {
      setError(extractErrorMessage(err, "Failed to load budgets."));
    } finally {
      setLoading(false);
    }
  }, [month, year]);

  useEffect(() => {
    loadBudgets();
  }, [loadBudgets]);

  const openEdit = (budget) => {
    setEditing(budget);
    setForm({
      scope: budget.scope,
      category: budget.category?._id || budget.category || "",
      amount: String(budget.amount),
      alertThreshold: String(budget.alertThreshold || 80),
      notes: budget.notes || "",
    });
    setModalOpen(true);
  };

  const handleSave = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      if (editing) {
        await budgetService.update(editing._id, {
          amount: Number(form.amount),
          alertThreshold: Number(form.alertThreshold) || 80,
          notes: form.notes,
        });
        toast.success("Budget updated");
      } else {
        await budgetService.upsert({
          month,
          year,
          scope: form.scope,
          category: form.scope === "category" ? form.category : null,
          amount: Number(form.amount),
          alertThreshold: Number(form.alertThreshold) || 80,
          notes: form.notes,
        });
        toast.success("Budget saved");
      }
      setModalOpen(false);
      setEditing(null);
      await loadBudgets();
    } catch (err) {
      toast.error(extractErrorMessage(err, "Unable to save budget."));
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async () => {
    if (!deleting) return;
    setSubmitting(true);
    try {
      await budgetService.remove(deleting._id);
      toast.success("Budget deleted");
      setDeleting(null);
      await loadBudgets();
    } catch (err) {
      toast.error(extractErrorMessage(err, "Unable to delete budget."));
    } finally {
      setSubmitting(false);
    }
  };

  const currency = user?.currency || "INR";

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 dark:text-white">
            Monthly Budgets
          </h1>
          <p className="text-sm text-slate-500 dark:text-slate-400">
            Configure overall and category limits with automatic threshold notifications
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <select
            value={month}
            onChange={(e) => setMonth(Number(e.target.value))}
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
            className="px-3.5 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-sm font-medium"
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

          <button
            type="button"
            onClick={() => {
              setEditing(null);
              setForm({
                scope: "overall",
                category: expenseCategories[0]?._id || "",
                amount: "",
                alertThreshold: "80",
                notes: "",
              });
              setModalOpen(true);
            }}
            className="btn px-4 py-2 bg-gradient-to-r from-indigo-600 to-cyan-600 text-white text-sm"
          >
            <Plus className="w-4 h-4" />
            Set Budget
          </button>
        </div>
      </div>

      <ErrorAlert message={error} onRetry={loadBudgets} />

      {loading ? (
        <CardSkeleton count={3} />
      ) : !budgets.length ? (
        <EmptyState
          title={`No budgets set for ${formatMonthYear(month, year)}`}
          description="Create an overall monthly budget or category-specific spending cap to monitor utilization."
          action={
            <button
              type="button"
              onClick={() => setModalOpen(true)}
              className="btn px-4 py-2 bg-indigo-600 text-white text-xs"
            >
              Create First Budget
            </button>
          }
        />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {budgets.map((b) => {
            const isExceeded = b.status === "exceeded";
            const isWarning = b.status === "warning";
            const barColor = isExceeded
              ? "bg-rose-500"
              : isWarning
              ? "bg-amber-500"
              : "bg-emerald-500";

            return (
              <div key={b._id} className="card space-y-4">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <span className="text-[11px] font-bold uppercase tracking-wider text-indigo-600 dark:text-indigo-400">
                      {b.scope === "overall" ? "Overall Monthly Cap" : "Category Cap"}
                    </span>
                    <h3 className="text-lg font-bold text-slate-900 dark:text-white mt-0.5">
                      {b.scope === "overall"
                        ? formatMonthYear(b.month, b.year)
                        : b.category?.name || "Category"}
                    </h3>
                  </div>
                  <div className="flex items-center gap-1 shrink-0">
                    <button
                      type="button"
                      onClick={() => openEdit(b)}
                      aria-label="Edit budget"
                      className="p-2 rounded-lg text-slate-400 hover:text-indigo-600 hover:bg-indigo-50 dark:hover:bg-indigo-950/40"
                    >
                      <Edit3 className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setDeleting(b)}
                      aria-label="Delete budget"
                      className="p-2 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/40"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>

                <div>
                  <div className="flex justify-between text-xs font-semibold mb-1.5">
                    <span>Spent: {formatCurrency(b.spent, currency)}</span>
                    <span>Limit: {formatCurrency(b.amount, currency)}</span>
                  </div>
                  <div className="h-3 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                    <div
                      className={`h-full rounded-full transition-all ${barColor}`}
                      style={{ width: `${Math.min(100, b.utilization)}%` }}
                    />
                  </div>
                </div>

                <div className="flex items-center justify-between text-xs pt-1">
                  <span className="inline-flex items-center gap-1.5 font-semibold">
                    {isExceeded ? (
                      <AlertTriangle className="w-4 h-4 text-rose-500" />
                    ) : (
                      <CheckCircle2 className="w-4 h-4 text-emerald-500" />
                    )}
                    {b.remaining >= 0
                      ? `Remaining: ${formatCurrency(b.remaining, currency)}`
                      : `Over by ${formatCurrency(Math.abs(b.remaining), currency)}`}
                  </span>
                  <span className="font-bold text-slate-700 dark:text-slate-300">
                    {b.utilization}%
                  </span>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Historical Comparison Table */}
      {history.length > 0 ? (
        <div className="card">
          <h3 className="text-base font-bold text-slate-900 dark:text-white mb-4">
            Recent Monthly Budget History
          </h3>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-slate-200 dark:border-slate-800 text-xs uppercase text-slate-500">
                  <th className="py-2.5 pr-4">Period</th>
                  <th className="py-2.5 px-3 text-right">Budget</th>
                  <th className="py-2.5 px-3 text-right">Actual Spent</th>
                  <th className="py-2.5 px-3 text-right">Remaining</th>
                  <th className="py-2.5 pl-3 text-right">Utilization</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {history.map((h) => (
                  <tr key={h._id}>
                    <td className="py-3 pr-4 font-semibold">
                      {formatMonthYear(h.month, h.year)}
                    </td>
                    <td className="py-3 px-3 text-right">
                      {formatCurrency(h.amount, currency)}
                    </td>
                    <td className="py-3 px-3 text-right text-rose-600 dark:text-rose-400">
                      {formatCurrency(h.spent, currency)}
                    </td>
                    <td className="py-3 px-3 text-right">
                      {formatCurrency(h.remaining, currency)}
                    </td>
                    <td className="py-3 pl-3 text-right font-bold">{h.utilization}%</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      ) : null}

      <Modal
        isOpen={modalOpen}
        onClose={() => {
          setModalOpen(false);
          setEditing(null);
        }}
        title={
          editing
            ? `Edit Budget — ${formatMonthYear(month, year)}`
            : `Set Budget — ${formatMonthYear(month, year)}`
        }
      >
        <form onSubmit={handleSave} className="space-y-4">
          {!editing ? (
            <div>
              <label className="block text-xs font-semibold mb-1.5">Budget Scope</label>
              <select
                value={form.scope}
                onChange={(e) => setForm({ ...form, scope: e.target.value })}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-sm"
              >
                <option value="overall">Overall Monthly Budget</option>
                <option value="category">Specific Expense Category</option>
              </select>
            </div>
          ) : null}

          {!editing && form.scope === "category" ? (
            <div>
              <label className="block text-xs font-semibold mb-1.5">Category *</label>
              <select
                required
                value={form.category}
                onChange={(e) => setForm({ ...form, category: e.target.value })}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-sm"
              >
                {expenseCategories.map((c) => (
                  <option key={c._id} value={c._id}>
                    {c.name}
                  </option>
                ))}
              </select>
            </div>
          ) : null}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold mb-1.5">Budget Limit *</label>
              <input
                type="number"
                min="0"
                step="0.01"
                required
                value={form.amount}
                onChange={(e) => setForm({ ...form, amount: e.target.value })}
                placeholder="45000"
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-sm"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold mb-1.5">
                Warning Threshold (%)
              </label>
              <input
                type="number"
                min="10"
                max="100"
                value={form.alertThreshold}
                onChange={(e) => setForm({ ...form, alertThreshold: e.target.value })}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-sm"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold mb-1.5">Notes</label>
            <input
              type="text"
              value={form.notes}
              onChange={(e) => setForm({ ...form, notes: e.target.value })}
              placeholder="Optional target notes"
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-sm"
            />
          </div>

          <div className="flex justify-end gap-3 pt-2">
            <button
              type="button"
              onClick={() => setModalOpen(false)}
              className="px-4 py-2 rounded-xl border border-slate-200 dark:border-slate-700 text-sm font-semibold"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="px-5 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-semibold"
            >
              {submitting ? "Saving..." : "Save Budget"}
            </button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        isOpen={Boolean(deleting)}
        onClose={() => setDeleting(null)}
        onConfirm={handleDelete}
        title="Delete Budget"
        message="Remove this monthly budget configuration?"
        loading={submitting}
      />
    </div>
  );
}
