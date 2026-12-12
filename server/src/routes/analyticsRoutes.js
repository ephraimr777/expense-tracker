import { Router } from "express";
import {
  getExpenseForecast,
  getHealthScore,
} from "../controllers/analyticsController.js";
import { protect } from "../middleware/authMiddleware.js";

const router = Router();

router.use(protect);

router.get("/forecast", getExpenseForecast);
router.get("/health-score", getHealthScore);

export default router;
