import jsPDF from "jspdf";
import autoTable from "jspdf-autotable";
import { FileDown } from "lucide-react";
import toast from "react-hot-toast";
import { formatCurrency, formatDate } from "../../utils/formatters";

function formatPdfCurrency(amount, currency) {
  return formatCurrency(amount, currency).replace(/₹\s?/g, "Rs. ");
}

export default function ExportPDF({
  transactions = [],
  summary = {},
  reportLabel = "Financial Summary Report",
  currency = "INR",
  dateFormat = "YYYY-MM-DD",
  userName = "User",
  filename = "expense-tracker-statement.pdf",
  label = "Export PDF",
}) {
  const handlePdfExport = () => {
    if (!transactions.length) {
      toast.error("No transactions available to export as PDF.");
      return;
    }

    const doc = new jsPDF({ orientation: "portrait", unit: "pt", format: "a4" });

    // Header Banner
    doc.setFillColor(79, 70, 229);
    doc.rect(0, 0, doc.internal.pageSize.getWidth(), 78, "F");

    doc.setTextColor(255, 255, 255);
    doc.setFontSize(18);
    doc.setFont("helvetica", "bold");
    doc.text("Smart Expense Tracker — Financial Report", 40, 34);

    doc.setFontSize(10);
    doc.setFont("helvetica", "normal");
    doc.text(`${reportLabel}  |  Prepared for: ${userName}  |  E_SHAWN PROJECTS`, 40, 54);

    // Summary Strip
    doc.setTextColor(15, 23, 42);
    doc.setFontSize(11);
    doc.setFont("helvetica", "bold");
    const inc = formatPdfCurrency(summary.totalIncome || 0, currency);
    const exp = formatPdfCurrency(summary.totalExpenses || 0, currency);
    const net = formatPdfCurrency(summary.netSavings ?? 0, currency);
    doc.text(`Total Income: ${inc}    |    Total Expenses: ${exp}    |    Net: ${net}`, 40, 105);

    const tableRows = transactions.map((tx) => [
      formatDate(tx.date, dateFormat),
      tx.title,
      tx.type.toUpperCase(),
      tx.category?.name || "Uncategorized",
      tx.paymentMethod || "UPI",
      formatPdfCurrency(tx.amount, currency),
    ]);

    autoTable(doc, {
      startY: 122,
      head: [["Date", "Title", "Type", "Category", "Method", "Amount"]],
      body: tableRows,
      styles: { fontSize: 9, cellPadding: 6 },
      headStyles: { fillColor: [79, 70, 229], textColor: 255, fontStyle: "bold" },
      alternateRowStyles: { fillColor: [248, 250, 252] },
    });

    doc.save(filename);
    toast.success("PDF report downloaded");
  };

  return (
    <button
      type="button"
      onClick={handlePdfExport}
      className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-gradient-to-r from-indigo-600 to-cyan-600 hover:from-indigo-700 hover:to-cyan-700 text-white text-xs sm:text-sm font-semibold shadow-sm transition"
    >
      <FileDown className="w-4 h-4" />
      {label}
    </button>
  );
}
