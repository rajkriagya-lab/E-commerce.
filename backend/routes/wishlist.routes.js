import express from "express";
import { protect } from "../middleware/auth.middleware.js";
import { authorized } from "../middleware/authorized.middleware.js";
import { addWishlistItem, checkWishlistItem, clearWishlist, getWishlist, removeWishlistItem } from "../controller/wishlist.controller.js";

const router = express.Router();
router.use(protect, authorized("CUSTOMER", "SELLER"));
router.get("/", getWishlist);
router.post("/items", addWishlistItem);
router.get("/items/:productId", checkWishlistItem);
router.delete("/items/:productId", removeWishlistItem);
router.delete("/", clearWishlist);
export default router;