import prisma from "../../db.js";
import {
  createProduct,
  deleteProduct,
  updateProduct,
} from "../product.controller.js";

export const createSellerProduct = createProduct;
export const updateSellerProduct = updateProduct;
export const deleteSellerProduct = deleteProduct;

export const getSellerProducts = async (req, res) => {
  try {
    const page = Math.max(1, Number.parseInt(req.query.page, 10) || 1);
    const limit = Math.min(
      100,
      Math.max(1, Number.parseInt(req.query.limit, 10) || 20),
    );
    const where = {
      sellerId: req.seller.id,
      ...(req.query.status ? { status: req.query.status } : {}),
    };
    const [products, total] = await Promise.all([
      prisma.product.findMany({
        where,
        include: {
          category: true,
          image: { orderBy: { position: "asc" } },
          variants: true,
        },
        orderBy: { updatedAt: "desc" },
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
    console.error("List seller products failed:", error);
    return res
      .status(500)
      .json({ success: false, message: "Unable to load seller products." });
  }
};

export const getSellerProduct = async (req, res) => {
  try {
    const product = await prisma.product.findFirst({
      where: { id: req.params.id, sellerId: req.seller.id },
      include: {
        category: true,
        image: { orderBy: { position: "asc" } },
        variants: true,
      },
    });
    if (!product)
      return res
        .status(404)
        .json({ success: false, message: "Product not found." });
    return res.json({ success: true, product });
  } catch (error) {
    console.error("Get seller product failed:", error);
    return res
      .status(500)
      .json({ success: false, message: "Unable to load product." });
  }
};

export const submitProductForApproval = async (req, res) => {
  try {
    const product = await prisma.product.findFirst({
      where: { id: req.params.id, sellerId: req.seller.id },
    });
    if (!product)
      return res
        .status(404)
        .json({ success: false, message: "Product not found." });
    if (product.status === "APPROVED")
      return res
        .status(409)
        .json({
          success: false,
          message:
            "Approved products cannot be resubmitted without an admin status change.",
        });
    const updated = await prisma.product.update({
      where: { id: product.id },
      data: { status: "PENDING" },
    });
    return res.json({
      success: true,
      message: "Product submitted for admin approval.",
      product: updated,
    });
  } catch (error) {
    console.error("Submit product failed:", error);
    return res
      .status(500)
      .json({ success: false, message: "Unable to submit product." });
  }
};
