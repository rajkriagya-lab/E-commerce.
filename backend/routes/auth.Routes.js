import express from "express";
import rateLimit from "express-rate-limit";
import { protect } from "../middleware/auth.middleware.js";
import {
    getMe,
    loginUser,
    logoutUser,
    registerUser,
    refreshSession,
    forgotPassword,
    resetPassword,
    verifyEmail,
    resendEmailVerification,
} from "../controller/auth.controller.js";

const router = express.Router();
const authLimiter = rateLimit({ windowMs: 15 * 60 * 1000, limit: 20, standardHeaders: "draft-8", legacyHeaders: false, message: { success: false, message: "Too many authentication attempts. Try again later." } });

router.post("/register", authLimiter, registerUser);
router.post("/login", authLimiter, loginUser);
router.post("/logout", logoutUser);
router.post("/forgot-password", authLimiter, forgotPassword);
router.post("/reset-password", authLimiter, resetPassword);
router.post("/verify-email", verifyEmail);
router.post("/verify-email/resend", protect, authLimiter, resendEmailVerification);
router.get("/me", protect, getMe);
router.post("/refresh", authLimiter, protect, refreshSession);

export default router;
