import { AlertTriangle, CheckCircle2, FileScan, Loader2, Upload } from "lucide-react";
import { useState } from "react";
import toast from "react-hot-toast";
import Modal from "../common/Modal";
import { extractErrorMessage } from "../../services/api";
import { transactionService } from "../../services/index";
import { formatCurrency } from "../../utils/formatters";

const PAYMENT_METHODS = ["UPI", "Card", "Bank Transfer", "Cash", "Wallet", "Other"];

export default function ReceiptScannerModal({
  isOpen,
  onClose,
  categories = [],
  currency = "INR",
  onSaved,
}) {
  const [file, setFile] = useState(null);
  const [scanning, setScanning] = useState(false);
  const [saving, setSaving] = useState(false);
  const [scanResult, setScanResult] = useState(null);
  const [duplicateWarning, setDuplicateWarning] = useState(null);
  const [form, setForm] = useState({
    title: "",
    amount: "",
    date: new Date().toISOString().slice(0, 10),
    category: "",
    paymentMethod: "UPI",
    description: "",
  });

  const expenseCategories = categories.filter((c) => c.type === "expense");

  const resetAll = () => {
    setFile(null);
    setScanning(false);
    setSaving(false);
    setScanResult(null);
    setDuplicateWarning(null);
    setForm({
      title: "",
      amount: "",
      date: new Date().toISOString().slice(0, 10),
      category: expenseCategories[0]?._id || "",
      paymentMethod: "UPI",
      description: "",
    });
  };

  const handleClose = () => {
    resetAll();
    onClose();
  };

  const handleFileChange = async (selectedFile) => {
    if (!selectedFile) return;
    setFile(selectedFile);
    setScanning(true);
    setDuplicateWarning(null);
    try {
      const result = await transactionService.scanReceipt(selectedFile);
      setScanResult(result);
      setForm({
        title: result.extracted?.title || "",
        amount: result.extracted?.amount ? String(result.extracted.amount) : "",
        date: result.extracted?.date || new Date().toISOString().slice(0, 10),
        category: result.extracted?.category || expenseCategories[0]?._id || "",
        paymentMethod: result.extracted?.paymentMethod || "UPI",
        description: result.extracted?.description || "",
      });
      if (result.duplicateCheck?.isDuplicate) {
        setDuplicateWarning(result.duplicateCheck.matches || []);
      }
    } catch (err) {
      toast.error(extractErrorMessage(err, "Unable to scan receipt."));
    } finally {
      setScanning(false);
    }
  };

  const submitTransaction = async (allowDuplicate = false) => {
    if (!form.title.trim() || !Number(form.amount) || !form.category) {
      toast.error("Please verify title, amount, and expense category before saving.");
      return;
    }
    setSaving(true);
    try {
      await transactionService.create(
        {
          title: form.title.trim(),
          amount: Number(form.amount),
          type: "expense",
          category: form.category,
          date: form.date,
          paymentMethod: form.paymentMethod,
          description: form.description.trim(),
          receiptHash: scanResult?.receiptHash || null,
          allowDuplicate,
        },
        file
      );
      toast.success("Scanned receipt saved as transaction");
      handleClose();
      onSaved?.();
    } catch (err) {
      if (err?.response?.status === 409 && err?.response?.data?.potentialDuplicate) {
        setDuplicateWarning(err.response.data.duplicates || []);
        toast.error("Duplicate receipt detected. Review warning below.");
      } else {
        toast.error(extractErrorMessage(err, "Failed to save scanned receipt."));
      }
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={handleClose}
      title="Smart Receipt Scanner"
      subtitle="Upload a receipt image or PDF to extract fields, verify details, and avoid duplicates"
    >
      <div className="space-y-4">
        <label className="flex flex-col items-center justify-center gap-2 p-5 rounded-2xl border-2 border-dashed border-slate-300 dark:border-slate-700 hover:border-indigo-500 cursor-pointer bg-slate-50 dark:bg-slate-800/40 text-center">
          {scanning ? (
            <>
              <Loader2 className="w-7 h-7 text-indigo-600 animate-spin" />
              <span className="text-xs font-semibold text-indigo-600">
                Running OCR extraction & duplicate check...
              </span>
            </>
          ) : (
            <>
              <Upload className="w-7 h-7 text-indigo-600" />
              <span className="text-sm font-semibold text-slate-800 dark:text-slate-100">
                {file ? file.name : "Upload receipt image (PNG, JPG, WEBP) or PDF"}
              </span>
              <span className="text-[11px] text-slate-500">
                Fields can be reviewed and edited before creating any transaction
              </span>
            </>
          )}
          <input
            type="file"
            accept="image/png,image/jpeg,image/webp,application/pdf"
            className="hidden"
            onChange={(e) => handleFileChange(e.target.files?.[0])}
          />
        </label>

        {scanResult ? (
          <>
            <div className="flex flex-wrap items-center justify-between gap-2 px-3 py-2 rounded-xl bg-indigo-50 dark:bg-indigo-950/40 text-xs">
              <span className="flex items-center gap-1.5 font-semibold text-indigo-700 dark:text-indigo-300">
                <FileScan className="w-4 h-4" />
                Engine: {scanResult.ocrEngine}
              </span>
              <span className="text-indigo-600 dark:text-indigo-300">
                {scanResult.confidence > 0
                  ? `Confidence: ${scanResult.confidence}%`
                  : "Manual field verification"}
              </span>
            </div>

            {duplicateWarning?.length > 0 ? (
              <div className="p-3.5 rounded-xl bg-amber-50 dark:bg-amber-950/40 border border-amber-300 dark:border-amber-800 space-y-2">
                <div className="flex items-start gap-2 text-xs text-amber-900 dark:text-amber-200">
                  <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
                  <div>
                    <p className="font-bold">Potential Duplicate Detected</p>
                    <p>
                      A matching receipt or expense already exists ({duplicateWarning[0].title} ·{" "}
                      {formatCurrency(duplicateWarning[0].amount, currency)}).
                    </p>
                  </div>
                </div>
              </div>
            ) : (
              <div className="p-2.5 rounded-xl bg-emerald-50 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-900 flex items-center gap-2 text-xs text-emerald-700 dark:text-emerald-300">
                <CheckCircle2 className="w-4 h-4 shrink-0" />
                <span>No duplicate receipt detected. Verify fields and save below.</span>
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="sm:col-span-2">
                <label className="block text-xs font-semibold mb-1">Merchant / Title *</label>
                <input
                  type="text"
                  value={form.title}
                  onChange={(e) => setForm({ ...form, title: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-sm"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold mb-1">Amount *</label>
                <input
                  type="number"
                  step="0.01"
                  min="0.01"
                  value={form.amount}
                  onChange={(e) => setForm({ ...form, amount: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-sm"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold mb-1">Date *</label>
                <input
                  type="date"
                  value={form.date}
                  onChange={(e) => setForm({ ...form, date: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-sm"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold mb-1">Category *</label>
                <select
                  value={form.category}
                  onChange={(e) => setForm({ ...form, category: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-sm"
                >
                  {expenseCategories.map((c) => (
                    <option key={c._id} value={c._id}>
                      {c.name}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold mb-1">Payment Method</label>
                <select
                  value={form.paymentMethod}
                  onChange={(e) => setForm({ ...form, paymentMethod: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-sm"
                >
                  {PAYMENT_METHODS.map((m) => (
                    <option key={m} value={m}>
                      {m}
                    </option>
                  ))}
                </select>
              </div>

              <div className="sm:col-span-2">
                <label className="block text-xs font-semibold mb-1">Notes / Description</label>
                <input
                  type="text"
                  value={form.description}
                  onChange={(e) => setForm({ ...form, description: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-sm"
                />
              </div>
            </div>

            {scanResult.rawText ? (
              <details className="text-xs text-slate-500">
                <summary className="cursor-pointer font-semibold">View raw extracted OCR text</summary>
                <pre className="mt-2 p-2.5 rounded-xl bg-slate-100 dark:bg-slate-800 whitespace-pre-wrap text-[11px] max-h-28 overflow-y-auto">
                  {scanResult.rawText}
                </pre>
              </details>
            ) : null}

            <div className="flex flex-wrap justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={handleClose}
                className="px-4 py-2 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-semibold"
              >
                Cancel
              </button>
              {duplicateWarning?.length > 0 ? (
                <button
                  type="button"
                  disabled={saving}
                  onClick={() => submitTransaction(true)}
                  className="px-4 py-2 rounded-xl bg-amber-600 hover:bg-amber-700 text-white text-xs font-semibold disabled:opacity-60"
                >
                  {saving ? "Saving..." : "Save Anyway (Override Duplicate)"}
                </button>
              ) : (
                <button
                  type="button"
                  disabled={saving}
                  onClick={() => submitTransaction(false)}
                  className="px-4 py-2 rounded-xl bg-gradient-to-r from-indigo-600 to-cyan-600 text-white text-xs font-semibold disabled:opacity-60"
                >
                  {saving ? "Saving..." : "Verify & Save Transaction"}
                </button>
              )}
            </div>
          </>
        ) : null}
      </div>
    </Modal>
  );
}
