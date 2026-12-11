import prisma from "../../db.js";
import { updateProduct } from "../product.controller.js";
const include = {
  category: true,
  seller: { select: { id: true, storeName: true, storeSlug: true } },
  image: { orderBy: { position: "asc" } },
  _count: { select: { orderItems: true, reviews: true, reports: true } },
};
export const listAdminProducts = async (req, res) => {
  try {
    const page = Math.max(1, Number.parseInt(req.query.page, 10) || 1),
      limit = Math.min(
        100,
        Math.max(1, Number.parseInt(req.query.limit, 10) || 25),
      );
    const where = {
      ...(req.query.status ? { status: req.query.status } : {}),
      ...(req.query.q
        ? {
            OR: [
              { name: { contains: String(req.query.q), mode: "insensitive" } },
              { sku: { contains: String(req.query.q), mode: "insensitive" } },
            ],
          }
        : {}),
    };
    const [products, total] = await Promise.all([
      prisma.product.findMany({
        where,
        include,
        orderBy: { createdAt: "desc" },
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
    console.error("Admin products failed:", error);
    return res
      .status(500)
      .json({ success: false, message: "Unable to load products." });
  }
};
export const listPendingProducts = async (req, res) => {
  try {
    const page = Math.max(1, Number.parseInt(req.query.page, 10) || 1),
      limit = Math.min(
        100,
        Math.max(1, Number.parseInt(req.query.limit, 10) || 25),
      ),
      where = { status: "PENDING" };
    const [products, total] = await Promise.all([
      prisma.product.findMany({
        where,
        include,
        orderBy: { createdAt: "asc" },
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
    console.error("Pending products failed:", error);
    return res
      .status(500)
      .json({ success: false, message: "Unable to load pending products." });
  }
};
export const approveProduct = async (req, res) => {
  try {
    const p = await prisma.product.update({
      where: { id: req.params.id },
      data: { status: "APPROVED", isActive: true },
      include,
    });
    return res.json({
      success: true,
      message: "Product approved.",
      product: p,
    });
  } catch (error) {
    if (error?.code === "P2025")
      return res
        .status(404)
        .json({ success: false, message: "Product not found." });
    console.error("Approve product failed:", error);
    return res
      .status(500)
      .json({ success: false, message: "Unable to approve product." });
  }
};
export const rejectProduct = async (req, res) => {
  try {
    const p = await prisma.product.update({
      where: { id: req.params.id },
      data: { status: "REJECTED", isActive: false },
      include,
    });
    return res.json({
      success: true,
      message: "Product rejected.",
      product: p,
    });
  } catch (error) {
    if (error?.code === "P2025")
      return res
        .status(404)
        .json({ success: false, message: "Product not found." });
    return res
      .status(500)
      .json({ success: false, message: "Unable to reject product." });
  }
};
export const featureProduct = async (req, res) => {
  try {
    const p = await prisma.product.update({
      where: { id: req.params.id },
      data: { isFeatured: true },
      include,
    });
    return res.json({ success: true, product: p });
  } catch (error) {
    if (error?.code === "P2025")
      return res
        .status(404)
        .json({ success: false, message: "Product not found." });
    return res
      .status(500)
      .json({ success: false, message: "Unable to feature product." });
  }
};
export const unfeatureProduct = async (req, res) => {
  try {
    const p = await prisma.product.update({
      where: { id: req.params.id },
      data: { isFeatured: false },
      include,
    });
    return res.json({ success: true, product: p });
  } catch (error) {
    if (error?.code === "P2025")
      return res
        .status(404)
        .json({ success: false, message: "Product not found." });
    return res
      .status(500)
      .json({ success: false, message: "Unable to unfeature product." });
  }
};
export const adminUpdateProduct = updateProduct;
export const removeAdminProduct = async (req, res) => {
  try {
    const p = await prisma.product.update({
      where: { id: req.params.id },
      data: { isActive: false, isFeatured: false },
      include,
    });
    return res.json({
      success: true,
      message:
        "Product removed from the storefront; historical order records were preserved.",
      product: p,
    });
  } catch (error) {
    if (error?.code === "P2025")
      return res
        .status(404)
        .json({ success: false, message: "Product not found." });
    return res
      .status(500)
      .json({ success: false, message: "Unable to remove product." });
  }
};
export const listProductReports = async (req, res) => {
  try {
    const page = Math.max(1, Number.parseInt(req.query.page, 10) || 1),
      limit = Math.min(
        100,
        Math.max(1, Number.parseInt(req.query.limit, 10) || 25),
      ),
      where = req.query.status
        ? { status: req.query.status }
        : { status: "PENDING" };
    const [reports, total] = await Promise.all([
      prisma.productReport.findMany({
        where,
        include: {
          user: { select: { id: true, name: true, email: true } },
          product: {
            select: {
              id: true,
              name: true,
              slug: true,
              status: true,
              seller: { select: { id: true, storeName: true } },
            },
          },
        },
        orderBy: { createdAt: "asc" },
        skip: (page - 1) * limit,
        take: limit,
      }),
      prisma.productReport.count({ where }),
    ]);
    return res.json({
      success: true,
      reports,
      pagination: { page, limit, total, pages: Math.ceil(total / limit) },
    });
  } catch (error) {
    console.error("Product reports failed:", error);
    return res
      .status(500)
      .json({ success: false, message: "Unable to load reports." });
  }
};
export const resolveProductReport = async (req, res) => {
  const status = req.body.status;
  if (!["RESOLVED", "DISMISSED"].includes(status))
    return res.status(400).json({
      success: false,
      message: "status must be RESOLVED or DISMISSED.",
    });
  try {
    const report = await prisma.productReport.update({
      where: { id: req.params.reportId },
      data: {
        status,
        adminNote:
          typeof req.body.note === "string"
            ? req.body.note.trim().slice(0, 1000) || null
            : null,
      },
    });
    return res.json({ success: true, report });
  } catch (error) {
    if (error?.code === "P2025")
      return res
        .status(404)
        .json({ success: false, message: "Report not found." });
    return res
      .status(500)
      .json({ success: false, message: "Unable to update report." });
  }
};
