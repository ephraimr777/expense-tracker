import { Calendar, CreditCard, ExternalLink, FileText, Tag } from "lucide-react";
import { formatCurrency, formatDate } from "../../utils/formatters";
import Modal from "../common/Modal";

export default function TransactionDetailModal({
  transaction,
  isOpen,
  onClose,
  currency = "INR",
  dateFormat = "YYYY-MM-DD",
}) {
  if (!transaction) return null;
  const isIncome = transaction.type === "income";

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={transaction.title}
      subtitle={`Transaction ID: ${transaction._id}`}
    >
      <div className="space-y-5">
        <div
          className={`p-4 rounded-xl flex items-center justify-between ${
            isIncome
              ? "bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300"
              : "bg-rose-50 dark:bg-rose-950/40 text-rose-700 dark:text-rose-300"
          }`}
        >
          <span className="text-xs font-bold uppercase tracking-wider">
            {transaction.type}
          </span>
          <span className="text-2xl font-extrabold">
            {isIncome ? "+" : "-"}
            {formatCurrency(transaction.amount, currency)}
          </span>
        </div>

        <div className="grid grid-cols-2 gap-4 text-sm">
          <div className="flex items-center gap-2.5 text-slate-600 dark:text-slate-300">
            <Tag className="w-4 h-4 text-indigo-500" />
            <div>
              <p className="text-[11px] text-slate-400">Category</p>
              <p className="font-semibold">{transaction.category?.name || "Uncategorized"}</p>
            </div>
          </div>

          <div className="flex items-center gap-2.5 text-slate-600 dark:text-slate-300">
            <Calendar className="w-4 h-4 text-indigo-500" />
            <div>
              <p className="text-[11px] text-slate-400">Date</p>
              <p className="font-semibold">{formatDate(transaction.date, dateFormat)}</p>
            </div>
          </div>

          <div className="flex items-center gap-2.5 text-slate-600 dark:text-slate-300">
            <CreditCard className="w-4 h-4 text-indigo-500" />
            <div>
              <p className="text-[11px] text-slate-400">Payment Method</p>
              <p className="font-semibold">{transaction.paymentMethod || "UPI"}</p>
            </div>
          </div>

          <div className="flex items-center gap-2.5 text-slate-600 dark:text-slate-300">
            <FileText className="w-4 h-4 text-indigo-500" />
            <div>
              <p className="text-[11px] text-slate-400">Source</p>
              <p className="font-semibold">
                {transaction.isRecurringInstance ? "Recurring Schedule" : "Manual Entry"}
              </p>
            </div>
          </div>
        </div>

        {transaction.description ? (
          <div>
            <p className="text-xs font-semibold text-slate-500 dark:text-slate-400 mb-1">
              Description
            </p>
            <p className="text-sm text-slate-800 dark:text-slate-200 bg-slate-50 dark:bg-slate-800/70 p-3 rounded-xl">
              {transaction.description}
            </p>
          </div>
        ) : null}

        {transaction.notes ? (
          <div>
            <p className="text-xs font-semibold text-slate-500 dark:text-slate-400 mb-1">
              Notes
            </p>
            <p className="text-sm text-slate-700 dark:text-slate-300 bg-slate-50 dark:bg-slate-800/70 p-3 rounded-xl whitespace-pre-wrap">
              {transaction.notes}
            </p>
          </div>
        ) : null}

        {transaction.receiptUrl &&
        (/^(https?:\/\/|data:image\/(png|jpeg|jpg|webp);base64,|data:application\/pdf;base64,)/i.test(
          transaction.receiptUrl
        )) ? (
          <div>
            <p className="text-xs font-semibold text-slate-500 dark:text-slate-400 mb-2">
              Receipt Attachment
            </p>
            {transaction.receiptUrl.startsWith("data:image") ||
            /\.(png|jpe?g|webp)$/i.test(transaction.receiptUrl) ? (
              <img
                src={transaction.receiptUrl}
                alt="Transaction receipt"
                className="max-h-64 rounded-xl border border-slate-200 dark:border-slate-700 object-contain"
              />
            ) : (
              <a
                href={transaction.receiptUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 text-xs font-semibold text-indigo-600 hover:underline"
              >
                Open Receipt File
                <ExternalLink className="w-3.5 h-3.5" />
              </a>
            )}
          </div>
        ) : null}
      </div>
    </Modal>
  );
}
