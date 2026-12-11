import prisma from "../../db.js";
import { createNotification } from "../../services/notification.service.js";
const include = {
  user: {
    select: {
      id: true,
      name: true,
      email: true,
      phone: true,
      emailVerified: true,
      createdAt: true,
    },
  },
  _count: { select: { products: true, sellerOrders: true, payouts: true } },
};
export const listSellers = async (req, res) => {
  try {
    const page = Math.max(1, Number.parseInt(req.query.page, 10) || 1),
      limit = Math.min(
        100,
        Math.max(1, Number.parseInt(req.query.limit, 10) || 25),
      ),
      where = req.query.status ? { status: req.query.status } : {};
    const [sellers, total] = await Promise.all([
      prisma.seller.findMany({
        where,
        include,
        orderBy: { createdAt: "desc" },
        skip: (page - 1) * limit,
        take: limit,
      }),
      prisma.seller.count({ where }),
    ]);
    return res.json({
      success: true,
      sellers,
      pagination: { page, limit, total, pages: Math.ceil(total / limit) },
    });
  } catch (error) {
    console.error("Admin list sellers failed:", error);
    return res
      .status(500)
      .json({ success: false, message: "Unable to list sellers." });
  }
};
export const listPendingSellers = async (req, res) => {
  try {
    const page = Math.max(1, Number.parseInt(req.query.page, 10) || 1),
      limit = Math.min(
        100,
        Math.max(1, Number.parseInt(req.query.limit, 10) || 25),
      ),
      where = { status: "PENDING" };
    const [sellers, total] = await Promise.all([
      prisma.seller.findMany({
        where,
        include,
        orderBy: { createdAt: "asc" },
        skip: (page - 1) * limit,
        take: limit,
      }),
      prisma.seller.count({ where }),
    ]);
    return res.json({
      success: true,
      sellers,
      pagination: { page, limit, total, pages: Math.ceil(total / limit) },
    });
  } catch (error) {
    console.error("Pending sellers failed:", error);
    return res
      .status(500)
      .json({ success: false, message: "Unable to load pending sellers." });
  }
};
export const getSellerDetails = async (req, res) => {
  try {
    const seller = await prisma.seller.findUnique({
      where: { id: req.params.id },
      include: {
        ...include,
        products: {
          select: {
            id: true,
            name: true,
            status: true,
            price: true,
            stock: true,
            createdAt: true,
          },
          orderBy: { createdAt: "desc" },
          take: 20,
        },
        sellerOrders: {
          select: { id: true, status: true, createdAt: true },
          orderBy: { createdAt: "desc" },
          take: 20,
        },
      },
    });
    if (!seller)
      return res
        .status(404)
        .json({ success: false, message: "Seller not found." });
    return res.json({ success: true, seller });
  } catch (error) {
    console.error("Admin seller detail failed:", error);
    return res
      .status(500)
      .json({ success: false, message: "Unable to load seller." });
  }
};
const change = async (req, res, status) => {
  try {
    const current = await prisma.seller.findUnique({
      where: { id: req.params.id },
    });
    if (!current)
      return res
        .status(404)
        .json({ success: false, message: "Seller not found." });
    if (
      status === "APPROVED" &&
      !(
        await prisma.user.findUnique({
          where: { id: current.userId },
          select: { emailVerified: true },
        })
      )?.emailVerified
    )
      return res.status(409).json({
        success: false,
        message: "Verify the seller email before approval.",
      });
    if (status === "APPROVED" && current.status === "REJECTED")
      return res.status(409).json({
        success: false,
        message: "Rejected applications must be resubmitted for review.",
      });
    const reason =
      status === "REJECTED"
        ? typeof req.body.reason === "string"
          ? req.body.reason.trim().slice(0, 1000)
          : "Application rejected by admin."
        : null;
    const seller = await prisma.seller.update({
      where: { id: current.id },
      data: {
        status,
        rejectionReason: reason,
        approvedAt: status === "APPROVED" ? new Date() : null,
      },
      include,
    });
    await createNotification({
      userId: current.userId,
      type: "SELLER_STATUS",
      title: `Seller application ${status.toLowerCase()}`,
      message:
        status === "APPROVED"
          ? "Your seller account is approved."
          : status === "REJECTED"
            ? reason
            : `Your seller account is now ${status.toLowerCase()}.`,
      data: { sellerId: current.id, status },
    }).catch((error) =>
      console.error("Seller status notification failed:", error),
    );
    return res.json({
      success: true,
      message: `Seller status updated to ${status}.`,
      seller,
    });
  } catch (error) {
    console.error("Seller status update failed:", error);
    return res
      .status(500)
      .json({ success: false, message: "Unable to update seller status." });
  }
};
export const approveSeller = (req, res) => change(req, res, "APPROVED");
export const rejectSeller = (req, res) => change(req, res, "REJECTED");
export const suspendSeller = (req, res) => change(req, res, "SUSPENDED");
export const activateSeller = (req, res) => change(req, res, "APPROVED");
export const verifySellerDocuments = async (req, res) => {
  try {
    const seller = await prisma.seller.findUnique({
      where: { id: req.params.id },
    });
    if (!seller)
      return res
        .status(404)
        .json({ success: false, message: "Seller not found." });
    if (!seller.panNumber)
      return res.status(409).json({
        success: false,
        message: "No PAN number is stored for this seller.",
      });
    const updated = await prisma.seller.update({
      where: { id: seller.id },
      data: {
        documentsVerifiedAt: new Date(),
        documentsVerifiedById: req.user.id,
      },
    });
    return res.json({
      success: true,
      message:
        "Stored PAN information marked reviewed. Uploaded document verification is not available in this schema.",
      seller: updated,
    });
  } catch (error) {
    console.error("Verify seller info failed:", error);
    return res.status(500).json({
      success: false,
      message: "Unable to verify seller information.",
    });
  }
};
