import { Edit3, Pause, Play, Plus, RefreshCw, Repeat, Trash2 } from "lucide-react";
import { useCallback, useEffect, useState } from "react";
import toast from "react-hot-toast";
import ConfirmDialog from "../components/common/ConfirmDialog";
import EmptyState from "../components/common/EmptyState";
import ErrorAlert from "../components/common/ErrorAlert";
import { CardSkeleton } from "../components/common/LoadingSkeleton";
import Modal from "../components/common/Modal";
import { useAuth } from "../context/AuthContext";
import { extractErrorMessage } from "../services/api";
import { categoryService, recurringService } from "../services/index";
import { formatCurrency, formatDate } from "../utils/formatters";

export default function RecurringTransactions() {
  const { user } = useAuth();
  const [rules, setRules] = useState([]);
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [modalOpen, setModalOpen] = useState(false);
  const [editingRule, setEditingRule] = useState(null);
  const [deleting, setDeleting] = useState(null);
  const [submitting, setSubmitting] = useState(false);

  const [form, setForm] = useState({
    title: "",
    amount: "",
    type: "expense",
    category: "",
    frequency: "monthly",
    paymentMethod: "Bank Transfer",
    startDate: new Date().toISOString().slice(0, 10),
    description: "",
  });

  const loadData = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const [r, cats] = await Promise.all([
        recurringService.list(),
        categoryService.list(),
      ]);
      setRules(r || []);
      setCategories(cats || []);
    } catch (err) {
      setError(extractErrorMessage(err, "Unable to load recurring schedules."));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const filteredCats = categories.filter((c) => c.type === form.type);

  const openModal = () => {
    setEditingRule(null);
    const firstExp = categories.find((c) => c.type === "expense");
    setForm({
      title: "",
      amount: "",
      type: "expense",
      category: firstExp?._id || "",
      frequency: "monthly",
      paymentMethod: "Bank Transfer",
      startDate: new Date().toISOString().slice(0, 10),
      description: "",
    });
    setModalOpen(true);
  };

  const openEditModal = (rule) => {
    setEditingRule(rule);
    setForm({
      title: rule.title || "",
      amount: String(rule.amount || ""),
      type: rule.type || "expense",
      category: rule.category?._id || rule.category || "",
      frequency: rule.frequency || "monthly",
      paymentMethod: rule.paymentMethod || "Bank Transfer",
      startDate: rule.startDate ? new Date(rule.startDate).toISOString().slice(0, 10) : new Date().toISOString().slice(0, 10),
      description: rule.description || "",
    });
    setModalOpen(true);
  };

  const handleSave = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      const payload = {
        ...form,
        amount: Number(form.amount),
      };
      if (editingRule) {
        await recurringService.update(editingRule._id, payload);
        toast.success("Recurring schedule updated");
      } else {
        await recurringService.create(payload);
        toast.success("Recurring schedule created");
      }
      setModalOpen(false);
      setEditingRule(null);
      await loadData();
    } catch (err) {
      toast.error(extractErrorMessage(err, "Failed to save schedule."));
    } finally {
      setSubmitting(false);
    }
  };

  const handleToggle = async (rule) => {
    try {
      await recurringService.toggle(rule._id);
      toast.success(rule.isActive ? "Schedule paused" : "Schedule resumed");
      await loadData();
    } catch (err) {
      toast.error(extractErrorMessage(err, "Unable to update status."));
    }
  };

  const handleProcessDue = async () => {
    setSubmitting(true);
    try {
      const res = await recurringService.processDue();
      toast.success(res.message);
      await loadData();
    } catch (err) {
      toast.error(extractErrorMessage(err, "Failed to process due transactions."));
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async () => {
    if (!deleting) return;
    setSubmitting(true);
    try {
      await recurringService.remove(deleting._id);
      toast.success("Schedule deleted");
      setDeleting(null);
      await loadData();
    } catch (err) {
      toast.error(extractErrorMessage(err, "Failed to delete schedule."));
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
            Recurring Transactions
          </h1>
          <p className="text-sm text-slate-500 dark:text-slate-400">
            Automate salaries, rent, EMIs, and recurring subscriptions
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={handleProcessDue}
            disabled={submitting}
            className="btn px-4 py-2.5 border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 hover:bg-slate-50 dark:hover:bg-slate-800 text-xs sm:text-sm"
          >
            <RefreshCw className="w-4 h-4 text-indigo-600" />
            Run Due Now
          </button>
          <button
            type="button"
            onClick={openModal}
            className="btn px-4 py-2.5 bg-gradient-to-r from-indigo-600 to-cyan-600 text-white text-sm"
          >
            <Plus className="w-4 h-4" />
            Add Schedule
          </button>
        </div>
      </div>

      <ErrorAlert message={error} onRetry={loadData} />

      {loading ? (
        <CardSkeleton count={3} />
      ) : !rules.length ? (
        <EmptyState
          icon={Repeat}
          title="No recurring schedules configured"
          description="Set up automated monthly rent, salary credits, or subscriptions."
        />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {rules.map((r) => (
            <div key={r._id} className="card space-y-3">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <div className="flex items-center gap-2">
                    <h3 className="text-base font-bold text-slate-900 dark:text-white">
                      {r.title}
                    </h3>
                    <span
                      className={`px-2 py-0.5 rounded-full text-[10px] font-bold uppercase ${
                        r.isActive
                          ? "bg-emerald-100 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300"
                          : "bg-slate-200 text-slate-600 dark:bg-slate-800 dark:text-slate-400"
                      }`}
                    >
                      {r.isActive ? "Active" : "Paused"}
                    </span>
                  </div>
                  <p className="text-xs text-slate-500 dark:text-slate-400 capitalize mt-0.5">
                    {r.frequency} · {r.category?.name || "Uncategorized"} · {r.paymentMethod}
                  </p>
                </div>

                <span
                  className={`text-base font-extrabold ${
                    r.type === "income"
                      ? "text-emerald-600 dark:text-emerald-400"
                      : "text-rose-600 dark:text-rose-400"
                  }`}
                >
                  {r.type === "income" ? "+" : "-"}
                  {formatCurrency(r.amount, currency)}
                </span>
              </div>

              <div className="grid grid-cols-2 gap-2 text-xs text-slate-600 dark:text-slate-300 bg-slate-50 dark:bg-slate-800/60 p-3 rounded-xl">
                <div>
                  <p className="text-[11px] text-slate-400">Next Execution</p>
                  <p className="font-semibold">{formatDate(r.nextExecutionDate, dateFormat)}</p>
                </div>
                <div>
                  <p className="text-[11px] text-slate-400">Runs Recorded</p>
                  <p className="font-semibold">{r.executionCount || 0}</p>
                </div>
              </div>

              <div className="flex items-center justify-end gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => handleToggle(r)}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-semibold hover:bg-slate-50 dark:hover:bg-slate-800"
                >
                  {r.isActive ? (
                    <>
                      <Pause className="w-3.5 h-3.5" />
                      Pause
                    </>
                  ) : (
                    <>
                      <Play className="w-3.5 h-3.5" />
                      Resume
                    </>
                  )}
                </button>
                <button
                  type="button"
                  onClick={() => openEditModal(r)}
                  aria-label="Edit recurring schedule"
                  className="p-2 rounded-lg text-slate-400 hover:text-indigo-600 hover:bg-indigo-50 dark:hover:bg-indigo-950/40"
                >
                  <Edit3 className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() => setDeleting(r)}
                  aria-label="Delete recurring schedule"
                  className="p-2 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/40"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      <Modal
        isOpen={modalOpen}
        onClose={() => {
          setModalOpen(false);
          setEditingRule(null);
        }}
        title={editingRule ? "Edit Recurring Schedule" : "New Recurring Schedule"}
      >
        <form onSubmit={handleSave} className="space-y-4">
          <div className="grid grid-cols-2 gap-2 p-1 rounded-xl bg-slate-100 dark:bg-slate-800">
            {["expense", "income"].map((t) => (
              <button
                key={t}
                type="button"
                onClick={() => {
                  const first = categories.find((c) => c.type === t);
                  setForm((p) => ({ ...p, type: t, category: first?._id || "" }));
                }}
                className={`py-2 rounded-lg text-sm font-semibold capitalize ${
                  form.type === t ? "bg-indigo-600 text-white" : "text-slate-600 dark:text-slate-300"
                }`}
              >
                {t}
              </button>
            ))}
          </div>

          <div>
            <label className="block text-xs font-semibold mb-1.5">Title *</label>
            <input
              type="text"
              required
              value={form.title}
              onChange={(e) => setForm({ ...form, title: e.target.value })}
              placeholder="e.g., Apartment Rent, Monthly Salary"
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-sm"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold mb-1.5">Amount *</label>
              <input
                type="number"
                min="0.01"
                step="0.01"
                required
                value={form.amount}
                onChange={(e) => setForm({ ...form, amount: e.target.value })}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-sm"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold mb-1.5">Frequency *</label>
              <select
                value={form.frequency}
                onChange={(e) => setForm({ ...form, frequency: e.target.value })}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-sm"
              >
                <option value="daily">Daily</option>
                <option value="weekly">Weekly</option>
                <option value="monthly">Monthly</option>
                <option value="yearly">Yearly</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold mb-1.5">Category *</label>
              <select
                required
                value={form.category}
                onChange={(e) => setForm({ ...form, category: e.target.value })}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-sm"
              >
                {filteredCats.map((c) => (
                  <option key={c._id} value={c._id}>
                    {c.name}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold mb-1.5">Start Date *</label>
              <input
                type="date"
                required
                value={form.startDate}
                onChange={(e) => setForm({ ...form, startDate: e.target.value })}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-sm"
              />
            </div>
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
              className="px-5 py-2 rounded-xl bg-indigo-600 text-white text-sm font-semibold"
            >
              {submitting ? "Saving..." : editingRule ? "Update Schedule" : "Create Schedule"}
            </button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        isOpen={Boolean(deleting)}
        onClose={() => setDeleting(null)}
        onConfirm={handleDelete}
        title="Delete Recurring Schedule"
        message={`Delete recurring schedule "${deleting?.title}"? Previously generated transactions remain intact.`}
        loading={submitting}
      />
    </div>
  );
}
