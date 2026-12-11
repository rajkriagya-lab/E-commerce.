import prisma from "../../db.js";
import { verifyOrderPayment } from "../payment.controller.js";
export const listAdminPayments = async (req, res) => {
  try {
    const page = Math.max(1, Number.parseInt(req.query.page, 10) || 1),
      limit = Math.min(
        100,
        Math.max(1, Number.parseInt(req.query.limit, 10) || 25),
      );
    const where = {
      ...(req.query.status ? { status: req.query.status } : {}),
      ...(req.query.failed === "true" ? { status: "FAILED" } : {}),
    };
    const [payments, total] = await Promise.all([
      prisma.payment.findMany({
        where,
        include: {
          order: {
            select: {
              id: true,
              userId: true,
              total: true,
              status: true,
              paymentStatus: true,
              createdAt: true,
              user: { select: { name: true, email: true } },
            },
          },
        },
        orderBy: { createdAt: "desc" },
        skip: (page - 1) * limit,
        take: limit,
      }),
      prisma.payment.count({ where }),
    ]);
    return res.json({
      success: true,
      payments,
      pagination: { page, limit, total, pages: Math.ceil(total / limit) },
    });
  } catch (error) {
    console.error("Admin payments failed:", error);
    return res
      .status(500)
      .json({ success: false, message: "Unable to load payments." });
  }
};
export const getAdminPayment = async (req, res) => {
  try {
    const payment = await prisma.payment.findUnique({
      where: { id: req.params.id },
      include: {
        order: {
          include: {
            items: true,
            user: { select: { id: true, name: true, email: true } },
          },
        },
      },
    });
    if (!payment)
      return res
        .status(404)
        .json({ success: false, message: "Payment not found." });
    return res.json({ success: true, payment });
  } catch (error) {
    console.error("Admin payment detail failed:", error);
    return res
      .status(500)
      .json({ success: false, message: "Unable to load payment." });
  }
};
export const verifyAdminPayment = async (req, res) => {
  try {
    const payment = await prisma.payment.findUnique({
      where: { id: req.params.id },
      select: { orderId: true, provider: true },
    });
    if (!payment)
      return res
        .status(404)
        .json({ success: false, message: "Payment not found." });
    if (payment.provider === "COD")
      return res.status(409).json({
        success: false,
        message: "COD is marked paid when delivery is confirmed.",
      });
    const result = await verifyOrderPayment(
      payment.orderId,
      req.body.reference,
    );
    if (result.error)
      return res
        .status(result.status)
        .json({ success: false, message: result.error });
    return res.json({ success: true, payment: result.payment });
  } catch (error) {
    console.error("Admin payment verify failed:", error);
    return res.status(error.status || 502).json({
      success: false,
      message: error.message || "Unable to verify payment.",
    });
  }
};
export const getPaymentStatistics = async (_req, res) => {
  try {
    const [byStatus, totals] = await Promise.all([
      prisma.payment.groupBy({
        by: ["status", "provider"],
        _count: { _all: true },
        _sum: { amount: true },
      }),
      prisma.payment.aggregate({
        _count: { _all: true },
        _sum: { amount: true },
      }),
    ]);
    return res.json({
      success: true,
      statistics: {
        total: totals._count._all,
        totalAmount: Number(totals._sum.amount || 0),
        byStatusAndProvider: byStatus,
      },
    });
  } catch (error) {
    console.error("Payment stats failed:", error);
    return res
      .status(500)
      .json({ success: false, message: "Unable to load payment statistics." });
  }
};
export const processRefund = async (req, res) => {
  try {
    const payment = await prisma.payment.findUnique({
      where: { id: req.params.id },
      include: { order: true },
    });
    if (!payment)
      return res
        .status(404)
        .json({ success: false, message: "Payment not found." });
    if (payment.status !== "REFUND_REQUESTED")
      return res.status(409).json({
        success: false,
        message: "Payment has no pending refund request.",
      });
    if (req.body.approve === false) {
      const updated = await prisma.payment.update({
        where: { id: payment.id },
        data: {
          status: "REFUND_REJECTED",
          refundReason:
            typeof req.body.reason === "string"
              ? req.body.reason.trim().slice(0, 1000)
              : payment.refundReason,
        },
      });
      return res.json({
        success: true,
        message: "Refund request rejected.",
        payment: updated,
      });
    }
    const reference =
      typeof req.body.refundReference === "string"
        ? req.body.refundReference.trim()
        : "";
    if (req.body.transferConfirmed !== true || reference.length < 4)
      return res.status(400).json({
        success: false,
        message:
          "Confirm the actual provider refund and supply its transaction reference before completing the refund.",
      });
    const updated = await prisma.$transaction(async (tx) => {
      const p = await tx.payment.update({
        where: { id: payment.id },
        data: {
          status: "REFUNDED",
          providerRefundReference: reference,
          refundedAt: new Date(),
        },
      });
      await tx.order.update({
        where: { id: payment.orderId },
        data: { paymentStatus: "REFUNDED", status: "REFUNDED" },
      });
      return p;
    });
    return res.json({
      success: true,
      message: "Refund recorded after transfer confirmation.",
      payment: updated,
    });
  } catch (error) {
    if (error?.code === "P2002")
      return res.status(409).json({
        success: false,
        message: "Refund reference has already been used.",
      });
    console.error("Process refund failed:", error);
    return res
      .status(500)
      .json({ success: false, message: "Unable to process refund." });
  }
};
