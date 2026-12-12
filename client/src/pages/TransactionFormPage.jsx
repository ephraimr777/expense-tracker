import { ArrowLeft } from "lucide-react";
import { useEffect, useState } from "react";
import toast from "react-hot-toast";
import { Link, useNavigate, useParams } from "react-router-dom";
import ErrorAlert from "../components/common/ErrorAlert";
import { CardSkeleton } from "../components/common/LoadingSkeleton";
import TransactionForm from "../components/transactions/TransactionForm";
import { extractErrorMessage } from "../services/api";
import { categoryService, transactionService } from "../services/index";

export default function TransactionFormPage() {
  const { id } = useParams();
  const isEdit = Boolean(id);
  const navigate = useNavigate();

  const [categories, setCategories] = useState([]);
  const [initialData, setInitialData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    async function load() {
      setLoading(true);
      setError("");
      try {
        const cats = await categoryService.list();
        let tx = null;
        if (isEdit) {
          tx = await transactionService.getById(id);
        }
        if (active) {
          setCategories(cats || []);
          setInitialData(tx);
        }
      } catch (err) {
        if (active) setError(extractErrorMessage(err, "Unable to load transaction form."));
      } finally {
        if (active) setLoading(false);
      }
    }
    load();
    return () => {
      active = false;
    };
  }, [id, isEdit]);

  const handleSubmit = async (payload, file) => {
    setSubmitting(true);
    try {
      if (isEdit) {
        await transactionService.update(id, payload, file);
        toast.success("Transaction updated");
      } else {
        await transactionService.create(payload, file);
        toast.success("Transaction added");
      }
      navigate("/transactions");
    } catch (err) {
      toast.error(extractErrorMessage(err, "Failed to save transaction."));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="max-w-2xl mx-auto space-y-5">
      <div>
        <Link
          to="/transactions"
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-indigo-600 dark:text-indigo-400 hover:underline"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          Back to Transactions
        </Link>
        <h1 className="text-2xl font-bold text-slate-900 dark:text-white mt-2">
          {isEdit ? "Edit Transaction" : "Add New Transaction"}
        </h1>
      </div>

      <ErrorAlert message={error} />

      {loading ? (
        <CardSkeleton count={1} />
      ) : (
        <div className="card">
          <TransactionForm
            initialData={initialData}
            categories={categories}
            onSubmit={handleSubmit}
            onCancel={() => navigate("/transactions")}
            submitting={submitting}
          />
        </div>
      )}
    </div>
  );
}
