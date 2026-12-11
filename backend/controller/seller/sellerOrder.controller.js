import prisma from "../../db.js";
import { createNotification } from "../../services/notification.service.js";

const validNext = {
  PENDING: ["CONFIRMED", "CANCELLED"],
  CONFIRMED: ["PROCESSING", "CANCELLED"],
  PROCESSING: ["SHIPPED", "CANCELLED"],
  SHIPPED: ["DELIVERED"],
  DELIVERED: [],
  CANCELLED: [],
};
export const getSellerOrders = async (req, res) => {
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
    const [orders, total] = await Promise.all([
      prisma.sellerOrder.findMany({
        where,
        include: {
          order: {
            select: {
              id: true,
              status: true,
              paymentStatus: true,
              paymentMethod: true,
              shippingName: true,
              shippingPhone: true,
              shippingStreet: true,
              shippingCity: true,
              shippingState: true,
              shippingPostal: true,
              shippingCountry: true,
              createdAt: true,
              user: { select: { id: true, name: true } },
            },
          },
          items: {
            include: {
              product: {
                select: {
                  id: true,
                  sku: true,
                  image: { orderBy: { position: "asc" }, take: 1 },
                },
              },
            },
          },
        },
        orderBy: { createdAt: "desc" },
        skip: (page - 1) * limit,
        take: limit,
      }),
      prisma.sellerOrder.count({ where }),
    ]);
    return res.json({
      success: true,
      orders,
      pagination: { page, limit, total, pages: Math.ceil(total / limit) },
    });
  } catch (error) {
    console.error("List seller orders failed:", error);
    return res
      .status(500)
      .json({ success: false, message: "Unable to load seller orders." });
  }
};

export const getSellerOrder = async (req, res) => {
  try {
    const order = await prisma.sellerOrder.findFirst({
      where: { id: req.params.id, sellerId: req.seller.id },
      include: {
        order: {
          select: {
            id: true,
            status: true,
            paymentStatus: true,
            paymentMethod: true,
            shippingName: true,
            shippingPhone: true,
            shippingStreet: true,
            shippingCity: true,
            shippingState: true,
            shippingPostal: true,
            shippingCountry: true,
            createdAt: true,
            user: { select: { id: true, name: true } },
            payment: { select: { status: true, provider: true, paidAt: true } },
          },
        },
        items: {
          include: {
            product: {
              select: {
                id: true,
                name: true,
                sku: true,
                image: { orderBy: { position: "asc" }, take: 1 },
              },
            },
          },
        },
      },
    });
    if (!order)
      return res
        .status(404)
        .json({ success: false, message: "Seller order not found." });
    return res.json({ success: true, order });
  } catch (error) {
    console.error("Get seller order failed:", error);
    return res
      .status(500)
      .json({ success: false, message: "Unable to load seller order." });
  }
};

