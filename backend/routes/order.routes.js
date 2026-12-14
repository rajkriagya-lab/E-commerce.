import express from "express";
import { protect } from "../middleware/auth.middleware.js";
import { authorized } from "../middleware/authorized.middleware.js";
import {
  cancelOrder,
  createOrder,
  getAllOrders,
  getMyOrders,
  getOrderById,
  updateOrderStatus,
  requestReturn,
} from "../controller/order.controller.js";

const router = express.Router();
router.post("/", protect, authorized("CUSTOMER", "SELLER"), createOrder);
router.get("/", protect, authorized("ADMIN"), getAllOrders);
router.get("/my", protect, authorized("CUSTOMER", "SELLER"), getMyOrders);
router.get("/:id", protect, getOrderById);
router.post("/:id/return", protect, authorized("CUSTOMER", "SELLER"), requestReturn);
router.patch(
  "/:id/cancel",
  protect,
  authorized("CUSTOMER", "SELLER"),
  cancelOrder,
);
router.patch("/:id/status", protect, authorized("ADMIN"), updateOrderStatus);

export default router;
