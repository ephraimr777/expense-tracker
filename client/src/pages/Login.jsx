import { ArrowRight, Eye, EyeOff, Lock, Mail } from "lucide-react";
import { useState } from "react";
import toast from "react-hot-toast";
import { Link, useLocation, useNavigate } from "react-router-dom";
import AuthLayout from "../components/common/AuthLayout";
import { useAuth } from "../context/AuthContext";
import { extractErrorMessage } from "../services/api";

export default function Login() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const redirectPath = location.state?.from?.pathname || "/dashboard";

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setSubmitting(true);
    try {
      await login({ email, password });
      toast.success("Welcome back!");
      navigate(redirectPath, { replace: true });
    } catch (err) {
      setError(extractErrorMessage(err, "Unable to sign in. Check your credentials."));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <AuthLayout>
      <div className="auth-card">
        <span className="auth-kicker">WELCOME BACK</span>
        <h2 className="mt-3">Sign in to your account</h2>
        <p className="auth-card-intro">
          Your financial overview is ready when you are.
        </p>

        {error ? (
          <div role="alert" className="auth-error">
            {error}
          </div>
        ) : null}

        <form onSubmit={handleSubmit} className="auth-form">
          <div className="auth-field">
            <label htmlFor="login-email">Email address</label>
            <div className="auth-input-wrap">
              <Mail className="auth-input-icon" aria-hidden="true" />
              <input
                id="login-email"
                type="email"
                autoComplete="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.com"
                className="auth-input"
              />
            </div>
          </div>

          <div className="auth-field">
            <div className="flex items-center justify-between mb-2">
              <label htmlFor="login-password" className="!mb-0">
                Password
              </label>
              <Link to="/forgot-password" className="auth-inline-link">
                Forgot password?
              </Link>
            </div>
            <div className="auth-input-wrap">
              <Lock className="auth-input-icon" aria-hidden="true" />
              <input
                id="login-password"
                type={showPassword ? "text" : "password"}
                autoComplete="current-password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Enter your password"
                className="auth-input auth-input--toggle"
              />
              <button
                type="button"
                onClick={() => setShowPassword((value) => !value)}
                aria-label={showPassword ? "Hide password" : "Show password"}
                className="auth-password-toggle"
              >
                {showPassword ? <EyeOff size={17} /> : <Eye size={17} />}
              </button>
            </div>
          </div>

          <button type="submit" disabled={submitting} className="auth-submit">
            {submitting ? "Signing you in..." : "Continue to Expensio"}
            {!submitting ? <ArrowRight size={17} aria-hidden="true" /> : null}
          </button>
        </form>

        <div className="auth-divider">PRIVATE FINANCIAL WORKSPACE</div>
        <p className="auth-footer">
          New to Expensio?{" "}
          <Link to="/register" className="auth-footer-link">
            Create an account
          </Link>
        </p>
      </div>
    </AuthLayout>
  );
}
