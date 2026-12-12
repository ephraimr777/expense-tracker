import {
  CalendarClock,
  CreditCard,
  Pause,
  Play,
  Plus,
  Sparkles,
  Trash2,
} from "lucide-react";
import { useCallback, useEffect, useState } from "react";
import toast from "react-hot-toast";
import ConfirmDialog from "../components/common/ConfirmDialog";
import EmptyState from "../components/common/EmptyState";
import ErrorAlert from "../components/common/ErrorAlert";
import { CardSkeleton } from "../components/common/LoadingSkeleton";
import Modal from "../components/common/Modal";
import { useAuth } from "../context/AuthContext";
import { extractErrorMessage } from "../services/api";
import { categoryService, subscriptionService } from "../services/index";
import { formatCurrency, formatDate, toDateInputValue } from "../utils/formatters";

export default function Subscriptions() {
  const { user } = useAuth();
  const [data, setData] = useState(null);
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [modalOpen, setModalOpen] = useState(false);
  const [deleting, setDeleting] = useState(null);
  const [saving, setSaving] = useState(false);

  const [form, setForm] = useState({
    title: "",
    provider: "",
    amount: "",
    category: "",
    frequency: "monthly",
    paymentMethod: "Card",
    nextExecutionDate: toDateInputValue(new Date()),
    description: "",
  });

  const loadData = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const [subOverview, cats] = await Promise.all([
        subscriptionService.list(),
        categoryService.list({ type: "expense" }),
      ]);
      setData(subOverview);
      setCategories(cats || []);
      if (cats?.length && !form.category) {
        setForm((p) => ({ ...p, category: cats[0]._id }));
      }
      window.dispatchEvent(new Event("notifications:refresh"));
    } catch (err) {
      setError(extractErrorMessage(err, "Unable to load subscriptions."));
    } finally {
      setLoading(false);
    }
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    loadData();
  }, [loadData]);

  const handleCreate = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      await subscriptionService.create({
        ...form,
        amount: Number(form.amount),
      });
      toast.success("Subscription tracked");
      setModalOpen(false);
      setForm({
        title: "",
        provider: "",
        amount: "",
        category: categories[0]?._id || "",
        frequency: "monthly",
        paymentMethod: "Card",
        nextExecutionDate: toDateInputValue(new Date()),
        description: "",
      });
      await loadData();
    } catch (err) {
      toast.error(extractErrorMessage(err, "Failed to save subscription."));
    } finally {
      setSaving(false);
    }
  };

  const handleTrackCandidate = async (candidate) => {
    const catId = candidate.category?._id || categories[0]?._id;
    if (!catId) {
      toast.error("Create an expense category first.");
      return;
    }
    const nextDate = new Date(candidate.lastPaidDate || Date.now());
    if (candidate.frequency === "weekly") nextDate.setUTCDate(nextDate.getUTCDate() + 7);
    else if (candidate.frequency === "yearly")
      nextDate.setUTCFullYear(nextDate.getUTCFullYear() + 1);
    else nextDate.setUTCMonth(nextDate.getUTCMonth() + 1);

    try {
      await subscriptionService.create({
        title: candidate.title,
        provider: candidate.title,
        amount: candidate.amount,
        category: catId,
        frequency: candidate.frequency,
        paymentMethod: candidate.paymentMethod || "Card",
        nextExecutionDate: nextDate.toISOString(),
        description: "Promoted from detected recurring expenses",
      });
      toast.success(`Added "${candidate.title}" to Subscriptions`);
      await loadData();
    } catch (err) {
      toast.error(extractErrorMessage(err, "Could not track candidate."));
    }
  };

  const handleToggle = async (id) => {
    try {
      const res = await subscriptionService.toggle(id);
      toast.success(res.message);
      await loadData();
    } catch (err) {
      toast.error(extractErrorMessage(err, "Unable to update subscription."));
    }
  };

  const handleDelete = async () => {
    if (!deleting) return;
    setSaving(true);
    try {
      await subscriptionService.remove(deleting._id);
      toast.success("Subscription deleted");
      setDeleting(null);
      await loadData();
    } catch (err) {
      toast.error(extractErrorMessage(err, "Failed to delete subscription."));
    } finally {
      setSaving(false);
    }
  };

  const currency = user?.currency || "INR";
  const dateFormat = user?.dateFormat || "YYYY-MM-DD";
  const summary = data?.summary || {};
  const subscriptions = data?.subscriptions || [];
  const candidates = data?.detectedCandidates || [];

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 dark:text-white">
            Subscription Manager
          </h1>
          <p className="text-sm text-slate-500 dark:text-slate-400">
            Track recurring subscriptions, renewal dates, and monthly vs annual commitments
          </p>
        </div>

        <button
          type="button"
          onClick={() => setModalOpen(true)}
          className="btn px-4 py-2.5 bg-gradient-to-r from-indigo-600 to-cyan-600 text-white text-sm"
        >
          <Plus className="w-4 h-4" />
          Add Subscription
        </button>
      </div>

      {/* KPI Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-4 gap-4">
        <div className="card py-4">
          <p className="text-xs font-semibold uppercase text-slate-500">Active Subscriptions</p>
          <p className="text-2xl font-bold text-slate-900 dark:text-white mt-1">
            {summary.activeCount || 0}
          </p>
        </div>
        <div className="card py-4">
          <p className="text-xs font-semibold uppercase text-slate-500">Monthly Cost</p>
          <p className="text-2xl font-bold text-indigo-600 dark:text-indigo-400 mt-1">
            {formatCurrency(summary.monthlyTotal || 0, currency)}
          </p>
        </div>
        <div className="card py-4">
          <p className="text-xs font-semibold uppercase text-slate-500">Annualized Cost</p>
          <p className="text-2xl font-bold text-rose-600 dark:text-rose-400 mt-1">
            {formatCurrency(summary.annualTotal || 0, currency)}
          </p>
        </div>
        <div className="card py-4">
          <p className="text-xs font-semibold uppercase text-slate-500">Renewing ≤ 14 Days</p>
          <p className="text-2xl font-bold text-amber-600 dark:text-amber-400 mt-1">
            {summary.upcomingCount || 0}
          </p>
        </div>
      </div>

      <ErrorAlert message={error} onRetry={loadData} />

      {candidates.length > 0 ? (
        <div className="card space-y-3 border-indigo-200 dark:border-indigo-900/70">
          <div className="flex items-center gap-2">
            <Sparkles className="w-4 h-4 text-indigo-600 dark:text-cyan-400" />
            <h2 className="text-sm font-bold text-slate-900 dark:text-white">
              Detected Repeating Payments From Your Ledger
            </h2>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
            {candidates.map((cand) => (
              <div
                key={`${cand.title}-${cand.frequency}`}
                className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 flex items-center justify-between gap-3"
              >
                <div className="min-w-0">
                  <p className="text-sm font-semibold text-slate-900 dark:text-white truncate">
                    {cand.title}
                  </p>
                  <p className="text-xs text-slate-500">
                    {formatCurrency(cand.amount, currency)} / {cand.frequency} · {cand.occurrences}{" "}
                    payments
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => handleTrackCandidate(cand)}
                  className="px-3 py-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold shrink-0"
                >
                  Track
                </button>
              </div>
            ))}
          </div>
        </div>
      ) : null}

      {loading ? (
        <CardSkeleton count={3} />
      ) : !subscriptions.length ? (
        <EmptyState
          icon={CreditCard}
          title="No tracked subscriptions yet"
          description="Add your recurring software, media, gym, or utility subscriptions to monitor monthly/annual costs and upcoming renewal alerts."
        />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {subscriptions.map((sub) => (
            <div key={sub._id} className="card space-y-3">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <h3 className="text-base font-bold text-slate-900 dark:text-white">
                      {sub.title}
                    </h3>
                    <span
                      className={`px-2 py-0.5 rounded-full text-[11px] font-semibold ${
                        sub.isActive
                          ? "bg-emerald-100 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300"
                          : "bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-400"
                      }`}
                    >
                      {sub.isActive ? "Active" : "Paused"}
                    </span>
                    {sub.dueSoon ? (
                      <span className="px-2 py-0.5 rounded-full text-[11px] font-semibold bg-amber-100 text-amber-700 dark:bg-amber-950/60 dark:text-amber-300">
                        Renews in {Math.max(0, sub.daysUntilRenewal)}d
                      </span>
                    ) : null}
                  </div>
                  <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                    {sub.provider || sub.category?.name} · {sub.frequency} · {sub.paymentMethod}
                  </p>
                </div>

                <p className="text-lg font-extrabold text-rose-600 dark:text-rose-400 shrink-0">
                  {formatCurrency(sub.amount, currency)}
                </p>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500 pt-2 border-t border-slate-100 dark:border-slate-800">
                <span className="flex items-center gap-1.5">
                  <CalendarClock className="w-3.5 h-3.5" />
                  Next Renewal: {formatDate(sub.nextExecutionDate, dateFormat)}
                </span>
                <span>
                  Monthly eq: {formatCurrency(sub.monthlyEquivalent, currency)} · Annual:{" "}
                  {formatCurrency(sub.annualEquivalent, currency)}
                </span>
              </div>

              <div className="flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => handleToggle(sub._id)}
                  className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-semibold hover:bg-slate-50 dark:hover:bg-slate-800"
                >
                  {sub.isActive ? (
                    <>
                      <Pause className="w-3.5 h-3.5" /> Pause
                    </>
                  ) : (
                    <>
                      <Play className="w-3.5 h-3.5" /> Resume
                    </>
                  )}
                </button>
                <button
                  type="button"
                  onClick={() => setDeleting(sub)}
                  aria-label="Delete subscription"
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
        onClose={() => setModalOpen(false)}
        title="Add Tracked Subscription"
      >
        <form onSubmit={handleCreate} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="sm:col-span-2">
              <label className="block text-xs font-semibold mb-1">Subscription Name *</label>
              <input
                type="text"
                required
                value={form.title}
                onChange={(e) => setForm({ ...form, title: e.target.value })}
                placeholder="e.g., Netflix Premium, Cloud Hosting"
                className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-sm"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold mb-1">Amount *</label>
              <input
                type="number"
                step="0.01"
                min="0.01"
                required
                value={form.amount}
                onChange={(e) => setForm({ ...form, amount: e.target.value })}
                className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-sm"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold mb-1">Billing Cycle</label>
              <select
                value={form.frequency}
                onChange={(e) => setForm({ ...form, frequency: e.target.value })}
                className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-sm"
              >
                <option value="weekly">Weekly</option>
                <option value="monthly">Monthly</option>
                <option value="yearly">Yearly</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold mb-1">Category *</label>
              <select
                required
                value={form.category}
                onChange={(e) => setForm({ ...form, category: e.target.value })}
                className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-sm"
              >
                {categories.map((c) => (
                  <option key={c._id} value={c._id}>
                    {c.name}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold mb-1">Next Renewal Date *</label>
              <input
                type="date"
                required
                value={form.nextExecutionDate}
                onChange={(e) => setForm({ ...form, nextExecutionDate: e.target.value })}
                className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-sm"
              />
            </div>
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setModalOpen(false)}
              className="px-4 py-2 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-semibold"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              className="px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold"
            >
              {saving ? "Saving..." : "Save Subscription"}
            </button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        isOpen={Boolean(deleting)}
        onClose={() => setDeleting(null)}
        onConfirm={handleDelete}
        title="Delete Subscription"
        message={`Remove "${deleting?.title}" from your tracked subscriptions?`}
        loading={saving}
      />
    </div>
  );
}
