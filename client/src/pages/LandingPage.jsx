import {
  ArrowRight,
  BarChart3,
  Bot,
  CheckCircle2,
  CreditCard,
  Moon,
  ShieldCheck,
  Sparkles,
  Sun,
  TrendingUp,
  Trophy,
  Wallet,
} from "lucide-react";
import { Link } from "react-router-dom";
import heroImg from "../assets/hero.png";
import { useAuth } from "../context/AuthContext";
import { useTheme } from "../context/ThemeContext";

const FEATURES = [
  {
    icon: Wallet,
    title: "Monthly Budgets & Threshold Alerts",
    desc: "Configure overall and category-wise spending caps with automatic 80% warning and 100% exceeded notifications.",
  },
  {
    icon: BarChart3,
    title: "8 Analytics & Forecasting Charts",
    desc: "Explore income vs expenses, 6-month trends, category share, weekly patterns, yearly cashflow, and expense forecasts.",
  },
  {
    icon: Bot,
    title: "AI Financial Assistant & Health Score",
    desc: "Query your real financial ledger with server-side AI insights, spending pattern explanations, and a 0–100 Financial Health Score.",
  },
  {
    icon: CreditCard,
    title: "Subscriptions & Receipt OCR Scanner",
    desc: "Monitor recurring subscription renewals and scan receipt images/PDFs with duplicate detection before saving.",
  },
  {
    icon: Trophy,
    title: "Savings Goals & Financial Challenges",
    desc: "Track target contributions alongside weekly savings sprints, monthly spending caps, and achievement badges.",
  },
  {
    icon: ShieldCheck,
    title: "Private Multi-User Security",
    desc: "JWT access & HTTP-only refresh tokens, bcryptjs hashing, Zod validation, and strict per-user data isolation.",
  },
];

