export function generateSmartInsights(dashboardData, currency = "INR") {
  const insights = [];
  const { summary, charts } = dashboardData;

  const fmt = (val) => `${currency} ${Number(val || 0).toLocaleString("en-IN", { maximumFractionDigits: 2 })}`;

  if (summary.monthlyTransactionCount === 0) {
    insights.push({
      id: "empty-month",
      severity: "info",
      title: "Start Tracking This Month",
      description:
        "No transactions recorded for the selected month yet. Add income or expenses to unlock spending trend and budget insights.",
    });
    return insights;
  }

  // 1. Month-over-month spending shift
  if (summary.monthOverMonthExpensePct !== null) {
    if (summary.monthOverMonthExpensePct > 10) {
      insights.push({
        id: "mom-increase",
        severity: "warning",
        title: "Monthly Spending Increased",
        description: `Your expenses increased by ${summary.monthOverMonthExpensePct}% compared to last month (${fmt(
          summary.monthlyExpenses
        )} vs ${fmt(summary.previousMonthExpenses)}).`,
      });
    } else if (summary.monthOverMonthExpensePct < -5) {
      insights.push({
        id: "mom-decrease",
        severity: "positive",
        title: "Spending Discipline Improved",
        description: `Great job! Your expenses are down ${Math.abs(
          summary.monthOverMonthExpensePct
        )}% compared to last month.`,
      });
    }
  }

  // 2. Highest category share
  if (summary.highestCategory && summary.monthlyExpenses > 0) {
    const top = summary.highestCategory;
    insights.push({
      id: "top-category",
      severity: top.percentage >= 40 ? "warning" : "info",
      title: `Highest Spending: ${top.name}`,
      description: `${top.name} accounts for ${top.percentage}% (${fmt(
        top.amount
      )}) of your monthly expenses across ${top.count} transaction${
        top.count === 1 ? "" : "s"
      }.`,
    });
  }

  // 3. Budget pace / utilization
  if (summary.monthlyBudget > 0) {
    if (summary.budgetUtilization > 100) {
      insights.push({
        id: "budget-exceeded",
        severity: "danger",
        title: "Monthly Budget Exceeded",
        description: `You exceeded your monthly budget of ${fmt(
          summary.monthlyBudget
        )} by ${fmt(Math.abs(summary.budgetRemaining))}. Consider trimming discretionary categories.`,
      });
    } else if (summary.budgetUtilization >= 80) {
      insights.push({
        id: "budget-near-limit",
        severity: "warning",
        title: "Approaching Budget Ceiling",
        description: `${summary.budgetUtilization}% of your monthly budget is utilized with ${fmt(
          summary.budgetRemaining
        )} remaining.`,
      });
    } else {
      insights.push({
        id: "budget-healthy",
        severity: "positive",
        title: "On Track Within Budget",
        description: `You have utilized ${summary.budgetUtilization}% of your monthly budget, leaving ${fmt(
          summary.budgetRemaining
        )} available.`,
      });
    }
  } else {
    insights.push({
      id: "no-budget",
      severity: "info",
      title: "Set a Monthly Budget",
      description:
        "Configure an overall monthly budget to receive automatic threshold alerts at 80% and 100%.",
    });
  }

  // 4. Savings rate assessment
  if (summary.monthlyIncome > 0) {
    if (summary.savingsRate >= 20) {
      insights.push({
        id: "strong-savings-rate",
        severity: "positive",
        title: `Healthy Savings Rate (${summary.savingsRate}%)`,
        description: `You retained ${fmt(
          summary.monthlyNet
        )} (${summary.savingsRate}% of income) this month—meeting the 20% savings benchmark.`,
      });
    } else if (summary.savingsRate >= 0) {
      insights.push({
        id: "low-savings-rate",
        severity: "warning",
        title: `Savings Rate Below 20% (${summary.savingsRate}%)`,
        description: `Try allocating a fixed transfer to your savings goals right after receiving income to raise your savings rate above 20%.`,
      });
    } else {
      insights.push({
        id: "negative-cashflow",
        severity: "danger",
        title: "Negative Monthly Cash Flow",
        description: `Expenses exceed income by ${fmt(
          Math.abs(summary.monthlyNet)
        )} this month. Review high-frequency categories immediately.`,
      });
    }
  }

  // 5. Weekend / peak day observation
  const peakDay = [...(charts.weeklySpending || [])].sort(
    (a, b) => b.amount - a.amount
  )[0];
  if (peakDay && peakDay.amount > 0) {
    insights.push({
      id: "peak-day",
      severity: "info",
      title: `Peak Spending Day: ${peakDay.day}`,
      description: `Your highest average outflow occurred on ${peakDay.day} (${fmt(
        peakDay.amount
      )} across ${peakDay.count} transactions).`,
    });
  }

  return insights;
}
