import express from "express";
import { protect } from "../middleware/auth.middleware.js";
import { authorized } from "../middleware/authorized.middleware.js";
import {
  createSellerStore,
  getMyStore,
  getStoreBySlug,
} from "../controller/seller.controller.js";

const router = express.Router();
router.post("/register", protect, authorized("CUSTOMER"), createSellerStore);
router.get("/me", protect, authorized("SELLER"), getMyStore);
router.get("/:slug", getStoreBySlug);

export default router;
