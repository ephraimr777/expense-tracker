import { Router } from "express";
import { upload } from "../config/cloudinary.js";
import {
  createTransaction,
  deleteTransaction,
  getTransactionById,
  getTransactions,
  scanReceipt,
  updateTransaction,
} from "../controllers/transactionController.js";
import { protect } from "../middleware/authMiddleware.js";
import { validate } from "../middleware/validateMiddleware.js";
import {
  createTransactionSchema,
  transactionQuerySchema,
  updateTransactionSchema,
} from "../validators/transactionValidator.js";

const router = Router();

router.use(protect);

router.get("/", validate(transactionQuerySchema, "query"), getTransactions);
router.post("/scan-receipt", upload.single("receipt"), scanReceipt);
router.get("/:id", getTransactionById);
router.post(
  "/",
  upload.single("receipt"),
  validate(createTransactionSchema),
  createTransaction
);
router.put(
  "/:id",
  upload.single("receipt"),
  validate(updateTransactionSchema),
  updateTransaction
);
router.delete("/:id", deleteTransaction);

export default router;
