import express from "express";
import { protect } from "../middleware/auth.middleware.js";
import { handleImageUploadError, uploadImages, uploadImagesToCloudinary, deleteCloudinaryImage } from "../controller/upload.controller.js";
const router = express.Router();
router.use(protect);
router.post("/images", uploadImages, handleImageUploadError, uploadImagesToCloudinary);
router.delete("/images", deleteCloudinaryImage);
export default router;