import prisma from "../db.js";

const slugify = (value) =>
  value
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");

export const createSellerStore = async (req, res) => {
  try {
    const storeName =
      typeof req.body.storeName === "string"
        ? req.body.storeName.trim().replace(/\s+/g, " ")
        : "";
    const storeSlug = slugify(req.body.storeSlug || storeName);
    if (storeName.length < 2 || storeName.length > 100 || !storeSlug) {
      return res
        .status(400)
        .json({
          success: false,
          message: "Enter a store name between 2 and 100 characters.",
        });
    }
    const seller = await prisma.$transaction(async (tx) => {
      const created = await tx.seller.create({
        data: { userId: req.user.id, storeName, storeSlug },
      });
      await tx.user.update({
        where: { id: req.user.id },
        data: { role: "SELLER" },
      });
      return created;
    });
    return res
      .status(201)
      .json({ success: true, message: "Seller store created.", seller });
  } catch (error) {
    if (error?.code === "P2002")
      return res
        .status(409)
        .json({
          success: false,
          message: "That store name or URL is already in use.",
        });
    console.error("Create seller store failed:", error);
    return res
      .status(500)
      .json({ success: false, message: "Unable to create your seller store." });
  }
};

export const getMyStore = async (req, res) => {
  try {
    const seller = await prisma.seller.findUnique({
      where: { userId: req.user.id },
      include: { _count: { select: { products: true } } },
    });
    if (!seller)
      return res
        .status(404)
        .json({ success: false, message: "Seller store not found." });
    return res.json({ success: true, seller });
  } catch (error) {
    console.error("Get seller store failed:", error);
    return res
      .status(500)
      .json({ success: false, message: "Unable to load your store." });
  }
};

export const getStoreBySlug = async (req, res) => {
  try {
    const seller = await prisma.seller.findUnique({
      where: { storeSlug: req.params.slug, status: "APPROVED" },
      select: {
        id: true,
        storeName: true,
        storeSlug: true,
        products: {
          where: { status: "APPROVED", isActive: true, category: { isActive: true } },
          include: { image: { orderBy: { position: "asc" } }, category: true },
          orderBy: { createdAt: "desc" },
        },
      },
    });
    if (!seller)
      return res
        .status(404)
        .json({ success: false, message: "Store not found." });
    return res.json({ success: true, seller });
  } catch (error) {
    console.error("Get public store failed:", error);
    return res
      .status(500)
      .json({ success: false, message: "Unable to load this store." });
  }
};