export default function LandingPage() {
  const { isAuthenticated } = useAuth();
  const { theme, toggleTheme } = useTheme();

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100">
      {/* Header */}
      <header className="sticky top-0 z-30 bg-white/80 dark:bg-slate-950/80 backdrop-blur-md border-b border-slate-200/80 dark:border-slate-800">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-indigo-600 via-blue-600 to-cyan-500 flex items-center justify-center text-white shadow-md">
              <TrendingUp className="w-5 h-5" />
            </div>
            <div>
              <span className="font-bold text-base text-slate-900 dark:text-white">
                Smart Expense Tracker
              </span>
              <span className="hidden sm:inline-block ml-2 text-[11px] font-semibold px-2 py-0.5 rounded-full bg-indigo-50 dark:bg-indigo-950 text-indigo-600 dark:text-indigo-400">
                MERN Stack
              </span>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={toggleTheme}
              aria-label="Toggle theme"
              className="p-2 rounded-xl border border-slate-200 dark:border-slate-800 hover:bg-slate-100 dark:hover:bg-slate-800"
            >
              {theme === "dark" ? (
                <Sun className="w-4 h-4 text-amber-400" />
              ) : (
                <Moon className="w-4 h-4 text-indigo-600" />
              )}
            </button>

            {isAuthenticated ? (
              <Link
                to="/dashboard"
                className="btn px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white text-sm"
              >
                Open Dashboard
              </Link>
            ) : (
              <>
                <Link
                  to="/login"
                  className="px-4 py-2 text-sm font-semibold text-slate-700 dark:text-slate-200 hover:text-indigo-600"
                >
                  Sign In
                </Link>
                <Link
                  to="/register"
                  className="btn px-4 py-2 bg-gradient-to-r from-indigo-600 to-cyan-600 hover:from-indigo-700 hover:to-cyan-700 text-white text-sm shadow-md shadow-indigo-500/20"
                >
                  Get Started
                </Link>
              </>
            )}
          </div>
        </div>
      </header>

      {/* Hero Section */}
      <section className="relative overflow-hidden py-14 sm:py-20">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 grid grid-cols-1 lg:grid-cols-12 gap-12 items-center">
          <div className="lg:col-span-6 space-y-6">
            <span className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-indigo-50 dark:bg-indigo-950/60 border border-indigo-200/80 dark:border-indigo-900 text-indigo-700 dark:text-indigo-300 text-xs font-semibold">
              <Sparkles className="w-3.5 h-3.5" />
              Personal Finance Management System · E_SHAWN PROJECTS
            </span>

            <h1 className="text-4xl sm:text-5xl font-extrabold tracking-tight leading-tight text-slate-900 dark:text-white">
              Master Every Rupee with{" "}
              <span className="bg-gradient-to-r from-indigo-600 via-blue-600 to-cyan-500 bg-clip-text text-transparent">
                Intelligent Clarity
              </span>
            </h1>

            <p className="text-base sm:text-lg text-slate-600 dark:text-slate-300 leading-relaxed max-w-xl">
              Track income and expenses, enforce monthly budgets, monitor savings goals,
              automate recurring bills, and export publication-grade CSV and PDF reports
              from one cohesive full-stack MERN workspace.
            </p>

            <div className="flex flex-wrap items-center gap-4 pt-2">
              <Link
                to={isAuthenticated ? "/dashboard" : "/register"}
                className="btn px-6 py-3.5 bg-gradient-to-r from-indigo-600 to-cyan-600 hover:from-indigo-700 hover:to-cyan-700 text-white text-sm shadow-lg shadow-indigo-500/25"
              >
                {isAuthenticated ? "Go to Dashboard" : "Create Free Account"}
                <ArrowRight className="w-4 h-4" />
              </Link>
              <Link
                to="/login"
                className="btn px-6 py-3.5 border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 hover:bg-slate-50 dark:hover:bg-slate-800 text-sm"
              >
                Sign In to Workspace
              </Link>
            </div>

            <div className="flex flex-wrap items-center gap-6 pt-3 text-xs text-slate-500 dark:text-slate-400">
              <span className="inline-flex items-center gap-1.5">
                <CheckCircle2 className="w-4 h-4 text-emerald-500" />
                MongoDB Atlas + Express API
              </span>
              <span className="inline-flex items-center gap-1.5">
                <CheckCircle2 className="w-4 h-4 text-emerald-500" />
                CSV &amp; PDF Statements
              </span>
              <span className="inline-flex items-center gap-1.5">
                <CheckCircle2 className="w-4 h-4 text-emerald-500" />
                Dark &amp; Light Modes
              </span>
            </div>
          </div>

          <div className="lg:col-span-6">
            <div className="relative rounded-3xl p-3 glass shadow-2xl">
              <img
                src={heroImg}
                alt="Smart Expense Tracker Analytics Preview"
                className="w-full h-auto rounded-2xl object-cover"
              />
            </div>
          </div>
        </div>
      </section>

      {/* Feature Grid */}
      <section className="py-16 border-t border-slate-200/80 dark:border-slate-800 bg-white/60 dark:bg-slate-900/40">
        <div className="max-w-7xl mx-auto px-4 sm:px-6">
          <div className="text-center max-w-2xl mx-auto mb-12">
            <h2 className="text-2xl sm:text-3xl font-bold text-slate-900 dark:text-white">
              Everything Required for Modern Personal Finance
            </h2>
            <p className="text-sm text-slate-600 dark:text-slate-400 mt-2">
              Engineered as a complete full-stack MERN architecture with private user
              accounts, real-time aggregations, and automated workflows.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {FEATURES.map((feat) => {
              const Icon = feat.icon;
              return (
                <div key={feat.title} className="card hover:-translate-y-1">
                  <div className="w-11 h-11 rounded-xl bg-indigo-50 dark:bg-indigo-950/60 text-indigo-600 dark:text-indigo-400 flex items-center justify-center mb-4">
                    <Icon className="w-5 h-5" />
                  </div>
                  <h3 className="text-base font-bold text-slate-900 dark:text-white">
                    {feat.title}
                  </h3>
                  <p className="text-sm text-slate-600 dark:text-slate-400 mt-2 leading-relaxed">
                    {feat.desc}
                  </p>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      <footer className="py-8 border-t border-slate-200 dark:border-slate-800 text-center text-xs text-slate-500 dark:text-slate-400">
        Smart Expense Tracker — Personal Finance Management System · E_SHAWN PROJECTS
      </footer>
    </div>
  );
}
