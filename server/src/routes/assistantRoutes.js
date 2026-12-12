import { Router } from "express";
import {
  deleteHistory,
  getHistory,
  sendMessage,
} from "../controllers/assistantController.js";
import { protect } from "../middleware/authMiddleware.js";
import { validate } from "../middleware/validateMiddleware.js";
import { chatMessageSchema } from "../validators/assistantValidator.js";

const router = Router();

router.use(protect);

router.get("/history", getHistory);
router.post("/chat", validate(chatMessageSchema), sendMessage);
router.delete("/history", deleteHistory);

export default router;
