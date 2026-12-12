import { ArrowLeft, Mail } from "lucide-react";
import { useState } from "react";
import { Link } from "react-router-dom";
import { extractErrorMessage } from "../services/api";
import { authService } from "../services/index";

export default function ForgotPassword() {
  const [email, setEmail] = useState("");
  const [loading, setLoading] = useState(false);
  const [status, setStatus] = useState(null);
  const [error, setError] = useState("");

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setStatus(null);
    setLoading(true);
    try {
      const res = await authService.forgotPassword({ email });
      setStatus(res);
    } catch (err) {
      setError(extractErrorMessage(err, "Unable to process password reset."));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-slate-50 dark:bg-slate-950 p-4">
      <div className="w-full max-w-md card p-7 space-y-5">
        <div>
          <Link
            to="/login"
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-indigo-600 dark:text-indigo-400 hover:underline"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            Back to Sign In
          </Link>
          <h1 className="text-2xl font-bold text-slate-900 dark:text-white mt-3">
            Reset Password
          </h1>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
            Enter your account email to generate a password reset token.
          </p>
        </div>

        {error ? (
          <div className="p-3 rounded-xl bg-rose-50 dark:bg-rose-950/50 text-xs text-rose-700 dark:text-rose-300">
            {error}
          </div>
        ) : null}

        {status ? (
          <div className="p-4 rounded-xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-900 text-xs text-emerald-800 dark:text-emerald-200 space-y-2">
            <p className="font-semibold">{status.message}</p>
            {status.devResetToken ? (
              <div className="pt-1">
                <p className="text-[11px] opacity-80">Development Reset Token:</p>
                <code className="block p-2 mt-1 rounded bg-white/70 dark:bg-slate-900 break-all font-mono">
                  {status.devResetToken}
                </code>
                <Link
                  to={`/reset-password?token=${status.devResetToken}`}
                  className="inline-block mt-2 font-bold text-indigo-600 dark:text-indigo-400 underline"
                >
                  Continue to Reset Password →
                </Link>
              </div>
            ) : null}
          </div>
        ) : null}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
              Email Address
            </label>
            <div className="relative">
              <Mail className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.com"
                className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-sm"
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full btn py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white text-sm"
          >
            {loading ? "Sending..." : "Request Reset Link"}
          </button>
        </form>
      </div>
    </div>
  );
}
