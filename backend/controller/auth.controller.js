import { createHash, randomBytes } from "node:crypto";
import { prisma } from "../db.js";
import bcrypt from "bcryptjs";
import generateToken from "../utils/generateToken.js";
import { sendTransactionalEmail } from "../services/email.service.js";

const cookieOptions = () => ({
  httpOnly: true,
  secure: process.env.NODE_ENV === "production",
  sameSite: "strict",
  path: "/",
  maxAge: 7 * 24 * 60 * 60 * 1000,
});
const publicUser = ({
  id,
  name,
  email,
  phone,
  avatar,
  createdAt,
  role,
  emailVerified,
}) => ({ id, name, email, phone, avatar, createdAt, role, emailVerified });
const hashToken = (token) => createHash("sha256").update(token).digest("hex");

const sendAccountToken = async (user, type) => {
  const rawToken = randomBytes(32).toString("hex");
  const tokenHash = hashToken(rawToken);
  const expiresAt = new Date(
    Date.now() + (type === "PASSWORD_RESET" ? 30 : 24 * 60) * 60 * 1000,
  );
  await prisma.$transaction([
    prisma.authToken.updateMany({
      where: { userId: user.id, type, consumedAt: null },
      data: { consumedAt: new Date() },
    }),
    prisma.authToken.create({
      data: { userId: user.id, type, tokenHash, expiresAt },
    }),
  ]);
  const base = (process.env.FRONTEND_URL || "http://localhost:5173").replace(
    /\/$/,
    "",
  );
  const url =
    type === "PASSWORD_RESET"
      ? `${base}/reset-password?token=${rawToken}`
      : `${base}/verify-email?token=${rawToken}`;
  const subject =
    type === "PASSWORD_RESET"
      ? "Reset your password"
      : "Verify your email address";
  const action =
    type === "PASSWORD_RESET"
      ? "reset your password"
      : "verify your email address";
  await sendTransactionalEmail({
    to: user.email,
    subject,
    text: `Use this link to ${action}: ${url}\nThis link expires at ${expiresAt.toISOString()}. If you did not request this, ignore this email.`,
  });
};

export const registerUser = async (req, res) => {
  try {
    const name =
      typeof req.body.name === "string"
        ? req.body.name.trim().replace(/\s+/g, " ")
        : "";
    const email =
      typeof req.body.email === "string"
        ? req.body.email.trim().toLowerCase()
        : "";
    const { password } = req.body;
    if (!name || !email || !password)
      return res
        .status(400)
        .json({
          success: false,
          message: "Name, email, and password are required.",
        });
    if (name.length > 80 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email))
      return res
        .status(400)
        .json({
          success: false,
          message: "Enter a valid name and email address.",
        });
    if (
      typeof password !== "string" ||
      Buffer.byteLength(password, "utf8") < 8 ||
      Buffer.byteLength(password, "utf8") > 72
    )
      return res
        .status(400)
        .json({
          success: false,
          message: "Password must be between 8 and 72 bytes.",
        });
    const hashedPassword = await bcrypt.hash(password, 12);
    const user = await prisma.user.create({
      data: { name, email, password: hashedPassword, role: "CUSTOMER" },
    });
    let verificationEmailSent = false;
    try {
      await sendAccountToken(user, "EMAIL_VERIFICATION");
      verificationEmailSent = true;
    } catch (emailError) {
      console.error("Verification email delivery failed:", emailError.message);
    }
    res.cookie("token", generateToken(user.id), cookieOptions());
    return res
      .status(201)
      .json({
        success: true,
        message: verificationEmailSent
          ? "Account created. Check your email to verify your address."
          : "Account created. Email verification is pending configuration.",
        user: publicUser(user),
      });
  } catch (error) {
    if (error?.code === "P2002")
      return res
        .status(409)
        .json({
          success: false,
          message: "An account with this email already exists.",
        });
    console.error("Register user failed:", error);
    return res
      .status(500)
      .json({ success: false, message: "Unable to create your account." });
  }
};

export const loginUser = async (req, res) => {
  try {
    const email =
      typeof req.body.email === "string"
        ? req.body.email.trim().toLowerCase()
        : "";
    const { password } = req.body;
    if (!email || typeof password !== "string")
      return res
        .status(400)
        .json({ success: false, message: "Email and password are required." });
    const user = await prisma.user.findUnique({ where: { email } });
    if (
      !user ||
      user.deletedAt ||
      user.status !== "ACTIVE" ||
      !(await bcrypt.compare(password, user.password))
    )
      return res
        .status(401)
        .json({ success: false, message: "Invalid credentials." });
    res.cookie("token", generateToken(user.id), cookieOptions());
    return res.json({
      success: true,
      message: "Logged in successfully.",
      user: publicUser(user),
    });
  } catch (error) {
    console.error("Login failed:", error);
    return res
      .status(500)
      .json({ success: false, message: "Unable to log in." });
  }
};

