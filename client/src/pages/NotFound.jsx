import { ArrowLeft } from "lucide-react";
import { Link } from "react-router-dom";

export default function NotFound() {
  return (
    <div className="min-h-screen flex flex-col items-center justify-center bg-slate-50 dark:bg-slate-950 p-6 text-center">
      <p className="text-6xl font-extrabold bg-gradient-to-r from-indigo-600 to-cyan-500 bg-clip-text text-transparent">
        404
      </p>
      <h1 className="text-2xl font-bold text-slate-900 dark:text-white mt-3">
        Page Not Found
      </h1>
      <p className="text-sm text-slate-500 dark:text-slate-400 max-w-md mt-2">
        The route you requested does not exist in Smart Expense Tracker.
      </p>
      <Link
        to="/dashboard"
        className="btn mt-6 px-5 py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white text-sm"
      >
        <ArrowLeft className="w-4 h-4" />
        Back to Dashboard
      </Link>
    </div>
  );
}
