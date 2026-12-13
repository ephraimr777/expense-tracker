import { ArrowRight, Eye, EyeOff, Lock, Mail, User } from "lucide-react";
import { useState } from "react";
import toast from "react-hot-toast";
import { Link, useNavigate } from "react-router-dom";
import AuthLayout from "../components/common/AuthLayout";
import { useAuth } from "../context/AuthContext";
import { extractErrorMessage } from "../services/api";

function getPasswordStrength(password) {
  if (!password) return 0;
  return [
    password.length >= 6,
    password.length >= 10,
    /[A-Z]/.test(password) && /[a-z]/.test(password),
    /\d/.test(password) || /[^A-Za-z0-9]/.test(password),
  ].filter(Boolean).length;
}

export default function Register() {
  const { register } = useAuth();
  const navigate = useNavigate();

  const [form, setForm] = useState({
    name: "",
    email: "",
    password: "",
    confirmPassword: "",
    currency: "INR",
    loadDemo: true,
  });
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");

  const strength = getPasswordStrength(form.password);
  const strengthLabel = ["Empty", "Getting started", "Fair", "Good", "Strong"][strength];

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");

    if (form.password.length < 6) {
      setError("Password must be at least 6 characters.");
      return;
    }
    if (form.password !== form.confirmPassword) {
      setError("Passwords do not match.");
      return;
    }

    setSubmitting(true);
    try {
      await register({
        name: form.name.trim(),
        email: form.email.trim(),
        password: form.password,
        currency: form.currency,
        loadDemo: form.loadDemo,
      });
      toast.success("Account created! Welcome to Expensio.");
      navigate("/dashboard", { replace: true });
    } catch (err) {
      setError(extractErrorMessage(err, "Registration failed."));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <AuthLayout>
      <div className="auth-card">
        <span className="auth-kicker">START WITH CLARITY</span>
        <h2 className="mt-3">Create your account</h2>
        <p className="auth-card-intro">
          A thoughtful view of your finances starts here.
        </p>

        {error ? (
          <div role="alert" className="auth-error">
            {error}
          </div>
        ) : null}

        <form onSubmit={handleSubmit} className="auth-form">
          <div className="auth-field">
            <label htmlFor="register-name">Full name</label>
            <div className="auth-input-wrap">
              <User className="auth-input-icon" aria-hidden="true" />
              <input
                id="register-name"
                type="text"
                autoComplete="name"
                required
                minLength={2}
                maxLength={80}
                value={form.name}
                onChange={(e) => setForm((current) => ({ ...current, name: e.target.value }))}
                placeholder="Your name"
                className="auth-input"
              />
            </div>
          </div>

          <div className="auth-field">
            <label htmlFor="register-email">Email address</label>
            <div className="auth-input-wrap">
              <Mail className="auth-input-icon" aria-hidden="true" />
              <input
                id="register-email"
                type="email"
                autoComplete="email"
                required
                value={form.email}
                onChange={(e) => setForm((current) => ({ ...current, email: e.target.value }))}
                placeholder="you@example.com"
                className="auth-input"
              />
            </div>
          </div>

          <div className="auth-form-grid">
            <div className="auth-field">
              <label htmlFor="register-password">Password</label>
              <div className="auth-input-wrap">
                <Lock className="auth-input-icon" aria-hidden="true" />
                <input
                  id="register-password"
                  type={showPassword ? "text" : "password"}
                  autoComplete="new-password"
                  required
                  minLength={6}
                  maxLength={128}
                  value={form.password}
                  onChange={(e) =>
                    setForm((current) => ({ ...current, password: e.target.value }))
                  }
                  placeholder="At least 6 characters"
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
              <div className="auth-strength" aria-live="polite">
                <span>Password strength: {strengthLabel}</span>
                <span
                  className="auth-strength-meter"
                  role="progressbar"
                  aria-label="Password strength"
                  aria-valuemin={0}
                  aria-valuemax={4}
                  aria-valuenow={strength}
                >
                  {[1, 2, 3, 4].map((level) => (
                    <span key={level} className={strength >= level ? "is-active" : ""} />
                  ))}
                </span>
              </div>
            </div>

            <div className="auth-field">
              <label htmlFor="register-confirm-password">Confirm password</label>
              <input
                id="register-confirm-password"
                type={showPassword ? "text" : "password"}
                autoComplete="new-password"
                required
                value={form.confirmPassword}
                onChange={(e) =>
                  setForm((current) => ({ ...current, confirmPassword: e.target.value }))
                }
                placeholder="Repeat password"
                className="auth-input"
              />
            </div>
          </div>

          <div className="auth-field">
            <label htmlFor="register-currency">Preferred currency</label>
            <select
              id="register-currency"
              value={form.currency}
              onChange={(e) => setForm((current) => ({ ...current, currency: e.target.value }))}
              className="auth-select"
            >
              <option value="INR">INR — Indian Rupee</option>
              <option value="USD">USD — US Dollar</option>
              <option value="EUR">EUR — Euro</option>
              <option value="GBP">GBP — British Pound</option>
            </select>
          </div>

          <label className="auth-demo-option">
            <input
              type="checkbox"
              checked={form.loadDemo}
              onChange={(e) =>
                setForm((current) => ({ ...current, loadDemo: e.target.checked }))
              }
            />
            <span>
              Add an optional sample workspace so you can explore the tools right away.
            </span>
          </label>

          <button type="submit" disabled={submitting} className="auth-submit">
            {submitting ? "Creating your account..." : "Create your account"}
            {!submitting ? <ArrowRight size={17} aria-hidden="true" /> : null}
          </button>
        </form>

        <div className="auth-divider">YOUR FINANCES STAY YOURS</div>
        <p className="auth-footer">
          Already have an account?{" "}
          <Link to="/login" className="auth-footer-link">
            Sign in
          </Link>
        </p>
      </div>
    </AuthLayout>
  );
}
