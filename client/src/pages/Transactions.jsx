import { Plus, ScanLine } from "lucide-react";
import { useCallback, useEffect, useState } from "react";
import toast from "react-hot-toast";
import ConfirmDialog from "../components/common/ConfirmDialog";
import ErrorAlert from "../components/common/ErrorAlert";
import { TableSkeleton } from "../components/common/LoadingSkeleton";
import Modal from "../components/common/Modal";
import Pagination from "../components/common/Pagination";
import ExportButton from "../components/reports/ExportButton";
import ExportPDF from "../components/reports/ExportPDF";
import ReceiptScannerModal from "../components/transactions/ReceiptScannerModal";
import SearchFilterBar from "../components/transactions/SearchFilterBar";
import TransactionDetailModal from "../components/transactions/TransactionDetailModal";
import TransactionForm from "../components/transactions/TransactionForm";
import TransactionList from "../components/transactions/TransactionList";
import { useAuth } from "../context/AuthContext";
import { useDebounce } from "../hooks/useDebounce";
import { extractErrorMessage } from "../services/api";
import { categoryService, transactionService } from "../services/index";
import { formatCurrency } from "../utils/formatters";

const DEFAULT_FILTERS = {
  search: "",
  type: "all",
  category: "all",
  paymentMethod: "all",
  startDate: "",
  endDate: "",
  sortBy: "date",
  sortOrder: "desc",
  page: 1,
  limit: 12,
};

