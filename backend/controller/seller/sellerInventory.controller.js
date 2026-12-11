import prisma from "../../db.js";
export const getSellerInventory = async (req, res) => {
  try {
    const page = Math.max(1, Number.parseInt(req.query.page, 10) || 1);
    const limit = Math.min(
      100,
      Math.max(1, Number.parseInt(req.query.limit, 10) || 50),
    );
    const threshold = Math.min(
      1000,
      Math.max(0, Number.parseInt(req.query.lowStock, 10) || 10),
    );
    const where = {
      sellerId: req.seller.id,
      ...(req.query.outOfStock === "true"
        ? { stock: 0 }
        : req.query.lowStock !== undefined
          ? { stock: { lte: threshold } }
          : {}),
    };
    const [products, total] = await Promise.all([
      prisma.product.findMany({
        where,
        select: {
          id: true,
          name: true,
          sku: true,
          stock: true,
          status: true,
          isActive: true,
          updatedAt: true,
        },
        orderBy: { stock: "asc" },
        skip: (page - 1) * limit,
        take: limit,
      }),
      prisma.product.count({ where }),
    ]);
    return res.json({
      success: true,
      products,
      pagination: { page, limit, total, pages: Math.ceil(total / limit) },
    });
  } catch (error) {
    console.error("Get seller inventory failed:", error);
    return res
      .status(500)
      .json({ success: false, message: "Unable to load inventory." });
  }
};
export const adjustSellerInventory = async (req, res) => {
  try {
    const stock = Number(req.body.stock);
    if (!Number.isInteger(stock) || stock < 0 || stock > 10000000)
      return res
        .status(400)
        .json({
          success: false,
          message: "Stock must be a whole number from 0 to 10,000,000.",
        });
    const reason =
      typeof req.body.reason === "string"
        ? req.body.reason.trim().slice(0, 120)
        : "";
    if (!reason)
      return res
        .status(400)
        .json({
          success: false,
          message: "A reason for the stock adjustment is required.",
        });
    const before = await prisma.product.findFirst({
      where: { id: req.params.productId, sellerId: req.seller.id },
      select: { id: true, stock: true, sku: true },
    });
    if (!before)
      return res
        .status(404)
        .json({ success: false, message: "Product not found." });
    const data = { stock };
    if (req.body.sku !== undefined) {
      if (req.body.sku !== null && typeof req.body.sku !== "string")
        return res
          .status(400)
          .json({ success: false, message: "SKU must be text or null." });
      data.sku =
        typeof req.body.sku === "string"
          ? req.body.sku.trim().slice(0, 80) || null
          : null;
    }
    const result = await prisma.$transaction(async (tx) => {
      const changed = await tx.product.updateMany({
        where: { id: before.id, sellerId: req.seller.id, stock: before.stock },
        data,
      });
      if (!changed.count)
        throw Object.assign(
          new Error(
            "Inventory changed while you were editing. Reload and retry.",
          ),
          { status: 409 },
        );
      const delta = stock - before.stock;
      if (delta)
        await tx.stockMovement.create({
          data: {
            productId: before.id,
            quantity: delta,
            reason,
            referenceId: req.user.id,
          },
        });
      return tx.product.findUnique({
        where: { id: before.id },
        select: {
          id: true,
          name: true,
          sku: true,
          stock: true,
          updatedAt: true,
        },
      });
    });
    return res.json({
      success: true,
      message: "Inventory updated.",
      product: result,
    });
  } catch (error) {
    if (error.status)
      return res
        .status(error.status)
        .json({ success: false, message: error.message });
    if (error?.code === "P2002")
      return res
        .status(409)
        .json({
          success: false,
          message: "That SKU is already assigned to another product.",
        });
    console.error("Adjust inventory failed:", error);
    return res
      .status(500)
      .json({ success: false, message: "Unable to update inventory." });
  }
};
export const getStockMovements = async (req, res) => {
  try {
    const product = await prisma.product.findFirst({
      where: { id: req.params.productId, sellerId: req.seller.id },
      select: { id: true },
    });
    if (!product)
      return res
        .status(404)
        .json({ success: false, message: "Product not found." });
    const page = Math.max(1, Number.parseInt(req.query.page, 10) || 1);
    const limit = Math.min(
      100,
      Math.max(1, Number.parseInt(req.query.limit, 10) || 30),
    );
    const [movements, total] = await Promise.all([
      prisma.stockMovement.findMany({
        where: { productId: product.id },
        orderBy: { createdAt: "desc" },
        skip: (page - 1) * limit,
        take: limit,
      }),
      prisma.stockMovement.count({ where: { productId: product.id } }),
    ]);
    return res.json({
      success: true,
      movements,
      pagination: { page, limit, total, pages: Math.ceil(total / limit) },
    });
  } catch (error) {
    console.error("Stock movement history failed:", error);
    return res
      .status(500)
      .json({ success: false, message: "Unable to load stock history." });
  }
};
