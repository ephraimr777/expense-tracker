import { fireEvent, render, screen } from "@testing-library/react";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import { beforeAll, describe, expect, it, vi } from "vitest";
import ExpenseForecastChart from "../components/charts/ExpenseForecastChart";
import BalanceCard from "../components/dashboard/BalanceCard";
import BudgetCard from "../components/dashboard/BudgetCard";
import HealthScoreCard from "../components/dashboard/HealthScoreCard";
import SmartInsightsCard from "../components/dashboard/SmartInsightsCard";
import StatsCards from "../components/dashboard/StatsCards";
import UpcomingSubscriptionsCard from "../components/dashboard/UpcomingSubscriptionsCard";
import TransactionDetailModal from "../components/transactions/TransactionDetailModal";
import TransactionForm from "../components/transactions/TransactionForm";
import { AuthProvider } from "../context/AuthContext";
import { ThemeProvider } from "../context/ThemeContext";
import LandingPage from "../pages/LandingPage";
import Login from "../pages/Login";
import Register from "../pages/Register";
import Settings from "../pages/Settings";
import ProtectedRoute from "../routes/ProtectedRoute";
import {
  formatCompactCurrency,
  formatCurrency,
  formatDate,
} from "../utils/formatters";

beforeAll(() => {
  Object.defineProperty(window, "matchMedia", {
    writable: true,
    value: vi.fn().mockImplementation((query) => ({
      matches: false,
      media: query,
      onchange: null,
      addListener: vi.fn(),
      removeListener: vi.fn(),
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
      dispatchEvent: vi.fn(),
    })),
  });
});

function renderWithProviders(ui, initialEntries = ["/"]) {
  return render(
    <ThemeProvider>
      <AuthProvider>
        <MemoryRouter initialEntries={initialEntries}>{ui}</MemoryRouter>
      </AuthProvider>
    </ThemeProvider>
  );
}

describe("Formatters Utility", () => {
  it("formats INR currency and compact values accurately", () => {
    expect(formatCurrency(85000, "INR")).toContain("85,000.00");
    expect(formatCurrency(85000, "INR")).toContain("₹");
    expect(formatCompactCurrency(150000, "INR")).toBe("₹1.50L");
  });

  it("formats dates per user preference", () => {
    expect(formatDate("2026-04-12T10:00:00.000Z", "YYYY-MM-DD")).toBe("2026-04-12");
    expect(formatDate("2026-04-12T10:00:00.000Z", "DD/MM/YYYY")).toBe("12/04/2026");
    expect(formatDate("2026-04-12T10:00:00.000Z", "MM/DD/YYYY")).toBe("04/12/2026");
  });
});

describe("Routing & Authentication Pages", () => {
  it("renders LandingPage with E_SHAWN PROJECTS identity", () => {
    renderWithProviders(<LandingPage />);
    expect(screen.getAllByText(/Smart Expense Tracker/i).length).toBeGreaterThan(0);
    expect(screen.getAllByText(/E_SHAWN PROJECTS/i).length).toBeGreaterThan(0);
  });

  it("redirects unauthenticated user away from protected routes to /login", () => {
    localStorage.removeItem("expense_tracker_has_session");
    renderWithProviders(
      <Routes>
        <Route path="/login" element={<Login />} />
        <Route element={<ProtectedRoute />}>
          <Route path="/dashboard" element={<div>Private Dashboard</div>} />
        </Route>
      </Routes>,
      ["/dashboard"]
    );
    expect(screen.getByText(/Sign in to your account/i)).toBeInTheDocument();
  });

  it("renders branded login and registration forms with accessible password controls", () => {
    const { unmount } = renderWithProviders(<Login />);
    expect(screen.getByText("EXPENSIO")).toBeInTheDocument();
    expect(screen.getByLabelText(/email address/i)).toBeInTheDocument();
    expect(screen.getByLabelText("Show password")).toBeInTheDocument();
    unmount();

    renderWithProviders(<Register />);
    expect(
      screen.getByRole("heading", { name: "Create your account" })
    ).toBeInTheDocument();
    expect(screen.getByLabelText(/full name/i)).toBeInTheDocument();
    expect(screen.getByRole("progressbar", { name: "Password strength" })).toBeInTheDocument();
  });
});

