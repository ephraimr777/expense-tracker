import { Router } from "express";
import {
  createSubscription,
  deleteSubscription,
  listSubscriptions,
  toggleSubscription,
} from "../controllers/subscriptionController.js";
import { protect } from "../middleware/authMiddleware.js";
import { validate } from "../middleware/validateMiddleware.js";
import { createSubscriptionSchema } from "../validators/subscriptionValidator.js";

const router = Router();

router.use(protect);

router.get("/", listSubscriptions);
router.post("/", validate(createSubscriptionSchema), createSubscription);
router.patch("/:id/toggle", toggleSubscription);
router.delete("/:id", deleteSubscription);

export default router;
