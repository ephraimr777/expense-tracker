import { Router } from "express";
import { upload } from "../config/cloudinary.js";
import {
  deleteAccount,
  getProfile,
  loadDemoData,
  updateProfile,
  uploadAvatar,
} from "../controllers/userController.js";
import { protect } from "../middleware/authMiddleware.js";
import { validate } from "../middleware/validateMiddleware.js";
import { updateProfileSchema } from "../validators/authValidator.js";

const router = Router();

router.use(protect);

router.get("/profile", getProfile);
router.put("/profile", validate(updateProfileSchema), updateProfile);
router.post("/avatar", upload.single("avatar"), uploadAvatar);
router.post("/demo-data", loadDemoData);
router.delete("/account", deleteAccount);

export default router;
