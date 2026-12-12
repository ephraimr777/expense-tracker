import { Upload } from "lucide-react";
import { useEffect, useState } from "react";
import { toDateInputValue } from "../../utils/formatters";

const PAYMENT_METHODS = ["UPI", "Card", "Bank Transfer", "Cash", "Wallet", "Other"];

export default function TransactionForm({
  initialData = null,
  categories = [],
  onSubmit,
  onCancel,
  submitting = false,
}) {
  const [form, setForm] = useState({
    title: initialData?.title || "",
    amount: initialData?.amount ? String(initialData.amount) : "",
    type: initialData?.type || "expense",
    category: initialData?.category?._id || initialData?.category || "",
    date: toDateInputValue(initialData?.date),
    paymentMethod: initialData?.paymentMethod || "UPI",
    description: initialData?.description || "",
    notes: initialData?.notes || "",
  });
  const [receiptFile, setReceiptFile] = useState(null);
  const [validationError, setValidationError] = useState("");

  const filteredCategories = categories.filter((c) => c.type === form.type);

  useEffect(() => {
    if (!filteredCategories.length) return;
    const exists = filteredCategories.some((c) => c._id === form.category);
    if (!exists) {
      setForm((prev) => ({ ...prev, category: filteredCategories[0]._id }));
    }
  }, [form.type, categories]); // eslint-disable-line react-hooks/exhaustive-deps

  const handleSubmit = (e) => {
    e.preventDefault();
    setValidationError("");

    if (!form.title.trim()) {
      setValidationError("Please enter a transaction title.");
      return;
    }
    const amt = Number(form.amount);
    if (!amt || amt <= 0) {
      setValidationError("Amount must be greater than 0.");
      return;
    }
    if (!form.category) {
      setValidationError("Please select a category.");
      return;
    }

    onSubmit(
      {
        title: form.title.trim(),
        amount: amt,
        type: form.type,
        category: form.category,
        date: form.date,
        paymentMethod: form.paymentMethod,
        description: form.description.trim(),
        notes: form.notes.trim(),
      },
      receiptFile
    );
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      {validationError ? (
        <div className="p-3 rounded-xl bg-rose-50 dark:bg-rose-950/50 border border-rose-200 dark:border-rose-900 text-xs font-medium text-rose-700 dark:text-rose-300">
          {validationError}
        </div>
      ) : null}

      <div className="grid grid-cols-2 gap-2 p-1 rounded-xl bg-slate-100 dark:bg-slate-800">
        {["expense", "income"].map((t) => (
          <button
            key={t}
            type="button"
            onClick={() => setForm((p) => ({ ...p, type: t }))}
            className={`py-2 rounded-lg text-sm font-semibold capitalize transition ${
              form.type === t
                ? t === "income"
                  ? "bg-emerald-600 text-white shadow-xs"
                  : "bg-rose-600 text-white shadow-xs"
                : "text-slate-600 dark:text-slate-300"
            }`}
          >
            {t}
          </button>
        ))}
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div className="sm:col-span-2">
          <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
            Title *
          </label>
          <input
            type="text"
            required
            value={form.title}
            onChange={(e) => setForm({ ...form, title: e.target.value })}
            placeholder="e.g., Monthly Groceries, Freelance Milestone"
            className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
          />
        </div>

        <div>
          <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
            Amount *
          </label>
          <input
            type="number"
            step="0.01"
            min="0.01"
            required
            value={form.amount}
            onChange={(e) => setForm({ ...form, amount: e.target.value })}
            placeholder="0.00"
            className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
          />
        </div>

        <div>
          <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
            Date *
          </label>
          <input
            type="date"
            required
            value={form.date}
            onChange={(e) => setForm({ ...form, date: e.target.value })}
            className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
          />
        </div>

        <div>
          <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
            Category *
          </label>
          <select
            required
            value={form.category}
            onChange={(e) => setForm({ ...form, category: e.target.value })}
            className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
          >
            {filteredCategories.map((c) => (
              <option key={c._id} value={c._id}>
                {c.name}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
            Payment Method
          </label>
          <select
            value={form.paymentMethod}
            onChange={(e) => setForm({ ...form, paymentMethod: e.target.value })}
            className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
          >
            {PAYMENT_METHODS.map((m) => (
              <option key={m} value={m}>
                {m}
              </option>
            ))}
          </select>
        </div>

        <div className="sm:col-span-2">
          <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
            Description
          </label>
          <input
            type="text"
            value={form.description}
            onChange={(e) => setForm({ ...form, description: e.target.value })}
            placeholder="Brief merchant or context note"
            className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
          />
        </div>

        <div className="sm:col-span-2">
          <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
            Notes
          </label>
          <textarea
            rows={2}
            value={form.notes}
            onChange={(e) => setForm({ ...form, notes: e.target.value })}
            placeholder="Optional detailed notes..."
            className="w-full px-3.5 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
          />
        </div>

        <div className="sm:col-span-2">
          <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
            Receipt Attachment (Optional · PNG, JPG, WEBP, PDF up to 5MB)
          </label>
          <label className="flex items-center gap-3 px-4 py-3 rounded-xl border border-dashed border-slate-300 dark:border-slate-700 hover:border-indigo-500 cursor-pointer text-xs text-slate-600 dark:text-slate-300">
            <Upload className="w-4 h-4 text-indigo-600" />
            <span>
              {receiptFile
                ? receiptFile.name
                : initialData?.receiptUrl
                ? "Replace existing receipt attachment"
                : "Choose receipt image or PDF"}
            </span>
            <input
              type="file"
              accept="image/png,image/jpeg,image/webp,application/pdf"
              className="hidden"
              onChange={(e) => setReceiptFile(e.target.files?.[0] || null)}
            />
          </label>
        </div>
      </div>

      <div className="flex justify-end gap-3 pt-2">
        {onCancel ? (
          <button
            type="button"
            onClick={onCancel}
            className="px-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 text-sm font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800"
          >
            Cancel
          </button>
        ) : null}
        <button
          type="submit"
          disabled={submitting}
          className="px-5 py-2.5 rounded-xl bg-gradient-to-r from-indigo-600 to-cyan-600 hover:from-indigo-700 hover:to-cyan-700 text-white text-sm font-semibold shadow-md shadow-indigo-500/20 disabled:opacity-60"
        >
          {submitting
            ? "Saving..."
            : initialData
            ? "Update Transaction"
            : "Save Transaction"}
        </button>
      </div>
    </form>
  );
}
