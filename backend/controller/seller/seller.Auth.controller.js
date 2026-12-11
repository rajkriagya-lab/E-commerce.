import bcrypt from "bcryptjs";
import prisma from "../../db.js";
import generateToken from "../../utils/generateToken.js";

const cookieOptions = () => ({
  httpOnly: true,
  secure: process.env.NODE_ENV === "production",
  sameSite: "strict",
  path: "/",
  maxAge: 7 * 24 * 60 * 60 * 1000,
});
const publicSeller = (seller) => ({
  id: seller.id,
  status: seller.status,
  storeName: seller.storeName,
  storeSlug: seller.storeSlug,
  businessName: seller.businessName,
  businessAddress: seller.businessAddress,
  panNumber: seller.panNumber,
  approvedAt: seller.approvedAt,
  rejectionReason: seller.rejectionReason,
});
const slugify = (value) =>
  value
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");

export const registerSeller = async (req, res) => {
  try {
    const storeName =
      typeof req.body.storeName === "string"
        ? req.body.storeName.trim().replace(/\s+/g, " ")
        : "";
    const storeSlug = slugify(
      typeof req.body.storeSlug === "string" && req.body.storeSlug.trim()
        ? req.body.storeSlug
        : storeName,
    );
    if (storeName.length < 2 || storeName.length > 100 || !storeSlug)
      return res
        .status(400)
        .json({
          success: false,
          message: "Enter a store name between 2 and 100 characters.",
        });
    const current = await prisma.seller.findUnique({
      where: { userId: req.user.id },
    });
    if (current)
      return res
        .status(409)
        .json({
          success: false,
          message: "A seller application already exists for this account.",
          seller: publicSeller(current),
        });
    const seller = await prisma.$transaction(async (tx) => {
      const created = await tx.seller.create({
        data: {
          userId: req.user.id,
          storeName,
          storeSlug,
          businessName:
            typeof req.body.businessName === "string"
              ? req.body.businessName.trim() || null
              : null,
          businessAddress:
            typeof req.body.businessAddress === "string"
              ? req.body.businessAddress.trim() || null
              : null,
          panNumber:
            typeof req.body.panNumber === "string"
              ? req.body.panNumber.trim() || null
              : null,
          phone:
            typeof req.body.phone === "string"
              ? req.body.phone.trim() || null
              : null,
        },
      });
      await tx.user.update({
        where: { id: req.user.id },
        data: { role: "SELLER" },
      });
      return created;
    });
    return res
      .status(201)
      .json({
        success: true,
        message: "Seller application submitted and pending admin approval.",
        seller: publicSeller(seller),
      });
  } catch (error) {
    if (error?.code === "P2002")
      return res
        .status(409)
        .json({
          success: false,
          message: "The store URL, PAN, or seller account is already in use.",
        });
    console.error("Seller registration failed:", error);
    return res
      .status(500)
      .json({
        success: false,
        message: "Unable to submit seller application.",
      });
  }
};

export const sellerLogin = async (req, res) => {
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
    const user = await prisma.user.findUnique({
      where: { email },
      include: { seller: true },
    });
    if (
      !user ||
      user.deletedAt ||
      user.status !== "ACTIVE" ||
      !user.seller ||
      !(await bcrypt.compare(password, user.password))
    )
      return res
        .status(401)
        .json({ success: false, message: "Invalid seller credentials." });
    res.cookie("token", generateToken(user.id), cookieOptions());
    return res.json({
      success: true,
      message: "Seller signed in.",
      seller: publicSeller(user.seller),
      emailVerified: user.emailVerified,
    });
  } catch (error) {
    console.error("Seller login failed:", error);
    return res
      .status(500)
      .json({ success: false, message: "Unable to sign in." });
  }
};

export const sellerLogout = (_req, res) => {
  res.clearCookie("token", { ...cookieOptions(), maxAge: undefined });
  return res.json({ success: true, message: "Seller signed out." });
};

export const sellerRefresh = async (req, res) => {
  const seller = await prisma.seller.findUnique({
    where: { userId: req.user.id },
    select: { id: true },
  });
  if (!seller)
    return res
      .status(403)
      .json({ success: false, message: "A seller account is required." });
  res.cookie("token", generateToken(req.user.id), cookieOptions());
  return res.json({ success: true, message: "Seller session refreshed." });
};

export const getSellerAuthStatus = async (req, res) => {
  const seller = await prisma.seller.findUnique({
    where: { userId: req.user.id },
  });
  if (!seller)
    return res
      .status(404)
      .json({ success: false, message: "Seller account not found." });
  return res.json({
    success: true,
    seller: publicSeller(seller),
    emailVerified: req.user.emailVerified,
  });
};
