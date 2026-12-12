export function computeFinancialHealthScore(dashboardData, forecast = null) {
  const { summary, charts } = dashboardData;

  if (!summary || summary.totalTransactions === 0) {
    return {
      hasEnoughData: false,
      score: null,
      grade: null,
      statusLabel: "Insufficient Data",
      summary:
        "Add transactions to calculate your Financial Health Score from your real income, spending, budgets, and savings progress.",
      pillars: [],
      methodology: [
        {
          name: "Savings Rate",
          maxPoints: 30,
          description: "Percentage of monthly income retained after monthly expenses.",
        },
        {
          name: "Budget Adherence",
          maxPoints: 30,
          description: "How closely actual monthly spending stays within your configured budgets.",
        },
        {
          name: "Spending Consistency",
          maxPoints: 20,
          description: "Stability of monthly spending across recent months without extreme volatility.",
        },
        {
          name: "Monthly Progress & Goals",
          maxPoints: 20,
          description: "Progress toward savings goals and month-over-month expense discipline.",
        },
      ],
      recommendations: [
        "Record your income and expenses to establish a real financial baseline.",
      ],
    };
  }

  const recommendations = [];

  // 1. Savings Rate (30 points)
  let savingsPoints = 0;
  let savingsDetail = "";
  if (summary.monthlyIncome > 0) {
    const rate = summary.savingsRate;
    if (rate >= 30) {
      savingsPoints = 30;
    } else if (rate > 0) {
      savingsPoints = Math.round((rate / 30) * 30);
    } else {
      savingsPoints = 0;
    }
    savingsDetail = `You retained ${rate}% of your monthly income (${summary.monthlyNet.toFixed(
      2
    )} net). Target 20%+ for strong resilience.`;
    if (rate < 20) {
      recommendations.push(
        `Raise your monthly savings rate from ${rate}% toward 20% by trimming top discretionary categories.`
      );
    }
  } else if (summary.totalIncome > 0) {
    const overallRate =
      ((summary.totalIncome - summary.totalExpenses) / summary.totalIncome) * 100;
    savingsPoints = overallRate >= 20 ? 22 : overallRate > 0 ? 14 : 4;
    savingsDetail = `No income recorded in the selected month; scored using cumulative lifetime net margin (${overallRate.toFixed(
      1
    )}%).`;
  } else {
    savingsPoints = 6;
    savingsDetail = "Only expense records exist so far; record income transactions to measure your true savings rate.";
    recommendations.push("Log your monthly income sources so your savings rate can be measured accurately.");
  }

  // 2. Budget Adherence (30 points)
  const budgetRows = charts?.budgetUtilizationChart || [];
  let budgetPoints = 0;
  let budgetDetail = "";
  if (budgetRows.length > 0) {
    const withinBudget = budgetRows.filter((b) => b.utilization <= 100).length;
    const adherenceRatio = withinBudget / budgetRows.length;
    const avgUtil =
      budgetRows.reduce((s, b) => s + b.utilization, 0) / budgetRows.length;

    let utilScore = 15;
    if (avgUtil <= 80) utilScore = 15;
    else if (avgUtil <= 100) utilScore = 11;
    else if (avgUtil <= 120) utilScore = 5;
    else utilScore = 0;

    budgetPoints = Math.min(30, Math.round(adherenceRatio * 15 + utilScore));
    budgetDetail = `${withinBudget} of ${budgetRows.length} active budget(s) are within limit (average utilization ${avgUtil.toFixed(
      1
    )}%).`;
    if (withinBudget < budgetRows.length) {
      recommendations.push(
        `${budgetRows.length - withinBudget} budget(s) exceeded 100% utilization this month; review those category caps.`
      );
    }
  } else {
    budgetPoints = 12;
    budgetDetail =
      "No monthly budgets configured yet. Neutral baseline (12/30) assigned until budgets are tracked.";
    recommendations.push("Set an overall or category budget to unlock full budget adherence scoring.");
  }

  // 3. Spending Consistency (20 points)
  let consistencyPoints = 12;
  let consistencyDetail = "";
  const nonZeroMonths = (forecast?.historical || []).filter((h) => h.actual > 0);
  if (nonZeroMonths.length >= 2) {
    const vals = nonZeroMonths.map((h) => h.actual);
    const mean = vals.reduce((a, b) => a + b, 0) / vals.length;
    const stdDev = Math.sqrt(
      vals.reduce((s, v) => s + Math.pow(v - mean, 2), 0) / vals.length
    );
    const cv = mean > 0 ? stdDev / mean : 1;
    if (cv <= 0.12) consistencyPoints = 20;
    else if (cv <= 0.25) consistencyPoints = 16;
    else if (cv <= 0.4) consistencyPoints = 11;
    else consistencyPoints = 6;
    consistencyDetail = `Across ${nonZeroMonths.length} active month(s), expense variability (CV) is ${(
      cv * 100
    ).toFixed(1)}%.`;
    if (cv > 0.35) {
      recommendations.push(
        "Monthly expenses fluctuate noticeably; smoothing discretionary purchases can stabilize cashflow."
      );
    }
  } else {
    consistencyDetail =
      "Fewer than 2 active expense months recorded; neutral baseline (12/20) assigned until multi-month history accumulates.";
  }

  // 4. Monthly Progress & Goals (20 points)
  let progressPoints = 0;
  const progressNotes = [];
  if (summary.savingsTarget > 0) {
    const goalPct = Math.min(1, summary.totalSavings / summary.savingsTarget);
    const pts = Math.round(goalPct * 12);
    progressPoints += pts;
    progressNotes.push(
      `Savings goals are ${(goalPct * 100).toFixed(1)}% funded (${pts}/12 pts)`
    );
  } else {
    progressPoints += 5;
    progressNotes.push("No savings goals configured yet (5/12 neutral pts)");
    recommendations.push("Create a savings goal (such as an emergency fund) to build long-term progress.");
  }

  if (summary.monthOverMonthExpensePct !== null) {
    if (summary.monthOverMonthExpensePct <= 0) {
      progressPoints += 8;
      progressNotes.push(
        `Spending decreased ${Math.abs(summary.monthOverMonthExpensePct)}% vs last month (8/8 pts)`
      );
    } else if (summary.monthOverMonthExpensePct <= 10) {
      progressPoints += 5;
      progressNotes.push(
        `Spending rose modestly by ${summary.monthOverMonthExpensePct}% vs last month (5/8 pts)`
      );
    } else {
      progressPoints += 2;
      progressNotes.push(
        `Spending jumped ${summary.monthOverMonthExpensePct}% vs last month (2/8 pts)`
      );
    }
  } else {
    progressPoints += 5;
    progressNotes.push("No prior month baseline for MoM comparison (5/8 neutral pts)");
  }

  const totalScore = Math.max(
    0,
    Math.min(100, savingsPoints + budgetPoints + consistencyPoints + progressPoints)
  );

  let grade = "D";
  let statusLabel = "Needs Attention";
  if (totalScore >= 85) {
    grade = "A+";
    statusLabel = "Excellent";
  } else if (totalScore >= 75) {
    grade = "A";
    statusLabel = "Strong";
  } else if (totalScore >= 65) {
    grade = "B";
    statusLabel = "Healthy";
  } else if (totalScore >= 50) {
    grade = "C";
    statusLabel = "Fair";
  }

  if (recommendations.length === 0) {
    recommendations.push(
      "Your finances are well balanced across savings, budgets, and consistency. Maintain this pace!"
    );
  }

  const pillars = [
    {
      key: "savingsRate",
      name: "Savings Rate",
      score: savingsPoints,
      maxScore: 30,
      percentage: Math.round((savingsPoints / 30) * 100),
      explanation: savingsDetail,
    },
    {
      key: "budgetAdherence",
      name: "Budget Adherence",
      score: budgetPoints,
      maxScore: 30,
      percentage: Math.round((budgetPoints / 30) * 100),
      explanation: budgetDetail,
    },
    {
      key: "spendingConsistency",
      name: "Spending Consistency",
      score: consistencyPoints,
      maxScore: 20,
      percentage: Math.round((consistencyPoints / 20) * 100),
      explanation: consistencyDetail,
    },
    {
      key: "monthlyProgress",
      name: "Monthly Progress & Goals",
      score: progressPoints,
      maxScore: 20,
      percentage: Math.round((progressPoints / 20) * 100),
      explanation: progressNotes.join("; "),
    },
  ];

  return {
    hasEnoughData: true,
    score: totalScore,
    grade,
    statusLabel,
    summary: `Your Financial Health Score is ${totalScore}/100 (${statusLabel}), calculated directly from your real savings rate, budget adherence, spending consistency, and goal progress.`,
    pillars,
    methodology: [
      {
        name: "Savings Rate",
        maxPoints: 30,
        description:
          "30 pts max: Full points at >=30% monthly income saved; scales down linearly to 0 at <=0%.",
      },
      {
        name: "Budget Adherence",
        maxPoints: 30,
        description:
          "30 pts max: Combines the share of budgets remaining under 100% with average utilization <=80%.",
      },
      {
        name: "Spending Consistency",
        maxPoints: 20,
        description:
          "20 pts max: Rewards lower month-to-month expense volatility (coefficient of variation).",
      },
      {
        name: "Monthly Progress & Goals",
        maxPoints: 20,
        description:
          "20 pts max: 12 pts for savings goal completion + 8 pts for controlling month-over-month expense growth.",
      },
    ],
    recommendations,
  };
}
