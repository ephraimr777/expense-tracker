import { buildDashboardData } from "../services/dashboardService.js";
import { generateSmartInsights } from "../services/insightsService.js";
import { asyncHandler } from "../utils/asyncHandler.js";

export const getDashboard = asyncHandler(async (req, res) => {
  const { month, year } = req.query;
  const dashboardData = await buildDashboardData(req.user.id, { month, year });
  const insights = generateSmartInsights(dashboardData, req.user.currency);

  res.status(200).json({
    success: true,
    data: {
      ...dashboardData,
      insights,
    },
  });
});
