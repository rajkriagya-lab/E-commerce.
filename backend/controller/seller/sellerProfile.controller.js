import prisma from "../../db.js";
const slugify = (value) =>
  value
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
export const getSellerProfile = async (req, res) => {
  try {
    const seller = await prisma.seller.findUnique({
      where: { id: req.seller.id },
      include: {
        user: {
          select: {
            id: true,
            name: true,
            email: true,
            emailVerified: true,
            phone: true,
          },
        },
        _count: { select: { products: true, sellerOrders: true } },
      },
    });
    return res.json({ success: true, seller });
  } catch (error) {
    console.error("Get seller profile failed:", error);
    return res
      .status(500)
      .json({ success: false, message: "Unable to load seller profile." });
  }
};
export const updateSellerProfile = async (req, res) => {
  try {
    const data = {};
    for (const field of [
      "storeName",
      "businessName",
      "businessAddress",
      "phone",
      "logo",
      "description",
    ])
      if (req.body[field] !== undefined) {
        if (typeof req.body[field] !== "string")
          return res
            .status(400)
            .json({ success: false, message: `${field} must be text.` });
        const value = req.body[field].trim();
        if (field === "storeName" && (value.length < 2 || value.length > 100))
          return res
            .status(400)
            .json({
              success: false,
              message: "Store name must be between 2 and 100 characters.",
            });
        data[field] = field === "storeName" ? value : value || null;
      }
    if (req.body.storeName !== undefined && !req.body.storeSlug) {
      data.storeSlug = slugify(req.body.storeName);
      if (!data.storeSlug)
        return res
          .status(400)
          .json({
            success: false,
            message: "Store name must contain letters or numbers.",
          });
    }
    if (req.body.storeSlug !== undefined) {
      if (typeof req.body.storeSlug !== "string")
        return res
          .status(400)
          .json({ success: false, message: "Store URL must be text." });
      data.storeSlug = slugify(req.body.storeSlug);
      if (!data.storeSlug)
        return res
          .status(400)
          .json({
            success: false,
            message: "Store URL must contain letters or numbers.",
          });
    }
    if (req.body.panNumber !== undefined) {
      if (req.body.panNumber !== null && typeof req.body.panNumber !== "string")
        return res
          .status(400)
          .json({
            success: false,
            message: "PAN number must be text or null.",
          });
      data.panNumber =
        typeof req.body.panNumber === "string"
          ? req.body.panNumber.trim() || null
          : null;
    }
    if (!Object.keys(data).length)
      return res
        .status(400)
        .json({ success: false, message: "Provide seller fields to update." });
    const seller = await prisma.seller.update({
      where: { id: req.seller.id },
      data,
    });
    return res.json({
      success: true,
      message: "Seller profile updated.",
      seller,
    });
  } catch (error) {
    if (error?.code === "P2002")
      return res
        .status(409)
        .json({
          success: false,
          message: "Store URL or PAN is already in use.",
        });
    console.error("Update seller profile failed:", error);
    return res
      .status(500)
      .json({ success: false, message: "Unable to update seller profile." });
  }
};
export const getSellerVerificationStatus = async (req, res) =>
  res.json({
    success: true,
    status: req.seller.status,
    approvedAt: req.seller.approvedAt,
    rejectionReason: req.seller.rejectionReason,
    emailVerified: req.user.emailVerified,
  });
