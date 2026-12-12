import { Award, Plus, ShieldCheck, Trash2, Trophy, Zap } from "lucide-react";
import { useCallback, useEffect, useState } from "react";
import toast from "react-hot-toast";
import ConfirmDialog from "../components/common/ConfirmDialog";
import EmptyState from "../components/common/EmptyState";
import ErrorAlert from "../components/common/ErrorAlert";
import { CardSkeleton } from "../components/common/LoadingSkeleton";
import Modal from "../components/common/Modal";
import { useAuth } from "../context/AuthContext";
import { extractErrorMessage } from "../services/api";
import { categoryService, challengeService } from "../services/index";
import { formatCurrency, formatDate, toDateInputValue } from "../utils/formatters";

const BADGE_ICONS = {
  Trophy,
  Zap,
  ShieldCheck,
  Award,
};

export default function Challenges() {
  const { user } = useAuth();
  const [data, setData] = useState(null);
  const [presets, setPresets] = useState([]);
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [modalOpen, setModalOpen] = useState(false);
  const [deleting, setDeleting] = useState(null);
  const [saving, setSaving] = useState(false);

  const now = new Date();
  const nextWeek = new Date(now.getTime() + 7 * 24 * 60 * 60 * 1000);

  const [form, setForm] = useState({
    title: "",
    description: "",
    type: "weekly_savings",
    targetAmount: "3000",
    category: "",
    startDate: toDateInputValue(now),
    endDate: toDateInputValue(nextWeek),
    badgeName: "Weekly Saver",
    badgeIcon: "Zap",
  });

  const loadData = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const [challengeData, presetList, cats] = await Promise.all([
        challengeService.list(),
        challengeService.presets(),
        categoryService.list({ type: "expense" }),
      ]);
      setData(challengeData);
      setPresets(presetList || []);
      setCategories(cats || []);
      window.dispatchEvent(new Event("notifications:refresh"));
    } catch (err) {
      setError(extractErrorMessage(err, "Unable to load financial challenges."));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const handleCreate = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      await challengeService.create({
        ...form,
        targetAmount: Number(form.targetAmount),
        category: form.type === "monthly_spending_limit" && form.category ? form.category : null,
      });
      toast.success("Financial challenge started");
      setModalOpen(false);
      await loadData();
    } catch (err) {
      toast.error(extractErrorMessage(err, "Unable to create challenge."));
    } finally {
      setSaving(false);
    }
  };

  const handleStartPreset = async (preset) => {
    try {
      await challengeService.create({
        title: preset.title,
        description: preset.description,
        type: preset.type,
        targetAmount: preset.targetAmount,
        startDate: preset.startDate,
        endDate: preset.endDate,
        badgeName: preset.badgeName,
        badgeIcon: preset.badgeIcon,
      });
      toast.success(`Started "${preset.title}"`);
      await loadData();
    } catch (err) {
      toast.error(extractErrorMessage(err, "Failed to start preset challenge."));
    }
  };

  const handleDelete = async () => {
    if (!deleting) return;
    setSaving(true);
    try {
      await challengeService.remove(deleting._id);
      toast.success("Challenge deleted");
      setDeleting(null);
      await loadData();
    } catch (err) {
      toast.error(extractErrorMessage(err, "Failed to delete challenge."));
    } finally {
      setSaving(false);
    }
  };

  const currency = user?.currency || "INR";
  const dateFormat = user?.dateFormat || "YYYY-MM-DD";
  const challenges = data?.challenges || [];
  const badges = data?.badges || [];
  const summary = data?.summary || {};

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 dark:text-white">
            Financial Challenges & Badges
          </h1>
          <p className="text-sm text-slate-500 dark:text-slate-400">
            Weekly savings sprints, monthly spending caps, and milestone badges backed by real records
          </p>
        </div>

        <button
          type="button"
          onClick={() => setModalOpen(true)}
          className="btn px-4 py-2.5 bg-gradient-to-r from-indigo-600 to-cyan-600 text-white text-sm"
        >
          <Plus className="w-4 h-4" />
          New Challenge
        </button>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="card py-4">
          <p className="text-xs font-semibold uppercase text-slate-500">Active Challenges</p>
          <p className="text-2xl font-bold text-indigo-600 dark:text-indigo-400 mt-1">
            {summary.activeCount || 0}
          </p>
        </div>
        <div className="card py-4">
          <p className="text-xs font-semibold uppercase text-slate-500">Completed</p>
          <p className="text-2xl font-bold text-emerald-600 dark:text-emerald-400 mt-1">
            {summary.completedCount || 0}
          </p>
        </div>
        <div className="card py-4">
          <p className="text-xs font-semibold uppercase text-slate-500">Earned Badges</p>
          <p className="text-2xl font-bold text-amber-600 dark:text-amber-400 mt-1">
            {summary.badgeCount || 0}
          </p>
        </div>
      </div>

      <ErrorAlert message={error} onRetry={loadData} />

      {/* Earned Badges Shelf */}
      <div className="card space-y-3">
        <h2 className="text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
          <Trophy className="w-5 h-5 text-amber-500" />
          Achievement Badges
        </h2>
        {badges.length === 0 ? (
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Complete a financial challenge to unlock your first achievement badge.
          </p>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {badges.map((b) => {
              const Icon = BADGE_ICONS[b.badgeIcon] || Award;
              return (
                <div
                  key={b.challengeId}
                  className="p-3.5 rounded-xl bg-amber-50/70 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-900 flex items-center gap-3"
                >
                  <div className="p-2.5 rounded-xl bg-amber-500 text-white shrink-0">
                    <Icon className="w-5 h-5" />
                  </div>
                  <div className="min-w-0">
                    <p className="text-sm font-bold text-slate-900 dark:text-white truncate">
                      {b.badgeName}
                    </p>
                    <p className="text-[11px] text-slate-600 dark:text-slate-300 truncate">
                      {b.challengeTitle}
                    </p>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Quick Start Presets */}
      {presets.length > 0 ? (
        <div className="card space-y-3">
          <h2 className="text-sm font-bold text-slate-900 dark:text-white">
            Recommended Challenge Templates
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            {presets.map((p) => (
              <div
                key={p.key}
                className="p-4 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 flex flex-col justify-between gap-3"
              >
                <div>
                  <p className="text-sm font-bold text-slate-900 dark:text-white">{p.title}</p>
                  <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                    {p.description}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => handleStartPreset(p)}
                  className="px-3 py-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold self-start"
                >
                  Start Challenge
                </button>
              </div>
            ))}
          </div>
        </div>
      ) : null}

      {/* Active & Historical Challenges */}
      {loading ? (
        <CardSkeleton count={2} />
      ) : !challenges.length ? (
        <EmptyState
          icon={Trophy}
          title="No challenges active yet"
          description="Start a preset template above or create a custom savings or spending-cap challenge."
        />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {challenges.map((ch) => {
            const isLimit = ch.type === "monthly_spending_limit";
            const statusColor =
              ch.status === "completed"
                ? "bg-emerald-100 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300"
                : ch.status === "failed"
                ? "bg-rose-100 text-rose-700 dark:bg-rose-950/60 dark:text-rose-300"
                : "bg-indigo-100 text-indigo-700 dark:bg-indigo-950/60 dark:text-indigo-300";

            const barColor =
              ch.status === "completed"
                ? "bg-emerald-500"
                : ch.status === "failed"
                ? "bg-rose-500"
                : isLimit && ch.progressPercentage > 85
                ? "bg-amber-500"
                : "bg-indigo-600";

            return (
              <div key={ch._id} className="card space-y-3">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <h3 className="text-base font-bold text-slate-900 dark:text-white">
                        {ch.title}
                      </h3>
                      <span className={`px-2 py-0.5 rounded-full text-[11px] font-semibold capitalize ${statusColor}`}>
                        {ch.status}
                      </span>
                    </div>
                    <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                      {ch.description || ch.type.replace(/_/g, " ")}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setDeleting(ch)}
                    aria-label="Delete challenge"
                    className="p-2 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/40"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>

                <div className="space-y-1.5">
                  <div className="flex items-center justify-between text-xs font-semibold">
                    <span className="text-slate-600 dark:text-slate-300">
                      {isLimit ? "Spent" : "Progress"}:{" "}
                      {formatCurrency(ch.currentProgress, currency)} /{" "}
                      {formatCurrency(ch.targetAmount, currency)}
                    </span>
                    <span>{ch.progressPercentage}%</span>
                  </div>
                  <div className="h-2.5 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                    <div
                      className={`h-full rounded-full transition-all ${barColor}`}
                      style={{ width: `${Math.min(100, ch.progressPercentage)}%` }}
                    />
                  </div>
                </div>

                <div className="flex items-center justify-between text-[11px] text-slate-500 pt-1">
                  <span>
                    {formatDate(ch.startDate, dateFormat)} → {formatDate(ch.endDate, dateFormat)}
                  </span>
                  <span className="font-semibold text-amber-600 dark:text-amber-400">
                    Badge: {ch.badgeName}
                  </span>
                </div>
              </div>
            );
          })}
        </div>
      )}

      <Modal
        isOpen={modalOpen}
        onClose={() => setModalOpen(false)}
        title="Create Financial Challenge"
      >
        <form onSubmit={handleCreate} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="sm:col-span-2">
              <label className="block text-xs font-semibold mb-1">Challenge Title *</label>
              <input
                type="text"
                required
                value={form.title}
                onChange={(e) => setForm({ ...form, title: e.target.value })}
                placeholder="e.g., 7-Day Savings Sprint"
                className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-sm"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold mb-1">Challenge Type</label>
              <select
                value={form.type}
                onChange={(e) => setForm({ ...form, type: e.target.value })}
                className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-sm"
              >
                <option value="weekly_savings">Weekly Savings Target</option>
                <option value="monthly_spending_limit">Monthly Spending Limit</option>
                <option value="savings_milestone">Savings Goal Milestone</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold mb-1">Target Amount *</label>
              <input
                type="number"
                step="1"
                min="1"
                required
                value={form.targetAmount}
                onChange={(e) => setForm({ ...form, targetAmount: e.target.value })}
                className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-sm"
              />
            </div>

            {form.type === "monthly_spending_limit" ? (
              <div className="sm:col-span-2">
                <label className="block text-xs font-semibold mb-1">
                  Optional Category Scope (leave blank for all expenses)
                </label>
                <select
                  value={form.category}
                  onChange={(e) => setForm({ ...form, category: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-sm"
                >
                  <option value="">All Expense Categories</option>
                  {categories.map((c) => (
                    <option key={c._id} value={c._id}>
                      {c.name}
                    </option>
                  ))}
                </select>
              </div>
            ) : null}

            <div>
              <label className="block text-xs font-semibold mb-1">Start Date *</label>
              <input
                type="date"
                required
                value={form.startDate}
                onChange={(e) => setForm({ ...form, startDate: e.target.value })}
                className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-sm"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold mb-1">End Date *</label>
              <input
                type="date"
                required
                value={form.endDate}
                onChange={(e) => setForm({ ...form, endDate: e.target.value })}
                className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-sm"
              />
            </div>

            <div className="sm:col-span-2">
              <label className="block text-xs font-semibold mb-1">Badge Name</label>
              <input
                type="text"
                value={form.badgeName}
                onChange={(e) => setForm({ ...form, badgeName: e.target.value })}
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
              {saving ? "Creating..." : "Create Challenge"}
            </button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        isOpen={Boolean(deleting)}
        onClose={() => setDeleting(null)}
        onConfirm={handleDelete}
        title="Delete Challenge"
        message={`Delete challenge "${deleting?.title}"?`}
        loading={saving}
      />
    </div>
  );
}
