import { Router } from "express";
import {
  deleteBudget,
  getBudgets,
  updateBudget,
  upsertBudget,
} from "../controllers/budgetController.js";
import { protect } from "../middleware/authMiddleware.js";
import { validate } from "../middleware/validateMiddleware.js";
import { updateBudgetSchema, upsertBudgetSchema } from "../validators/budgetValidator.js";

const router = Router();

router.use(protect);

router.get("/", getBudgets);
router.post("/", validate(upsertBudgetSchema), upsertBudget);
router.put("/:id", validate(updateBudgetSchema), updateBudget);
router.delete("/:id", deleteBudget);

export default router;
