import prisma from "../../db.js";
import { createNotification } from "../../services/notification.service.js";
import {
  decryptBankAccount,
  maskBankAccount,
} from "../../services/secureFields.service.js";
export const listPayoutRequests = async (req, res) => {
  try {
    const page = Math.max(1, Number.parseInt(req.query.page, 10) || 1),
      limit = Math.min(
        100,
        Math.max(1, Number.parseInt(req.query.limit, 10) || 25),
      ),
      where = req.query.status ? { status: req.query.status } : {};
    const [payouts, total] = await Promise.all([
      prisma.sellerPayout.findMany({
        where,
        include: {
          seller: {
            select: {
              id: true,
              storeName: true,
              storeSlug: true,
              user: { select: { id: true, email: true, name: true } },
            },
          },
        },
        orderBy: { requestedAt: "asc" },
        skip: (page - 1) * limit,
        take: limit,
      }),
      prisma.sellerPayout.count({ where }),
    ]);
    const safe = payouts.map((p) => ({
      ...p,
      accountNumber: maskBankAccount(p.accountNumber),
    }));
    return res.json({
      success: true,
      payouts: safe,
      pagination: { page, limit, total, pages: Math.ceil(total / limit) },
    });
  } catch (error) {
    console.error("Admin payout list failed:", error);
    return res
      .status(500)
      .json({ success: false, message: "Unable to load payouts." });
  }
};
export const getAdminPayout = async (req, res) => {
  try {
    const payout = await prisma.sellerPayout.findUnique({
      where: { id: req.params.id },
      include: {
        seller: {
          select: {
            id: true,
            storeName: true,
            user: { select: { name: true, email: true } },
          },
        },
      },
    });
    if (!payout)
      return res
        .status(404)
        .json({ success: false, message: "Payout not found." });
    return res.json({
      success: true,
      payout: {
        ...payout,
        accountNumber: decryptBankAccount(payout.accountNumber),
      },
    });
  } catch (error) {
    console.error("Admin payout detail failed:", error);
    return res
      .status(500)
      .json({ success: false, message: "Unable to load payout." });
  }
};
export const updatePayoutStatus = async (req, res) => {
  const { status } = req.body;
  if (!["APPROVED", "REJECTED", "PROCESSING", "COMPLETED"].includes(status))
    return res
      .status(400)
      .json({ success: false, message: "Invalid payout status." });
  try {
    const current = await prisma.sellerPayout.findUnique({
      where: { id: req.params.id },
      include: { seller: { select: { userId: true } } },
    });
    if (!current)
      return res
        .status(404)
        .json({ success: false, message: "Payout not found." });
    const next = {
      PENDING: ["APPROVED", "REJECTED"],
      APPROVED: ["PROCESSING", "REJECTED"],
      PROCESSING: ["COMPLETED", "REJECTED"],
      REJECTED: [],
      COMPLETED: [],
    };
    if (!next[current.status]?.includes(status))
      return res.status(409).json({
        success: false,
        message: `Payout cannot move from ${current.status} to ${status}.`,
      });
    const data = { status };
    if (status === "REJECTED") {
      const reason =
        typeof req.body.reason === "string"
          ? req.body.reason.trim().slice(0, 1000)
          : "";
      if (!reason)
        return res
          .status(400)
          .json({ success: false, message: "A rejection reason is required." });
      data.rejectionReason = reason;
    }
    if (status === "COMPLETED") {
      const ref =
        typeof req.body.transferReference === "string"
          ? req.body.transferReference.trim()
          : "";
      if (req.body.transferConfirmed !== true || ref.length < 4)
        return res.status(400).json({
          success: false,
          message:
            "Confirm the actual bank transfer and provide its reference before completing payout.",
        });
      data.reference = ref;
      data.processedAt = new Date();
      data.processedById = req.user.id;
    }
    const changed = await prisma.sellerPayout.updateMany({
      where: { id: current.id, status: current.status },
      data,
    });
    if (!changed.count)
      return res.status(409).json({
        success: false,
        message: "Payout status changed. Reload and retry.",
      });
    const payout = await prisma.sellerPayout.findUnique({
      where: { id: current.id },
    });
    await createNotification({
      userId: current.seller.userId,
      type: "PAYOUT_STATUS",
      title: `Payout ${status.toLowerCase()}`,
      message:
        status === "REJECTED"
          ? data.rejectionReason
          : `Your payout request is ${status.toLowerCase()}.`,
      data: { payoutId: current.id, status },
    }).catch((error) => console.error("Payout notification failed:", error));
    return res.json({
      success: true,
      message: "Payout status updated.",
      payout: {
        ...payout,
        accountNumber: decryptBankAccount(payout.accountNumber),
      },
    });
  } catch (error) {
    if (error?.code === "P2002")
      return res.status(409).json({
        success: false,
        message: "Transfer reference is already recorded.",
      });
    console.error("Update payout failed:", error);
    return res
      .status(500)
      .json({ success: false, message: "Unable to update payout." });
  }
};
