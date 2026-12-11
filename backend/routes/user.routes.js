import express from "express";
import { protect } from "../middleware/auth.middleware.js";
import {
    getMyProfile,
    getAccountInformation,
    changePassword,
    deleteMyAccount,
    handleAvatarUploadError,
    updateMyProfile,
    uploadProfileAvatar,
} from "../controller/user.controller.js";

const router = express.Router();

router.get("/me", protect, getMyProfile);
router.get("/account", protect, getAccountInformation);
router.patch("/password", protect, changePassword);
router.delete("/me", protect, deleteMyAccount);
router.patch("/me", protect, uploadProfileAvatar, handleAvatarUploadError, updateMyProfile);

export default router;