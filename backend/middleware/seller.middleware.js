import prisma from "../db.js";

export const requireApprovedSeller = async (req, res, next) => {
  if (req.user?.role === "ADMIN") return next();
  try {
    const seller = await prisma.seller.findUnique({ where: { userId: req.user.id } });
    if (!seller) return res.status(403).json({ success: false, message: "A seller account is required." });
    req.seller = seller;
    if (seller.status !== "APPROVED") return res.status(403).json({ success: false, message: `Seller account is ${seller.status.toLowerCase()}. Selling access requires approval.` });
    return next();
  } catch (error) {
    console.error("Seller authorization failed:", error);
    return res.status(500).json({ success: false, message: "Unable to verify seller access." });
  }
};

export const requireSellerAccount = async (req, res, next) => {
  try {
    const seller = await prisma.seller.findUnique({ where: { userId: req.user.id } });
    if (!seller) return res.status(403).json({ success: false, message: "A seller account is required." });
    req.seller = seller;
    return next();
  } catch (error) {
    console.error("Seller account lookup failed:", error);
    return res.status(500).json({ success: false, message: "Unable to load seller account." });
  }
};