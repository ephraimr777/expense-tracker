import { Download } from "lucide-react";
import Papa from "papaparse";
import toast from "react-hot-toast";

function safeCsvCell(value) {
  const str = String(value ?? "");
  return /^[=+\-@\t\r]/.test(str) ? `'${str}` : str;
}

export default function ExportButton({
  transactions = [],
  filename = "expense-tracker-report.csv",
  label = "Export CSV",
}) {
  const handleExport = () => {
    if (!transactions.length) {
      toast.error("No transactions available to export.");
      return;
    }

    const rows = transactions.map((tx) => ({
      Date: new Date(tx.date).toISOString().slice(0, 10),
      Title: safeCsvCell(tx.title),
      Type: tx.type,
      Category: safeCsvCell(tx.category?.name || "Uncategorized"),
      PaymentMethod: safeCsvCell(tx.paymentMethod || "UPI"),
      Amount: Number(tx.amount).toFixed(2),
      Description: safeCsvCell(tx.description || ""),
    }));

    const csv = Papa.unparse(rows);
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.setAttribute("download", filename);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
    toast.success("CSV report downloaded");
  };

  return (
    <button
      type="button"
      onClick={handleExport}
      className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 hover:bg-slate-50 dark:hover:bg-slate-800 text-xs sm:text-sm font-semibold text-slate-700 dark:text-slate-200 transition"
    >
      <Download className="w-4 h-4 text-indigo-600 dark:text-indigo-400" />
      {label}
    </button>
  );
}
