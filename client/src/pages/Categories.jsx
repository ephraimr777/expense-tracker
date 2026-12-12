import { Edit3, FolderPlus, Trash2 } from "lucide-react";
import { useCallback, useEffect, useState } from "react";
import toast from "react-hot-toast";
import ConfirmDialog from "../components/common/ConfirmDialog";
import ErrorAlert from "../components/common/ErrorAlert";
import { CardSkeleton } from "../components/common/LoadingSkeleton";
import Modal from "../components/common/Modal";
import { useAuth } from "../context/AuthContext";
import { extractErrorMessage } from "../services/api";
import { categoryService } from "../services/index";
import { COLOR_SWATCHES, ICON_NAMES, getCategoryIcon } from "../utils/categoryIcons";
import { formatCurrency } from "../utils/formatters";

export default function Categories() {
  const { user } = useAuth();
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [deleting, setDeleting] = useState(null);
  const [submitting, setSubmitting] = useState(false);

  const [form, setForm] = useState({
    name: "",
    type: "expense",
    color: "#4F46E5",
    icon: "Tag",
  });

  const loadCategories = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const data = await categoryService.list();
      setCategories(data || []);
    } catch (err) {
      setError(extractErrorMessage(err, "Unable to fetch categories."));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadCategories();
  }, [loadCategories]);

  const openCreate = () => {
    setEditing(null);
    setForm({ name: "", type: "expense", color: "#4F46E5", icon: "Tag" });
    setModalOpen(true);
  };

  const openEdit = (cat) => {
    setEditing(cat);
    setForm({
      name: cat.name,
      type: cat.type,
      color: cat.color || "#4F46E5",
      icon: cat.icon || "Tag",
    });
    setModalOpen(true);
  };

  const handleSave = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      if (editing) {
        await categoryService.update(editing._id, {
          name: form.name,
          color: form.color,
          icon: form.icon,
        });
        toast.success("Category updated");
      } else {
        await categoryService.create(form);
        toast.success("Category created");
      }
      setModalOpen(false);
      await loadCategories();
    } catch (err) {
      toast.error(extractErrorMessage(err, "Failed to save category."));
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async () => {
    if (!deleting) return;
    setSubmitting(true);
    try {
      await categoryService.remove(deleting._id);
      toast.success("Category deleted");
      setDeleting(null);
      await loadCategories();
    } catch (err) {
      toast.error(extractErrorMessage(err, "Failed to delete category."));
    } finally {
      setSubmitting(false);
    }
  };

  const currency = user?.currency || "INR";
  const expenseCats = categories.filter((c) => c.type === "expense");
  const incomeCats = categories.filter((c) => c.type === "income");

  const CategoryGrid = ({ title, items }) => (
    <div className="space-y-3">
      <h2 className="text-base font-bold text-slate-900 dark:text-white">
        {title} ({items.length})
      </h2>
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
        {items.map((cat) => {
          const Icon = getCategoryIcon(cat.icon);
          return (
            <div key={cat._id} className="card flex flex-col justify-between gap-4">
              <div className="flex items-start justify-between gap-2">
                <div className="flex items-center gap-3 min-w-0">
                  <div
                    className="w-10 h-10 rounded-xl flex items-center justify-center text-white shrink-0"
                    style={{ backgroundColor: cat.color || "#4F46E5" }}
                  >
                    <Icon className="w-5 h-5" />
                  </div>
                  <div className="min-w-0">
                    <p className="font-bold text-sm text-slate-900 dark:text-white truncate">
                      {cat.name}
                    </p>
                    <p className="text-[11px] text-slate-500 dark:text-slate-400">
                      {cat.isDefault ? "Default" : "Custom"} · {cat.transactionCount || 0} txns
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-1 shrink-0">
                  <button
                    type="button"
                    onClick={() => openEdit(cat)}
                    aria-label={`Edit ${cat.name}`}
                    className="p-1.5 rounded-lg text-slate-400 hover:text-indigo-600 hover:bg-indigo-50 dark:hover:bg-indigo-950/40"
                  >
                    <Edit3 className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => setDeleting(cat)}
                    aria-label={`Delete ${cat.name}`}
                    className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/40"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
              <div className="pt-2 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between text-xs">
                <span className="text-slate-500 dark:text-slate-400">Total Volume</span>
                <span className="font-bold text-slate-800 dark:text-slate-200">
                  {formatCurrency(cat.totalVolume || 0, currency)}
                </span>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 dark:text-white">
            Categories
          </h1>
          <p className="text-sm text-slate-500 dark:text-slate-400">
            Organize income sources and expense buckets with custom icons and colors
          </p>
        </div>
        <button
          type="button"
          onClick={openCreate}
          className="btn px-4 py-2.5 bg-gradient-to-r from-indigo-600 to-cyan-600 text-white text-sm"
        >
          <FolderPlus className="w-4 h-4" />
          New Category
        </button>
      </div>

      <ErrorAlert message={error} onRetry={loadCategories} />

      {loading ? (
        <CardSkeleton count={4} />
      ) : (
        <div className="space-y-8">
          <CategoryGrid title="Expense Categories" items={expenseCats} />
          <CategoryGrid title="Income Categories" items={incomeCats} />
        </div>
      )}

      <Modal
        isOpen={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editing ? "Edit Category" : "Create Category"}
      >
        <form onSubmit={handleSave} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold mb-1.5">Category Name *</label>
            <input
              type="text"
              required
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
              placeholder="e.g., Subscriptions, Bonus"
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-sm"
            />
          </div>

          {!editing ? (
            <div>
              <label className="block text-xs font-semibold mb-1.5">Type *</label>
              <select
                value={form.type}
                onChange={(e) => setForm({ ...form, type: e.target.value })}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-sm"
              >
                <option value="expense">Expense</option>
                <option value="income">Income</option>
              </select>
            </div>
          ) : null}

          <div>
            <label className="block text-xs font-semibold mb-2">Color</label>
            <div className="flex flex-wrap gap-2">
              {COLOR_SWATCHES.map((hex) => (
                <button
                  key={hex}
                  type="button"
                  onClick={() => setForm({ ...form, color: hex })}
                  aria-label={`Select color ${hex}`}
                  className={`w-7 h-7 rounded-full border-2 transition ${
                    form.color === hex
                      ? "border-slate-900 dark:border-white scale-110"
                      : "border-transparent"
                  }`}
                  style={{ backgroundColor: hex }}
                />
              ))}
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold mb-2">Icon</label>
            <div className="grid grid-cols-7 gap-2">
              {ICON_NAMES.map((iconName) => {
                const Icon = getCategoryIcon(iconName);
                const selected = form.icon === iconName;
                return (
                  <button
                    key={iconName}
                    type="button"
                    onClick={() => setForm({ ...form, icon: iconName })}
                    title={iconName}
                    className={`p-2 rounded-xl flex items-center justify-center border transition ${
                      selected
                        ? "border-indigo-600 bg-indigo-50 dark:bg-indigo-950/60 text-indigo-600"
                        : "border-slate-200 dark:border-slate-700 text-slate-500"
                    }`}
                  >
                    <Icon className="w-4 h-4" />
                  </button>
                );
              })}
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
              className="px-5 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-semibold"
            >
              {submitting ? "Saving..." : "Save Category"}
            </button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        isOpen={Boolean(deleting)}
        onClose={() => setDeleting(null)}
        onConfirm={handleDelete}
        title="Delete Category"
        message={`Delete "${deleting?.name}"? Categories referenced by existing transactions cannot be removed until those transactions are reassigned.`}
        loading={submitting}
      />
    </div>
  );
}