describe("Dashboard & Transaction Components", () => {
  it("renders BalanceCard, BudgetCard, StatsCards, and SmartInsightsCard", () => {
    const summary = {
      availableBalance: 42500,
      monthlyNet: 12000,
      monthlyIncome: 50000,
      monthlyExpenses: 38000,
      totalIncome: 200000,
      totalExpenses: 157500,
      monthlyBudget: 45000,
      budgetRemaining: 7000,
      budgetUtilization: 84.4,
      totalSavings: 95000,
      savingsRate: 24,
      totalTransactions: 18,
      monthlyTransactionCount: 6,
    };

    render(
      <MemoryRouter>
        <BalanceCard summary={summary} currency="INR" />
        <BudgetCard summary={summary} currency="INR" />
        <StatsCards summary={summary} currency="INR" />
        <SmartInsightsCard
          insights={[
            {
              id: "test-1",
              severity: "warning",
              title: "Approaching Budget Ceiling",
              description: "84.4% of monthly budget used.",
            },
          ]}
        />
      </MemoryRouter>
    );

    expect(screen.getByText(/Total balance/i)).toBeInTheDocument();
    expect(screen.getByText(/84.4% used/i)).toBeInTheDocument();
    expect(screen.getByText(/Approaching Budget Ceiling/i)).toBeInTheDocument();
    expect(screen.getByText("18")).toBeInTheDocument();
  });

  it("validates and submits TransactionForm payload", () => {
    const onSubmit = vi.fn();
    const categories = [
      { _id: "cat1", name: "Food", type: "expense" },
      { _id: "cat2", name: "Salary", type: "income" },
    ];

    render(<TransactionForm categories={categories} onSubmit={onSubmit} />);

    fireEvent.change(
      screen.getByPlaceholderText(/Monthly Groceries/i),
      { target: { value: "Lunch Box" } }
    );
    fireEvent.change(screen.getByPlaceholderText("0.00"), {
      target: { value: "250" },
    });
    fireEvent.click(screen.getByRole("button", { name: /Save Transaction/i }));

    expect(onSubmit).toHaveBeenCalledTimes(1);
    expect(onSubmit.mock.calls[0][0]).toMatchObject({
      title: "Lunch Box",
      amount: 250,
      type: "expense",
      category: "cat1",
    });
  });

  it("renders HealthScoreCard, ExpenseForecastChart insufficient-data safeguard, and UpcomingSubscriptionsCard", () => {
    const healthScore = {
      hasEnoughData: true,
      score: 82,
      grade: "A",
      statusLabel: "Strong",
      summary: "Your Financial Health Score is 82/100 (Strong).",
      pillars: [
        {
          key: "savingsRate",
          name: "Savings Rate",
          score: 26,
          maxScore: 30,
          percentage: 87,
          explanation: "Retained 26% of monthly income.",
        },
      ],
      methodology: [
        { name: "Savings Rate", maxPoints: 30, description: "30 pts max" },
      ],
      recommendations: ["Keep maintaining your 25%+ savings rate."],
    };

    const sparseForecast = {
      sufficientData: false,
      nextMonthLabel: "May 26",
      limitations: ["At least 2 distinct months of expenses are required."],
    };

    const subscriptionsOverview = {
      summary: { activeCount: 1, monthlyTotal: 1499, annualTotal: 17988, upcomingCount: 1 },
      subscriptions: [
        {
          _id: "sub1",
          title: "Cloud Hosting",
          amount: 1499,
          frequency: "monthly",
          nextExecutionDate: "2026-04-18T00:00:00.000Z",
          dueSoon: true,
          daysUntilRenewal: 2,
        },
      ],
      upcomingRenewals: [
        {
          _id: "sub1",
          title: "Cloud Hosting",
          amount: 1499,
          frequency: "monthly",
          nextExecutionDate: "2026-04-18T00:00:00.000Z",
          dueSoon: true,
          daysUntilRenewal: 2,
        },
      ],
    };

    render(
      <MemoryRouter>
        <HealthScoreCard healthScore={healthScore} />
        <ExpenseForecastChart forecast={sparseForecast} currency="INR" />
        <UpcomingSubscriptionsCard
          subscriptionsOverview={subscriptionsOverview}
          currency="INR"
        />
      </MemoryRouter>
    );

    expect(screen.getByText("82")).toBeInTheDocument();
    expect(screen.getByText(/Insufficient History/i)).toBeInTheDocument();
    expect(screen.getByText(/Cloud Hosting/i)).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: /How it's calculated/i }));
    expect(screen.getByText(/Transparent Scoring Methodology/i)).toBeInTheDocument();
  });

  it("sanitizes unsafe receipt URLs in TransactionDetailModal and renders Settings safely", () => {
    const unsafeTx = {
      _id: "tx1",
      title: "Suspicious Attachment",
      type: "expense",
      amount: 500,
      date: "2026-04-12T00:00:00.000Z",
      paymentMethod: "UPI",
      receiptUrl: "javascript:alert(1)",
    };

    render(
      <TransactionDetailModal
        transaction={unsafeTx}
        isOpen={true}
        onClose={vi.fn()}
      />
    );
    expect(screen.queryByText(/Open Receipt File/i)).not.toBeInTheDocument();

    renderWithProviders(<Settings />);
    expect(screen.getByText(/Workspace Settings/i)).toBeInTheDocument();
    expect(screen.getByText(/assistant history/i)).toBeInTheDocument();
  });
});
