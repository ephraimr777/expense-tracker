import { Router } from "express";
import {
  createChallenge,
  deleteChallenge,
  listChallengePresets,
  listChallenges,
} from "../controllers/challengeController.js";
import { protect } from "../middleware/authMiddleware.js";
import { validate } from "../middleware/validateMiddleware.js";
import { createChallengeSchema } from "../validators/challengeValidator.js";

const router = Router();

router.use(protect);

router.get("/", listChallenges);
router.get("/presets", listChallengePresets);
router.post("/", validate(createChallengeSchema), createChallenge);
router.delete("/:id", deleteChallenge);

export default router;
