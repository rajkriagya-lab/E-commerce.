import express from "express";
import rateLimit from "express-rate-limit";
import {
  forgotPassword,
  resetPassword,
  verifyEmail,
} from "../controller/auth.controller.js";
import { protect } from "../middleware/auth.middleware.js";
import { authorized } from "../middleware/authorized.middleware.js";
import {
  requireApprovedSeller,
  requireSellerAccount,
} from "../middleware/seller.middleware.js";
import {
  createSellerStore,
  getMyStore,
  getStoreBySlug,
} from "../controller/seller.controller.js";
import {
  getSellerAuthStatus,
  registerSeller,
  sellerLogin,
  sellerLogout,
  sellerRefresh,
} from "../controller/seller/seller.Auth.controller.js";
import {
  getSellerProfile,
  getSellerVerificationStatus,
  updateSellerProfile,
} from "../controller/seller/sellerProfile.controller.js";
import {
  createSellerProduct,
  deleteSellerProduct,
  getSellerProduct,
  getSellerProducts,
  submitProductForApproval,
  updateSellerProduct,
} from "../controller/seller/sellerProduct.controller.js";
import {
  getSellerOrder,
  getSellerOrders,
  updateSellerOrderStatus,
} from "../controller/seller/sellerOrder.controller.js";
import {
  adjustSellerInventory,
  getSellerInventory,
  getStockMovements,
} from "../controller/seller/sellerInventory.controller.js";
import { getSellerAnalytics } from "../controller/seller/sellerAnalytics.controller.js";
import {
  getPayoutAccount,
  getPayoutBalance,
  getPayoutHistory,
  getSellerPayout,
  requestPayout,
} from "../controller/seller/sellerPayout.controller.js";

const router = express.Router();
const sellerAuthLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 10,
  standardHeaders: "draft-8",
  legacyHeaders: false,
  message: {
    success: false,
    message: "Too many seller authentication attempts. Try again later.",
  },
});
router.post("/register", protect, authorized("CUSTOMER"), registerSeller);
router.post("/login", sellerAuthLimiter, sellerLogin);
router.post("/forgot-password", sellerAuthLimiter, forgotPassword);
router.post("/reset-password", sellerAuthLimiter, resetPassword);
router.post("/verify-email", sellerAuthLimiter, verifyEmail);
router.post("/logout", sellerLogout);
router.post("/refresh", protect, requireSellerAccount, sellerRefresh);
router.get("/auth-status", protect, requireSellerAccount, getSellerAuthStatus);
router.get("/me", protect, authorized("SELLER"), getMyStore);
router.get(
  "/profile",
  protect,
  authorized("SELLER"),
  requireSellerAccount,
  getSellerProfile,
);
router.patch(
  "/profile",
  protect,
  authorized("SELLER"),
  requireSellerAccount,
  updateSellerProfile,
);
router.get(
  "/verification",
  protect,
  authorized("SELLER"),
  requireSellerAccount,
  getSellerVerificationStatus,
);
router.get(
  "/analytics",
  protect,
  authorized("SELLER"),
  requireApprovedSeller,
  getSellerAnalytics,
);
router.get(
  "/products",
  protect,
  authorized("SELLER"),
  requireApprovedSeller,
  getSellerProducts,
);
router.post(
  "/products",
  protect,
  authorized("SELLER"),
  requireApprovedSeller,
  createSellerProduct,
);
router.get(
  "/products/:id",
  protect,
  authorized("SELLER"),
  requireApprovedSeller,
  getSellerProduct,
);
router.patch(
  "/products/:id",
  protect,
  authorized("SELLER"),
  requireApprovedSeller,
  updateSellerProduct,
);
router.delete(
  "/products/:id",
  protect,
  authorized("SELLER"),
  requireApprovedSeller,
  deleteSellerProduct,
);
router.post(
  "/products/:id/submit",
  protect,
  authorized("SELLER"),
  requireApprovedSeller,
  submitProductForApproval,
);
router.get(
  "/inventory",
  protect,
  authorized("SELLER"),
  requireApprovedSeller,
  getSellerInventory,
);
router.patch(
  "/inventory/:productId",
  protect,
  authorized("SELLER"),
  requireApprovedSeller,
  adjustSellerInventory,
);
router.get(
  "/inventory/:productId/movements",
  protect,
  authorized("SELLER"),
  requireApprovedSeller,
  getStockMovements,
);
router.get(
  "/orders",
  protect,
  authorized("SELLER"),
  requireApprovedSeller,
  getSellerOrders,
);
router.get(
  "/orders/:id",
  protect,
  authorized("SELLER"),
  requireApprovedSeller,
  getSellerOrder,
);
router.patch(
  "/orders/:id/status",
  protect,
  authorized("SELLER"),
  requireApprovedSeller,
  updateSellerOrderStatus,
);
router.get(
  "/payouts/account",
  protect,
  authorized("SELLER"),
  requireApprovedSeller,
  getPayoutAccount,
);
router.get(
  "/payouts/balance",
  protect,
  authorized("SELLER"),
  requireApprovedSeller,
  getPayoutBalance,
);
router.get(
  "/payouts",
  protect,
  authorized("SELLER"),
  requireApprovedSeller,
  getPayoutHistory,
);
router.post(
  "/payouts",
  protect,
  authorized("SELLER"),
  requireApprovedSeller,
  requestPayout,
);
router.get(
  "/payouts/:id",
  protect,
  authorized("SELLER"),
  requireApprovedSeller,
  getSellerPayout,
);
router.get("/:slug", getStoreBySlug);
export default router;