export default function Transactions() {
  const { user } = useAuth();
  const [filters, setFilters] = useState(DEFAULT_FILTERS);
  const debouncedSearch = useDebounce(filters.search, 300);
  const [transactions, setTransactions] = useState([]);
  const [pagination, setPagination] = useState({ total: 0, page: 1, limit: 12, totalPages: 1 });
  const [totals, setTotals] = useState({ income: 0, expense: 0, net: 0 });
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [formOpen, setFormOpen] = useState(false);
  const [scannerOpen, setScannerOpen] = useState(false);
  const [editingTx, setEditingTx] = useState(null);
  const [viewingTx, setViewingTx] = useState(null);
  const [deletingTx, setDeletingTx] = useState(null);
  const [submitting, setSubmitting] = useState(false);

  const { search: _ignoredSearch, ...activeFilters } = filters;
  const activeFilterKey = JSON.stringify(activeFilters);

  const loadData = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const parsedFilters = JSON.parse(activeFilterKey);
      const mergedFilters = { ...parsedFilters, search: debouncedSearch };
      const cleanParams = Object.fromEntries(
        Object.entries(mergedFilters).filter(([, v]) => v !== "" && v !== "all")
      );
      const [txRes, cats] = await Promise.all([
        transactionService.list(cleanParams),
        categoryService.list(),
      ]);
      setTransactions(txRes.data || []);
      setPagination(txRes.pagination || { total: 0, page: 1, limit: 12, totalPages: 1 });
      setTotals(txRes.totals || { income: 0, expense: 0, net: 0 });
      setCategories(cats || []);
    } catch (err) {
      setError(extractErrorMessage(err, "Unable to fetch transactions."));
    } finally {
      setLoading(false);
    }
  }, [activeFilterKey, debouncedSearch]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const handleSave = async (payload, file) => {
    setSubmitting(true);
    try {
      if (editingTx) {
        await transactionService.update(editingTx._id, payload, file);
        toast.success("Transaction updated");
      } else {
        await transactionService.create(payload, file);
        toast.success("Transaction added");
      }
      setFormOpen(false);
      setEditingTx(null);
      await loadData();
    } catch (err) {
      toast.error(extractErrorMessage(err, "Failed to save transaction."));
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async () => {
    if (!deletingTx) return;
    setSubmitting(true);
    try {
      await transactionService.remove(deletingTx._id);
      toast.success("Transaction deleted");
      setDeletingTx(null);
      await loadData();
    } catch (err) {
      toast.error(extractErrorMessage(err, "Failed to delete transaction."));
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
            Transactions
          </h1>
          <p className="text-sm text-slate-500 dark:text-slate-400">
            Search, filter, sort, attach receipts, and export your ledger
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <ExportButton transactions={transactions} />
          <ExportPDF
            transactions={transactions}
            summary={{
              totalIncome: totals.income,
              totalExpenses: totals.expense,
              netSavings: totals.net,
            }}
            reportLabel="Filtered Transactions Ledger"
            currency={currency}
            dateFormat={dateFormat}
            userName={user?.name}
          />
          <button
            type="button"
            onClick={() => setScannerOpen(true)}
            className="btn px-4 py-2.5 border border-indigo-200 dark:border-indigo-800 bg-indigo-50 dark:bg-indigo-950/50 text-indigo-700 dark:text-indigo-300 hover:bg-indigo-100 dark:hover:bg-indigo-950 text-sm"
          >
            <ScanLine className="w-4 h-4" />
            Scan Receipt
          </button>
          <button
            type="button"
            onClick={() => {
              setEditingTx(null);
              setFormOpen(true);
            }}
            className="btn px-4 py-2.5 bg-gradient-to-r from-indigo-600 to-cyan-600 text-white text-sm"
          >
            <Plus className="w-4 h-4" />
            Add Transaction
          </button>
        </div>
      </div>

      <SearchFilterBar
        filters={filters}
        categories={categories}
        onChange={setFilters}
        onReset={() => setFilters(DEFAULT_FILTERS)}
      />

      {/* Filtered Totals Summary Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="card py-3.5 px-5 flex items-center justify-between">
          <span className="text-xs font-semibold uppercase text-slate-500">
            Filtered Income
          </span>
          <span className="text-base font-bold text-emerald-600 dark:text-emerald-400">
            +{formatCurrency(totals.income, currency)}
          </span>
        </div>
        <div className="card py-3.5 px-5 flex items-center justify-between">
          <span className="text-xs font-semibold uppercase text-slate-500">
            Filtered Expenses
          </span>
          <span className="text-base font-bold text-rose-600 dark:text-rose-400">
            -{formatCurrency(totals.expense, currency)}
          </span>
        </div>
        <div className="card py-3.5 px-5 flex items-center justify-between">
          <span className="text-xs font-semibold uppercase text-slate-500">
            Filtered Net
          </span>
          <span className="text-base font-bold text-slate-900 dark:text-white">
            {formatCurrency(totals.net, currency)}
          </span>
        </div>
      </div>

      <ErrorAlert message={error} onRetry={loadData} />

      <div className="card">
        {loading ? (
          <TableSkeleton rows={6} />
        ) : (
          <>
            <TransactionList
              transactions={transactions}
              currency={currency}
              dateFormat={dateFormat}
              onView={(tx) => setViewingTx(tx)}
              onEdit={(tx) => {
                setEditingTx(tx);
                setFormOpen(true);
              }}
              onDelete={(tx) => setDeletingTx(tx)}
            />
            <Pagination
              page={pagination.page}
              totalPages={pagination.totalPages}
              total={pagination.total}
              limit={pagination.limit}
              onPageChange={(nextPage) => setFilters((p) => ({ ...p, page: nextPage }))}
            />
          </>
        )}
      </div>

      <Modal
        isOpen={formOpen}
        onClose={() => {
          setFormOpen(false);
          setEditingTx(null);
        }}
        title={editingTx ? "Edit Transaction" : "New Transaction"}
      >
        <TransactionForm
          initialData={editingTx}
          categories={categories}
          onSubmit={handleSave}
          onCancel={() => {
            setFormOpen(false);
            setEditingTx(null);
          }}
          submitting={submitting}
        />
      </Modal>

      <TransactionDetailModal
        transaction={viewingTx}
        isOpen={Boolean(viewingTx)}
        onClose={() => setViewingTx(null)}
        currency={currency}
        dateFormat={dateFormat}
      />

      <ConfirmDialog
        isOpen={Boolean(deletingTx)}
        onClose={() => setDeletingTx(null)}
        onConfirm={handleDelete}
        title="Delete Transaction"
        message={`Are you sure you want to delete "${deletingTx?.title}"? This will update your balances and budget utilization immediately.`}
        loading={submitting}
      />

      <ReceiptScannerModal
        isOpen={scannerOpen}
        onClose={() => setScannerOpen(false)}
        categories={categories}
        currency={currency}
        onSaved={loadData}
      />
    </div>
  );
}
