import { Router } from "express";
import {
  createRecurringTransaction,
  deleteRecurringTransaction,
  getRecurringTransactions,
  processDueRecurring,
  toggleRecurringStatus,
  updateRecurringTransaction,
} from "../controllers/recurringController.js";
import { protect } from "../middleware/authMiddleware.js";
import { validate } from "../middleware/validateMiddleware.js";
import {
  createRecurringSchema,
  updateRecurringSchema,
} from "../validators/recurringValidator.js";

const router = Router();

router.use(protect);

router.get("/", getRecurringTransactions);
router.post("/", validate(createRecurringSchema), createRecurringTransaction);
router.post("/process-due", processDueRecurring);
router.put("/:id", validate(updateRecurringSchema), updateRecurringTransaction);
router.patch("/:id/toggle", toggleRecurringStatus);
router.delete("/:id", deleteRecurringTransaction);

export default router;
