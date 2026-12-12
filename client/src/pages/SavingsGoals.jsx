import { CheckCircle2, Edit3, PiggyBank, Plus, PlusCircle, Trash2 } from "lucide-react";
import { useCallback, useEffect, useState } from "react";
import toast from "react-hot-toast";
import ConfirmDialog from "../components/common/ConfirmDialog";
import EmptyState from "../components/common/EmptyState";
import ErrorAlert from "../components/common/ErrorAlert";
import { CardSkeleton } from "../components/common/LoadingSkeleton";
import Modal from "../components/common/Modal";
import { useAuth } from "../context/AuthContext";
import { extractErrorMessage } from "../services/api";
import { goalService } from "../services/index";
import { COLOR_SWATCHES } from "../utils/categoryIcons";
import { formatCurrency, formatDate } from "../utils/formatters";

export default function SavingsGoals() {
  const { user } = useAuth();
  const [goals, setGoals] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [createOpen, setCreateOpen] = useState(false);
  const [editingGoal, setEditingGoal] = useState(null);
  const [contribGoal, setContribGoal] = useState(null);
  const [deletingGoal, setDeletingGoal] = useState(null);
  const [submitting, setSubmitting] = useState(false);

  const [form, setForm] = useState({
    title: "",
    targetAmount: "",
    currentAmount: "0",
    targetDate: "",
    color: "#10B981",
    notes: "",
  });

  const [contribForm, setContribForm] = useState({
    amount: "",
    note: "",
  });

  const loadGoals = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const data = await goalService.list();
      setGoals(data || []);
    } catch (err) {
      setError(extractErrorMessage(err, "Unable to fetch savings goals."));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadGoals();
  }, [loadGoals]);

  const openEditGoal = (goal) => {
    setEditingGoal(goal);
    setForm({
      title: goal.title || "",
      targetAmount: String(goal.targetAmount || ""),
      currentAmount: String(goal.currentAmount || 0),
      targetDate: goal.targetDate ? new Date(goal.targetDate).toISOString().slice(0, 10) : "",
      color: goal.color || "#10B981",
      notes: goal.notes || "",
    });
    setCreateOpen(true);
  };

  const handleSaveGoal = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      const payload = {
        title: form.title,
        targetAmount: Number(form.targetAmount),
        currentAmount: Number(form.currentAmount) || 0,
        targetDate: form.targetDate,
        color: form.color,
        notes: form.notes,
      };
      if (editingGoal) {
        await goalService.update(editingGoal._id, payload);
        toast.success("Savings goal updated");
      } else {
        await goalService.create(payload);
        toast.success("Savings goal created");
      }
      setCreateOpen(false);
      setEditingGoal(null);
      await loadGoals();
    } catch (err) {
      toast.error(extractErrorMessage(err, "Failed to save savings goal."));
    } finally {
      setSubmitting(false);
    }
  };

  const handleContribute = async (e) => {
    e.preventDefault();
    if (!contribGoal) return;
    setSubmitting(true);
    try {
      await goalService.contribute(contribGoal._id, {
        amount: Number(contribForm.amount),
        note: contribForm.note,
      });
      toast.success("Contribution recorded!");
      setContribGoal(null);
      setContribForm({ amount: "", note: "" });
      await loadGoals();
    } catch (err) {
      toast.error(extractErrorMessage(err, "Failed to record contribution."));
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async () => {
    if (!deletingGoal) return;
    setSubmitting(true);
    try {
      await goalService.remove(deletingGoal._id);
      toast.success("Savings goal deleted");
      setDeletingGoal(null);
      await loadGoals();
    } catch (err) {
      toast.error(extractErrorMessage(err, "Failed to delete savings goal."));
    } finally {
      setSubmitting(false);
    }
  };

  const currency = user?.currency || "INR";
  const dateFormat = user?.dateFormat || "YYYY-MM-DD";

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 dark:text-white">
            Savings Goals
          </h1>
          <p className="text-sm text-slate-500 dark:text-slate-400">
            Track milestones, log contributions, and celebrate goal completions
          </p>
        </div>
        <button
          type="button"
          onClick={() => {
            setEditingGoal(null);
            setForm({
              title: "",
              targetAmount: "",
              currentAmount: "0",
              targetDate: "",
              color: "#10B981",
              notes: "",
            });
            setCreateOpen(true);
          }}
          className="btn px-4 py-2.5 bg-gradient-to-r from-indigo-600 to-cyan-600 text-white text-sm"
        >
          <Plus className="w-4 h-4" />
          New Savings Goal
        </button>
      </div>

      <ErrorAlert message={error} onRetry={loadGoals} />

      {loading ? (
        <CardSkeleton count={3} />
      ) : !goals.length ? (
        <EmptyState
          icon={PiggyBank}
          title="No savings goals yet"
          description="Set a financial target like an Emergency Fund, Laptop Upgrade, or Travel Reserve."
          action={
            <button
              type="button"
              onClick={() => setCreateOpen(true)}
              className="btn px-4 py-2 bg-indigo-600 text-white text-xs"
            >
              Create Savings Goal
            </button>
          }
        />
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
          {goals.map((g) => (
            <div key={g._id} className="card space-y-4">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <div className="flex items-center gap-2">
                    <h3 className="text-lg font-bold text-slate-900 dark:text-white">
                      {g.title}
                    </h3>
                    {g.status === "completed" ? (
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-bold bg-emerald-100 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300">
                        <CheckCircle2 className="w-3 h-3" />
                        Completed
                      </span>
                    ) : null}
                  </div>
                  <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                    Target date: {formatDate(g.targetDate, dateFormat)}
                  </p>
                </div>
                <div className="flex items-center gap-1 shrink-0">
                  <button
                    type="button"
                    onClick={() => openEditGoal(g)}
                    aria-label="Edit savings goal"
                    className="p-2 rounded-lg text-slate-400 hover:text-indigo-600 hover:bg-indigo-50 dark:hover:bg-indigo-950/40"
                  >
                    <Edit3 className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => setDeletingGoal(g)}
                    aria-label="Delete savings goal"
                    className="p-2 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/40"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>

              <div>
                <div className="flex justify-between text-xs font-semibold mb-1.5">
                  <span>Saved: {formatCurrency(g.currentAmount, currency)}</span>
                  <span>Target: {formatCurrency(g.targetAmount, currency)}</span>
                </div>
                <div className="h-3 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                  <div
                    className="h-full rounded-full transition-all duration-500"
                    style={{
                      width: `${Math.min(100, g.percentage)}%`,
                      backgroundColor: g.color || "#10B981",
                    }}
                  />
                </div>
                <div className="flex justify-between text-xs text-slate-500 dark:text-slate-400 mt-1.5">
                  <span>Remaining: {formatCurrency(g.remaining, currency)}</span>
                  <span className="font-bold text-slate-800 dark:text-slate-200">
                    {g.percentage}%
                  </span>
                </div>
              </div>

              {g.contributions?.length ? (
                <div className="pt-3 border-t border-slate-100 dark:border-slate-800 space-y-1.5">
                  <p className="text-[11px] font-semibold uppercase text-slate-400">
                    Recent Contributions
                  </p>
                  {g.contributions.slice(0, 3).map((c) => (
                    <div
                      key={c._id}
                      className="flex items-center justify-between text-xs text-slate-600 dark:text-slate-300"
                    >
                      <span className="truncate max-w-[220px]">
                        {c.note || "Contribution"} · {formatDate(c.date, dateFormat)}
                      </span>
                      <span className="font-semibold text-emerald-600 dark:text-emerald-400">
                        +{formatCurrency(c.amount, currency)}
                      </span>
                    </div>
                  ))}
                </div>
              ) : null}

              <div className="pt-2">
                <button
                  type="button"
                  onClick={() => {
                    setContribGoal(g);
                    setContribForm({ amount: "", note: "" });
                  }}
                  className="w-full btn py-2 bg-indigo-50 hover:bg-indigo-100 dark:bg-indigo-950/50 dark:hover:bg-indigo-950 text-indigo-700 dark:text-indigo-300 text-xs"
                >
                  <PlusCircle className="w-4 h-4" />
                  Add Contribution
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Create / Edit Goal Modal */}
      <Modal
        isOpen={createOpen}
        onClose={() => {
          setCreateOpen(false);
          setEditingGoal(null);
        }}
        title={editingGoal ? "Edit Savings Goal" : "Create Savings Goal"}
      >
        <form onSubmit={handleSaveGoal} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold mb-1.5">Goal Title *</label>
            <input
              type="text"
              required
              value={form.title}
              onChange={(e) => setForm({ ...form, title: e.target.value })}
              placeholder="e.g., Emergency Reserve, Home Downpayment"
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-sm"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold mb-1.5">Target Amount *</label>
              <input
                type="number"
                min="1"
                step="0.01"
                required
                value={form.targetAmount}
                onChange={(e) => setForm({ ...form, targetAmount: e.target.value })}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-sm"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold mb-1.5">Initial Saved</label>
              <input
                type="number"
                min="0"
                step="0.01"
                value={form.currentAmount}
                onChange={(e) => setForm({ ...form, currentAmount: e.target.value })}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-sm"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold mb-1.5">Target Date *</label>
            <input
              type="date"
              required
              value={form.targetDate}
              onChange={(e) => setForm({ ...form, targetDate: e.target.value })}
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-sm"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold mb-2">Accent Color</label>
            <div className="flex flex-wrap gap-2">
              {COLOR_SWATCHES.map((hex) => (
                <button
                  key={hex}
                  type="button"
                  onClick={() => setForm({ ...form, color: hex })}
                  className={`w-7 h-7 rounded-full border-2 ${
                    form.color === hex ? "border-slate-900 dark:border-white scale-110" : "border-transparent"
                  }`}
                  style={{ backgroundColor: hex }}
                />
              ))}
            </div>
          </div>

          <div className="flex justify-end gap-3 pt-2">
            <button
              type="button"
              onClick={() => setCreateOpen(false)}
              className="px-4 py-2 rounded-xl border border-slate-200 dark:border-slate-700 text-sm font-semibold"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="px-5 py-2 rounded-xl bg-indigo-600 text-white text-sm font-semibold"
            >
              {submitting ? "Creating..." : "Save Goal"}
            </button>
          </div>
        </form>
      </Modal>

      {/* Add Contribution Modal */}
      <Modal
        isOpen={Boolean(contribGoal)}
        onClose={() => setContribGoal(null)}
        title={`Contribute to ${contribGoal?.title}`}
      >
        <form onSubmit={handleContribute} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold mb-1.5">
              Contribution Amount *
            </label>
            <input
              type="number"
              min="0.01"
              step="0.01"
              required
              value={contribForm.amount}
              onChange={(e) => setContribForm({ ...contribForm, amount: e.target.value })}
              placeholder="5000"
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-sm"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold mb-1.5">Note</label>
            <input
              type="text"
              value={contribForm.note}
              onChange={(e) => setContribForm({ ...contribForm, note: e.target.value })}
              placeholder="e.g., Monthly salary allocation"
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-sm"
            />
          </div>

          <div className="flex justify-end gap-3 pt-2">
            <button
              type="button"
              onClick={() => setContribGoal(null)}
              className="px-4 py-2 rounded-xl border border-slate-200 dark:border-slate-700 text-sm font-semibold"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="px-5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-semibold"
            >
              {submitting ? "Recording..." : "Add Contribution"}
            </button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        isOpen={Boolean(deletingGoal)}
        onClose={() => setDeletingGoal(null)}
        onConfirm={handleDelete}
        title="Delete Savings Goal"
        message={`Delete "${deletingGoal?.title}" and its contribution log?`}
        loading={submitting}
      />
    </div>
  );
}
