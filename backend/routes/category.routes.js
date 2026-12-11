import express from "express";
import {
    createCategory,
    deleteCategory,
    getAllCategories,
    getCategoryById,
    getCategoryBySlug,
    getCategoryHierarchy,
    searchCategories,
    getCategoryProducts,
    getSellerCategories,
    updateCategory,
} from "../controller/category.controller.js";
import { protect } from "../middleware/auth.middleware.js";
import { authorized } from "../middleware/authorized.middleware.js";

const router = express.Router();

router.get("/", getAllCategories);
router.get("/search", searchCategories);
router.get("/hierarchy", getCategoryHierarchy);
router.get("/slug/:slug", getCategoryBySlug);
router.get("/slug/:slug/products", getCategoryProducts);
router.get("/seller/:sellerId", getSellerCategories);
router.get("/:id", getCategoryById);
router.post("/", protect, authorized("ADMIN"), createCategory);
router.patch("/:id", protect, authorized("ADMIN"), updateCategory);
router.delete("/:id", protect, authorized("ADMIN"), deleteCategory);

export default router;