export const updateSellerOrderStatus = async (req, res) => {
  try {
    const { status } = req.body;
    const order = await prisma.sellerOrder.findFirst({
      where: { id: req.params.id, sellerId: req.seller.id },
      include: {
        items: true,
        order: {
          select: {
            id: true,
            userId: true,
            status: true,
            paymentStatus: true,
            paymentMethod: true,
            subtotal: true,
            discountAmount: true,
            couponRedemption: true,
          },
        },
      },
    });
    if (!order)
      return res
        .status(404)
        .json({ success: false, message: "Seller order not found." });
    if (!validNext[order.status]?.includes(status))
      return res
        .status(409)
        .json({
          success: false,
          message: `Seller order cannot move from ${order.status} to ${status}.`,
        });
    if (status === "CANCELLED" && order.order.paymentStatus === "PAID")
      return res
        .status(409)
        .json({
          success: false,
          message:
            "Paid seller orders require admin refund review before cancellation.",
        });
    const updated = await prisma.$transaction(
      async (tx) => {
        const data = { status };
        if (status === "SHIPPED") {
          data.shippingCarrier =
            typeof req.body.shippingCarrier === "string"
              ? req.body.shippingCarrier.trim().slice(0, 80) || null
              : null;
          data.trackingNumber =
            typeof req.body.trackingNumber === "string"
              ? req.body.trackingNumber.trim().slice(0, 120) || null
              : null;
        }
        const changed = await tx.sellerOrder.updateMany({
          where: {
            id: order.id,
            sellerId: req.seller.id,
            status: order.status,
          },
          data,
        });
        if (changed.count !== 1)
          throw Object.assign(
            new Error("Seller order changed. Reload and retry."),
            { status: 409 },
          );
        if (status === "CANCELLED")
          for (const item of order.items) {
            await tx.product.update({
              where: { id: item.productId },
              data: { stock: { increment: item.quantity } },
            });
            await tx.stockMovement.create({
              data: {
                productId: item.productId,
                quantity: item.quantity,
                reason: "SELLER_ORDER_CANCELLED",
                referenceId: order.id,
              },
            });
          }
        const siblings = await tx.sellerOrder.findMany({
          where: { orderId: order.orderId },
          select: { status: true },
        });
        const allCancelled =
          siblings.length > 0 &&
          siblings.every((row) => row.status === "CANCELLED");
        const allResolved =
          siblings.length > 0 &&
          siblings.every((row) =>
            ["DELIVERED", "CANCELLED"].includes(row.status),
          );
        if (status === "CANCELLED") {
          const sums = await tx.orderItem.aggregate({
            where: {
              orderId: order.orderId,
              sellerOrder: { is: { status: { not: "CANCELLED" } } },
            },
            _sum: { lineTotal: true },
          });
          const subtotalCents = Math.round(
            Number(sums._sum.lineTotal || 0) * 100,
          );
          const discountCents = Math.min(
            subtotalCents,
            Math.round(Number(order.order.discountAmount) * 100),
          );
          const subtotal = subtotalCents / 100;
          const discountAmount = discountCents / 100;
          const shippingFee =
            subtotal > 0 ? Number(order.order.shippingFee) : 0;
          const total = (subtotalCents - discountCents) / 100 + shippingFee;
          await tx.order.update({
            where: { id: order.orderId },
            data: {
              subtotal,
              discountAmount,
              shippingFee,
              total,
              status: allCancelled ? "CANCELLED" : order.order.status,
            },
          });
          if (allCancelled)
            await tx.couponRedemption.deleteMany({
              where: { orderId: order.orderId },
            });
          else if (order.order.couponRedemption)
            await tx.couponRedemption.update({
              where: { id: order.order.couponRedemption.id },
              data: { discount: discountAmount },
            });
          await tx.payment.updateMany({
            where: { orderId: order.orderId, status: "PENDING" },
            data: { amount: total },
          });
        } else if (allResolved) {
          const parentStatus = allCancelled ? "CANCELLED" : "DELIVERED";
          await tx.order.updateMany({
            where: {
              id: order.orderId,
              status: { notIn: ["CANCELLED", "REFUNDED"] },
            },
            data: {
              status: parentStatus,
              ...(parentStatus === "DELIVERED" &&
              order.order.paymentMethod === "COD"
                ? { paymentStatus: "PAID" }
                : {}),
            },
          });
          if (
            parentStatus === "DELIVERED" &&
            order.order.paymentMethod === "COD"
          )
            await tx.payment.updateMany({
              where: { orderId: order.orderId, status: "PENDING" },
              data: { status: "SUCCEEDED", paidAt: new Date() },
            });
        }
        return tx.sellerOrder.findUnique({
          where: { id: order.id },
          include: {
            items: true,
            order: { select: { id: true, status: true, paymentStatus: true } },
          },
        });
      },
      { isolationLevel: "Serializable" },
    );
    await createNotification({
      userId: order.order.userId,
      type: "ORDER_UPDATE",
      title: "Order status updated",
      message: `A seller updated your order to ${status.toLowerCase()}.`,
      data: { orderId: order.order.id, sellerOrderId: order.id },
    }).catch((error) => console.error("Order notification failed:", error));
    return res.json({
      success: true,
      message: "Seller order updated.",
      order: updated,
    });
  } catch (error) {
    if (error.status)
      return res
        .status(error.status)
        .json({ success: false, message: error.message });
    if (error?.code === "P2034")
      return res
        .status(409)
        .json({
          success: false,
          message: "Seller order changed concurrently. Reload and retry.",
        });
    console.error("Update seller order failed:", error);
    return res
      .status(500)
      .json({ success: false, message: "Unable to update seller order." });
  }
};
