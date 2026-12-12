import { syncAndListChallenges } from "../services/challengeService.js";
import { buildDashboardData } from "../services/dashboardService.js";
import { buildExpenseForecast } from "../services/forecastService.js";
import { computeFinancialHealthScore } from "../services/healthScoreService.js";
import { generateSmartInsights } from "../services/insightsService.js";
import { getSubscriptionsOverview } from "../services/subscriptionService.js";
import { asyncHandler } from "../utils/asyncHandler.js";
import { parsePeriodQuery } from "../utils/periodQuery.js";

export const getDashboard = asyncHandler(async (req, res) => {
  const { month, year } = parsePeriodQuery(req.query);
  const [dashboardData, forecast, subscriptionsOverview, challengesOverview] =
    await Promise.all([
      buildDashboardData(req.user.id, { month, year }),
      buildExpenseForecast(req.user.id, { month, year }),
      getSubscriptionsOverview(req.user.id),
      syncAndListChallenges(req.user.id),
    ]);

  const insights = generateSmartInsights(dashboardData, req.user.currency);
  const healthScore = computeFinancialHealthScore(dashboardData, forecast);

  res.status(200).json({
    success: true,
    data: {
      ...dashboardData,
      insights,
      healthScore,
      forecast,
      subscriptionsOverview,
      challengesOverview,
    },
  });
});
