import { buildDashboardData } from "../services/dashboardService.js";
import { buildExpenseForecast } from "../services/forecastService.js";
import { computeFinancialHealthScore } from "../services/healthScoreService.js";
import { asyncHandler } from "../utils/asyncHandler.js";
import { parsePeriodQuery } from "../utils/periodQuery.js";

export const getExpenseForecast = asyncHandler(async (req, res) => {
  const { month, year } = parsePeriodQuery(req.query);
  const forecast = await buildExpenseForecast(req.user.id, { month, year });
  res.status(200).json({
    success: true,
    data: forecast,
  });
});

export const getHealthScore = asyncHandler(async (req, res) => {
  const { month, year } = parsePeriodQuery(req.query);
  const [dashboardData, forecast] = await Promise.all([
    buildDashboardData(req.user.id, { month, year }),
    buildExpenseForecast(req.user.id, { month, year }),
  ]);
  const healthScore = computeFinancialHealthScore(dashboardData, forecast);

  res.status(200).json({
    success: true,
    data: healthScore,
  });
});
