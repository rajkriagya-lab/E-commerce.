import prisma from "../db.js";
import {
  initiateProviderPayment,
  verifyProviderPayment,
} from "../services/payment.service.js";

const getOwnedOrder = (orderId, userId, role) =>
  prisma.order.findFirst({
    where: { id: orderId, ...(role === "ADMIN" ? {} : { userId }) },
    include: { payment: true },
  });

export const initiatePayment = async (req, res) => {
  try {
    const order = await getOwnedOrder(
      req.params.orderId,
      req.user.id,
      req.user.role,
    );
    if (!order)
      return res
        .status(404)
        .json({ success: false, message: "Order not found." });
    if (!order.payment)
      return res
        .status(409)
        .json({ success: false, message: "Payment record not found." });
    if (order.payment.status === "SUCCEEDED")
      return res
        .status(409)
        .json({ success: false, message: "This order is already paid." });
    const result = await initiateProviderPayment(order.payment, order);
    return res.json({
      success: true,
      message: "Payment initiated.",
      payment: {
        id: order.payment.id,
        status: order.payment.status,
        amount: order.payment.amount,
        ...result,
      },
    });
  } catch (error) {
    console.error("Initiate payment failed:", error);
    return res
      .status(error.status || 502)
      .json({
        success: false,
        message: error.message || "Unable to initiate payment.",
      });
  }
};

const verifyOrderPayment = async (orderId, suppliedReference) => {
  const order = await prisma.order.findUnique({
    where: { id: orderId },
    include: { payment: true },
  });
  if (!order?.payment)
    return { error: "Order or payment not found.", status: 404 };
  if (order.payment.status === "SUCCEEDED")
    return { order, payment: order.payment };
  const check = await verifyProviderPayment(
    order.payment,
    order,
    suppliedReference,
  );
  if (!check.confirmed)
    return {
      error: "Payment provider has not confirmed this transaction.",
      status: 409,
    };
  const result = await prisma.$transaction(async (tx) => {
    const updated = await tx.payment.updateMany({
      where: { id: order.payment.id, status: "PENDING" },
      data: {
        status: "SUCCEEDED",
        providerReference: check.reference,
        verificationData: check.data,
        paidAt: new Date(),
      },
    });
    if (updated.count !== 1) {
      const fresh = await tx.payment.findUnique({
        where: { id: order.payment.id },
      });
      if (fresh?.status !== "SUCCEEDED")
        throw Object.assign(
          new Error("Payment status changed during verification."),
          { status: 409 },
        );
    }
    await tx.order.updateMany({
      where: { id: order.id, paymentStatus: "PENDING" },
      data: { paymentStatus: "PAID" },
    });
    return tx.order.findUnique({
      where: { id: order.id },
      include: { payment: true },
    });
  });
  return { order: result, payment: result.payment };
};

export const verifyPayment = async (req, res) => {
  try {
    const order = await getOwnedOrder(
      req.params.orderId,
      req.user.id,
      req.user.role,
    );
    if (!order)
      return res
        .status(404)
        .json({ success: false, message: "Order not found." });
    const result = await verifyOrderPayment(order.id, req.body.reference);
    if (result.error)
      return res
        .status(result.status)
        .json({ success: false, message: result.error });
    return res.json({
      success: true,
      message: "Payment status verified with the provider.",
      payment: result.payment,
      order: result.order,
    });
  } catch (error) {
    console.error("Verify payment failed:", error);
    return res
      .status(error.status || 502)
      .json({
        success: false,
        message: error.message || "Unable to verify payment.",
      });
  }
};

export const paymentProviderCallback = async (req, res) => {
  try {
    let callbackData = { ...req.query, ...req.body };
    if (typeof callbackData.data === "string") {
      try {
        callbackData = {
          ...callbackData,
          ...JSON.parse(
            Buffer.from(callbackData.data, "base64").toString("utf8"),
          ),
        };
      } catch {
        return res
          .status(400)
          .json({ success: false, message: "Invalid eSewa callback payload." });
      }
    }
    const orderId =
      callbackData.orderId ||
      callbackData.purchase_order_id ||
      callbackData.transaction_uuid;
    const pidx = callbackData.pidx;
    const transaction_uuid = callbackData.transaction_uuid;
    if (typeof orderId !== "string" || !orderId)
      return res
        .status(400)
        .json({ success: false, message: "Order ID is required." });
    const result = await verifyOrderPayment(orderId, pidx || transaction_uuid);
    if (result.error)
      return res.redirect(303, `${(process.env.FRONTEND_URL || "http://localhost:5173").replace(/\/$/, "")}/orders/success?orderId=${encodeURIComponent(orderId)}&payment=pending`);
    return res.redirect(303, `${(process.env.FRONTEND_URL || "http://localhost:5173").replace(/\/$/, "")}/orders/success?orderId=${encodeURIComponent(orderId)}&payment=verified`);
  } catch (error) {
    console.error("Payment provider callback failed:", error);
    return res
      .status(error.status || 502)
      .json({
        success: false,
        message: error.message || "Payment callback verification failed.",
      });
  }
};

export const getPaymentStatus = async (req, res) => {
  try {
    const order = await getOwnedOrder(
      req.params.orderId,
      req.user.id,
      req.user.role,
    );
    if (!order)
      return res
        .status(404)
        .json({ success: false, message: "Order not found." });
    return res.json({
      success: true,
      payment: order.payment,
      orderStatus: order.paymentStatus,
    });
  } catch (error) {
    console.error("Get payment status failed:", error);
    return res
      .status(500)
      .json({ success: false, message: "Unable to load payment status." });
  }
};

export const getPaymentHistory = async (req, res) => {
  try {
    const page = Math.max(1, Number.parseInt(req.query.page, 10) || 1);
    const limit = Math.min(
      100,
      Math.max(1, Number.parseInt(req.query.limit, 10) || 20),
    );
    const where =
      req.user.role === "ADMIN" ? {} : { order: { userId: req.user.id } };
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
              createdAt: true,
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
    console.error("Payment history failed:", error);
    return res
      .status(500)
      .json({ success: false, message: "Unable to load payment history." });
  }
};

export const requestRefund = async (req, res) => {
  try {
    const order = await prisma.order.findFirst({
      where: { id: req.params.orderId, userId: req.user.id },
      include: { payment: true },
    });
    if (!order)
      return res
        .status(404)
        .json({ success: false, message: "Order not found." });
    if (
      order.status !== "DELIVERED" ||
      order.paymentStatus !== "PAID" ||
      !order.payment
    )
      return res
        .status(409)
        .json({
          success: false,
          message:
            "Only paid, delivered orders can be submitted for refund review.",
        });
    const payment = await prisma.payment.update({
      where: { id: order.payment.id },
      data: {
        status: "REFUND_REQUESTED",
        refundRequestedAt: new Date(),
        refundReason:
          typeof req.body.reason === "string"
            ? req.body.reason.trim().slice(0, 1000)
            : null,
      },
    });
    return res
      .status(202)
      .json({
        success: true,
        message: "Refund request submitted for review.",
        payment,
      });
  } catch (error) {
    console.error("Request refund failed:", error);
    return res
      .status(500)
      .json({ success: false, message: "Unable to request a refund." });
  }
};

export { verifyOrderPayment };
