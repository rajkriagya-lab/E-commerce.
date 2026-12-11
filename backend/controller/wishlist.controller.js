import prisma from "../db.js";

const includeItems = {
  items: {
    include: {
      product: {
        include: {
          category: true,
          seller: { select: { id: true, storeName: true, storeSlug: true } },
          image: { orderBy: { position: "asc" }, take: 1 },
        },
      },
    },
    orderBy: { createdAt: "desc" },
  },
};

const getOrCreateWishlist = (userId) =>
  prisma.wishlist.upsert({
    where: { userId },
    create: { userId },
    update: {},
    include: includeItems,
  });

export const getWishlist = async (req, res) => {
  try {
    const wishlist = await getOrCreateWishlist(req.user.id);
    return res.json({ success: true, wishlist });
  } catch (error) {
    console.error("Get wishlist failed:", error);
    return res
      .status(500)
      .json({ success: false, message: "Unable to load your wishlist." });
  }
};

export const addWishlistItem = async (req, res) => {
  try {
    const { productId } = req.body;
    if (typeof productId !== "string" || !productId.trim()) {
      return res
        .status(400)
        .json({ success: false, message: "Product ID is required." });
    }
    const product = await prisma.product.findFirst({
      where: {
        id: productId,
        isActive: true,
        status: "APPROVED",
        seller: { is: { status: "APPROVED" } },
        category: { isActive: true },
      },
      select: { id: true },
    });
    if (!product)
      return res
        .status(404)
        .json({ success: false, message: "Product not found." });

    const wishlist = await prisma.wishlist.upsert({
      where: { userId: req.user.id },
      create: { userId: req.user.id },
      update: {},
      select: { id: true },
    });
    await prisma.wishlistItem.upsert({
      where: { wishlistId_productId: { wishlistId: wishlist.id, productId } },
      create: { wishlistId: wishlist.id, productId },
      update: {},
    });
    return res
      .status(201)
      .json({
        success: true,
        message: "Product added to wishlist.",
        wishlist: await getOrCreateWishlist(req.user.id),
      });
  } catch (error) {
    console.error("Add wishlist item failed:", error);
    return res
      .status(500)
      .json({ success: false, message: "Unable to update your wishlist." });
  }
};

export const removeWishlistItem = async (req, res) => {
  try {
    const wishlist = await prisma.wishlist.findUnique({
      where: { userId: req.user.id },
      select: { id: true },
    });
    if (!wishlist)
      return res
        .status(404)
        .json({ success: false, message: "Wishlist item not found." });
    const deleted = await prisma.wishlistItem.deleteMany({
      where: { wishlistId: wishlist.id, productId: req.params.productId },
    });
    if (!deleted.count)
      return res
        .status(404)
        .json({ success: false, message: "Wishlist item not found." });
    return res.json({
      success: true,
      message: "Product removed from wishlist.",
    });
  } catch (error) {
    console.error("Remove wishlist item failed:", error);
    return res
      .status(500)
      .json({ success: false, message: "Unable to update your wishlist." });
  }
};

export const clearWishlist = async (req, res) => {
  try {
    const wishlist = await prisma.wishlist.findUnique({
      where: { userId: req.user.id },
      select: { id: true },
    });
    if (wishlist)
      await prisma.wishlistItem.deleteMany({
        where: { wishlistId: wishlist.id },
      });
    return res.json({ success: true, message: "Wishlist cleared." });
  } catch (error) {
    console.error("Clear wishlist failed:", error);
    return res
      .status(500)
      .json({ success: false, message: "Unable to clear your wishlist." });
  }
};

export const checkWishlistItem = async (req, res) => {
  try {
    const item = await prisma.wishlistItem.findFirst({
      where: {
        productId: req.params.productId,
        wishlist: { userId: req.user.id },
      },
      select: { id: true },
    });
    return res.json({ success: true, isInWishlist: Boolean(item) });
  } catch (error) {
    console.error("Check wishlist failed:", error);
    return res
      .status(500)
      .json({ success: false, message: "Unable to check your wishlist." });
  }
};
