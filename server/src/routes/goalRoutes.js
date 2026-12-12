import { Router } from "express";
import {
  addGoalContribution,
  createGoal,
  deleteGoal,
  getGoals,
  updateGoal,
} from "../controllers/goalController.js";
import { protect } from "../middleware/authMiddleware.js";
import { validate } from "../middleware/validateMiddleware.js";
import {
  contributeGoalSchema,
  createGoalSchema,
  updateGoalSchema,
} from "../validators/goalValidator.js";

const router = Router();

router.use(protect);

router.get("/", getGoals);
router.post("/", validate(createGoalSchema), createGoal);
router.put("/:id", validate(updateGoalSchema), updateGoal);
router.post("/:id/contribute", validate(contributeGoalSchema), addGoalContribution);
router.delete("/:id", deleteGoal);

export default router;
