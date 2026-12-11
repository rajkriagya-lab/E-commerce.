import express from "express";
import { protect } from "../middleware/auth.middleware.js";
import { authorized } from "../middleware/authorized.middleware.js";
import { requireApprovedSeller } from "../middleware/seller.middleware.js";
import { reportProduct } from "../controller/report.controller.js";
import {
    createProduct,
    deleteProduct,
    getProductById,
    getProducts,
    getProductBySlug,
    getFeaturedProducts,
    getTrendingProducts,
    getNewArrivals,
    getRelatedProducts,
    getProductAvailability,
    updateProduct,
} from "../controller/product.controller.js";

const router = express.Router();

router.get("/", getProducts);
router.get("/featured", getFeaturedProducts);
router.get("/trending", getTrendingProducts);
router.get("/new-arrivals", getNewArrivals);
router.get("/slug/:slug", getProductBySlug);
router.get("/:id/related", getRelatedProducts);
router.post("/:id/report", protect, authorized("CUSTOMER", "SELLER"), reportProduct);
router.get("/:id/availability", getProductAvailability);
router.get("/:id", getProductById);
router.post("/", protect, authorized("SELLER", "ADMIN"), requireApprovedSeller, createProduct);
router.patch("/:id", protect, authorized("SELLER", "ADMIN"), requireApprovedSeller, updateProduct);
router.delete("/:id", protect, authorized("SELLER", "ADMIN"), requireApprovedSeller, deleteProduct);

export default router;