export const logoutUser = async (_req, res) => {
  res.clearCookie("token", { ...cookieOptions(), maxAge: undefined });
  return res.json({ success: true, message: "Logged out successfully." });
};

export const getMe = async (req, res) =>
  res.json({ success: true, user: publicUser(req.user) });

export const refreshSession = async (req, res) => {
  res.cookie("token", generateToken(req.user.id), cookieOptions());
  return res.json({ success: true, message: "Session refreshed." });
};

export const forgotPassword = async (req, res) => {
  const email =
    typeof req.body.email === "string"
      ? req.body.email.trim().toLowerCase()
      : "";
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email))
    return res
      .status(400)
      .json({ success: false, message: "Enter a valid email address." });
  const user = await prisma.user.findUnique({ where: { email } });
  if (user) {
    try {
      await sendAccountToken(user, "PASSWORD_RESET");
    } catch (error) {
      console.error("Password reset email failed:", error.message);
      return res
        .status(error.status || 503)
        .json({
          success: false,
          message: "Password reset email could not be sent.",
        });
    }
  }
  return res
    .status(202)
    .json({
      success: true,
      message:
        "If an account exists for that address, password reset instructions have been sent.",
    });
};

export const resetPassword = async (req, res) => {
  const { token, password } = req.body;
  if (
    typeof token !== "string" ||
    typeof password !== "string" ||
    Buffer.byteLength(password, "utf8") < 8 ||
    Buffer.byteLength(password, "utf8") > 72
  )
    return res
      .status(400)
      .json({
        success: false,
        message:
          "A valid token and a password between 8 and 72 bytes are required.",
      });
  const tokenHash = hashToken(token);
  const row = await prisma.authToken.findFirst({
    where: {
      tokenHash,
      type: "PASSWORD_RESET",
      consumedAt: null,
      expiresAt: { gt: new Date() },
    },
  });
  if (!row)
    return res
      .status(400)
      .json({
        success: false,
        message: "This password reset link is invalid or expired.",
      });
  const passwordHash = await bcrypt.hash(password, 12);
  const changed = await prisma.$transaction(async (tx) => {
    const tokenUpdate = await tx.authToken.updateMany({
      where: { id: row.id, consumedAt: null, expiresAt: { gt: new Date() } },
      data: { consumedAt: new Date() },
    });
    if (tokenUpdate.count !== 1) return false;
    await tx.user.update({
      where: { id: row.userId },
      data: { password: passwordHash },
    });
    await tx.authToken.updateMany({
      where: { userId: row.userId, type: "PASSWORD_RESET", consumedAt: null },
      data: { consumedAt: new Date() },
    });
    return true;
  });
  if (!changed)
    return res
      .status(409)
      .json({
        success: false,
        message: "This password reset link has already been used.",
      });
  return res.json({ success: true, message: "Password updated successfully." });
};

export const verifyEmail = async (req, res) => {
  const token = req.body.token ?? req.query.token;
  if (typeof token !== "string" || !token)
    return res
      .status(400)
      .json({ success: false, message: "Verification token is required." });
  const row = await prisma.authToken.findFirst({
    where: {
      tokenHash: hashToken(token),
      type: "EMAIL_VERIFICATION",
      consumedAt: null,
      expiresAt: { gt: new Date() },
    },
  });
  if (!row)
    return res
      .status(400)
      .json({
        success: false,
        message: "This verification link is invalid or expired.",
      });
  const updated = await prisma.$transaction(async (tx) => {
    const used = await tx.authToken.updateMany({
      where: { id: row.id, consumedAt: null, expiresAt: { gt: new Date() } },
      data: { consumedAt: new Date() },
    });
    if (used.count !== 1) return false;
    await tx.user.update({
      where: { id: row.userId },
      data: { emailVerified: true },
    });
    return true;
  });
  if (!updated)
    return res
      .status(409)
      .json({
        success: false,
        message: "This verification link has already been used.",
      });
  return res.json({ success: true, message: "Email address verified." });
};

export const resendEmailVerification = async (req, res) => {
  if (req.user.emailVerified)
    return res.json({
      success: true,
      message: "Email address is already verified.",
    });
  try {
    await sendAccountToken(req.user, "EMAIL_VERIFICATION");
    return res.json({ success: true, message: "Verification email sent." });
  } catch (error) {
    console.error("Verification resend failed:", error.message);
    return res
      .status(error.status || 503)
      .json({
        success: false,
        message: "Verification email could not be sent.",
      });
  }
};
