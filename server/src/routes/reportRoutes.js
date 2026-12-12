import { Router } from "express";
import { exportReportCsv, getReport } from "../controllers/reportController.js";
import { protect } from "../middleware/authMiddleware.js";

const router = Router();

router.use(protect);

router.get("/", getReport);
router.get("/export/csv", exportReportCsv);

export default router;
