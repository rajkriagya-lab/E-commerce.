import prisma from "../db.js";
import { createHash } from "node:crypto";
import { evaluateCoupon } from "../services/coupon.service.js";
import { calculateShippingFee } from "../services/shipping.service.js";

const orderInclude = {
  items: true,
  payment: true,
  returnRequest: true,
  sellerOrders: {
    include: {
      seller: { select: { id: true, storeName: true, storeSlug: true } },
    },
  },
};
const validStatuses = new Set([
  "CONFIRMED",
  "PROCESSING",
  "SHIPPED",
  "DELIVERED",
  "CANCELLED",
  "REFUNDED",
]);
const toCents = (value) => Math.round(Number(value) * 100);

export const createOrder = async (req, res) => {
  try {
    const addressId =
      typeof req.body.addressId === "string" ? req.body.addressId : "";
    if (!addressId)
      return res
        .status(400)
        .json({ success: false, message: "A shipping address is required." });
    const address = await prisma.address.findFirst({
      where: { id: addressId, userId: req.user.id },
    });
    if (!address)
      return res
        .status(404)
        .json({ success: false, message: "Shipping address not found." });
    const method = req.body.paymentMethod || "COD";
    if (!["COD", "ESEWA", "KHALTI"].includes(method))
      return res
        .status(400)
        .json({ success: false, message: "Select COD, ESEWA, or KHALTI." });

    const order = await prisma.$transaction(
      async (tx) => {
        const cart = await tx.cart.findUnique({
          where: { userId: req.user.id },
          include: {
            items: {
              include: {
                product: {
                  include: {
                    image: { orderBy: { position: "asc" }, take: 1 },
                    seller: { select: { status: true } },
                    category: { select: { isActive: true } },
                  },
                },
              },
            },
          },
        });
        if (!cart?.items.length)
          throw Object.assign(new Error("Your cart is empty."), {
            status: 400,
          });
        const checkoutKey = createHash("sha256")
          .update(
            `${req.user.id}:${cart.items
              .map((item) => `${item.id}:${item.productId}:${item.quantity}`)
              .sort()
              .join("|")}`,
          )
          .digest("hex");
        const prior = await tx.order.findUnique({
          where: { checkoutKey },
          include: { items: true, sellerOrders: true, payment: true },
        });
        if (prior) return prior;
        const unavailable = cart.items.find(
          ({ product }) =>
            product.status !== "APPROVED" ||
            !product.isActive ||
            product.seller.status !== "APPROVED" ||
            !product.category.isActive,
        );
        if (unavailable)
          throw Object.assign(
            new Error(`Product ${unavailable.product.name} is unavailable.`),
            { status: 409 },
          );
        const outOfStock = cart.items.find(
          ({ product, quantity }) => product.stock < quantity,
        );
        if (outOfStock)
          throw Object.assign(
            new Error(`Insufficient stock for ${outOfStock.product.name}.`),
            { status: 409 },
          );
        const subtotalCents = cart.items.reduce(
          (sum, item) => sum + toCents(item.product.price) * item.quantity,
          0,
        );
        const { coupon, discountCents } = await evaluateCoupon(
          tx,
          req.body.couponCode,
          req.user.id,
          subtotalCents,
        );
        for (const item of cart.items) {
          const changed = await tx.product.updateMany({
            where: {
              id: item.productId,
              stock: { gte: item.quantity },
              isActive: true,
              status: "APPROVED",
            },
            data: { stock: { decrement: item.quantity } },
          });
          if (changed.count !== 1)
            throw Object.assign(
              new Error(
                `Stock changed for ${item.product.name}. Please review your cart.`,
              ),
              { status: 409 },
            );
        }
        const subtotal = subtotalCents / 100;
        const discount = discountCents / 100;
        const shippingFee = calculateShippingFee(subtotal);
        const shippingFeeCents = toCents(shippingFee);
        const total = (subtotalCents - discountCents + shippingFeeCents) / 100;
        const created = await tx.order.create({
          data: {
            userId: req.user.id,
            paymentMethod: method,
            subtotal,
            discountAmount: discount,
            shippingFee,
            total,
            checkoutKey,
            shippingName: address.fullName,
            shippingPhone: address.phone,
            shippingStreet: address.street,
            shippingCity: address.city,
            shippingProvince: address.province,
            shippingDistrict: address.district,
            shippingMunicipality: address.municipality,
            shippingWardNumber: address.wardNumber,
            shippingState: address.state,
            shippingPostal: address.postalCode,
            shippingCountry: address.country,
          },
        });
        await tx.payment.create({
          data: {
            orderId: created.id,
            provider: method,
            amount: total,
            status: "PENDING",
          },
        });
        const sellerGroups = new Map();
        for (const item of cart.items) {
          if (!sellerGroups.has(item.product.sellerId))
            sellerGroups.set(item.product.sellerId, []);
          sellerGroups.get(item.product.sellerId).push(item);
        }
        for (const [sellerId, items] of sellerGroups) {
          const sellerOrder = await tx.sellerOrder.create({
            data: { orderId: created.id, sellerId },
          });
          const sellerOwner = await tx.seller.findUnique({
            where: { id: sellerId },
            select: { userId: true, status: true },
          });
          if (!sellerOwner || sellerOwner.status !== "APPROVED")
            throw Object.assign(
              new Error("A seller for this order is no longer approved."),
              { status: 409 },
            );
          await tx.notification.create({
            data: {
              userId: sellerOwner.userId,
              type: "NEW_ORDER",
              title: "New order received",
              message: "You have a new customer order to process.",
              data: { orderId: created.id, sellerOrderId: sellerOrder.id },
            },
          });
          for (const item of items) {
            await tx.orderItem.create({
              data: {
                orderId: created.id,
                sellerOrderId: sellerOrder.id,
                productId: item.product.id,
                productName: item.product.name,
                productImage: item.product.image[0]?.url ?? null,
                unitPrice: item.product.price,
                quantity: item.quantity,
                lineTotal: (toCents(item.product.price) * item.quantity) / 100,
              },
            });
            await tx.stockMovement.create({
              data: {
                productId: item.productId,
                quantity: -item.quantity,
                reason: "ORDER_PLACED",
                referenceId: created.id,
              },
            });
          }
        }
        if (coupon)
          await tx.couponRedemption.create({
            data: {
              couponId: coupon.id,
              userId: req.user.id,
              orderId: created.id,
              discount,
            },
          });
        await tx.notification.create({
          data: {
            userId: req.user.id,
            type: "ORDER_PLACED",
            title: "Order placed",
            message: `Your order ${created.id} has been placed.`,
            data: { orderId: created.id },
          },
        });
        await tx.cartItem.deleteMany({ where: { cartId: cart.id } });
        return tx.order.findUnique({
          where: { id: created.id },
          include: {
            items: true,
            sellerOrders: { include: { items: true } },
            payment: true,
            couponRedemption: {
              include: { coupon: { select: { code: true } } },
            },
          },
        });
      },
      { isolationLevel: "Serializable" },
    );
    return res
      .status(201)
      .json({ success: true, message: "Order placed.", order });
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
          message:
            "Checkout conflicted with another request. Refresh your cart and retry.",
        });
    console.error("Create order failed:", error);
    return res
      .status(500)
      .json({ success: false, message: "Unable to place your order." });
  }
};
export const getMyOrders = async (req, res) => {
  try {
    const page = Math.max(1, Number.parseInt(req.query.page, 10) || 1);
    const limit = Math.min(
      50,
      Math.max(1, Number.parseInt(req.query.limit, 10) || 10),
    );
    const [orders, total] = await Promise.all([
      prisma.order.findMany({
        where: { userId: req.user.id },
        include: orderInclude,
        orderBy: { createdAt: "desc" },
        skip: (page - 1) * limit,
        take: limit,
      }),
      prisma.order.count({ where: { userId: req.user.id } }),
    ]);
    return res.json({
      success: true,
      orders,
      pagination: { page, limit, total, pages: Math.ceil(total / limit) },
    });
  } catch (error) {
    console.error("List orders failed:", error);
    return res
      .status(500)
      .json({ success: false, message: "Unable to load your orders." });
  }
};

export const getAllOrders = async (req, res) => {
  try {
    const page = Math.max(1, Number.parseInt(req.query.page, 10) || 1);
    const limit = Math.min(
      100,
      Math.max(1, Number.parseInt(req.query.limit, 10) || 20),
    );
    const where = {};
    if (req.query.status) {
      const statuses = [
        "PENDING",
        "CONFIRMED",
        "PROCESSING",
        "SHIPPED",
        "DELIVERED",
        "CANCELLED",
        "REFUNDED",
      ];
      if (!statuses.includes(req.query.status))
        return res
          .status(400)
          .json({ success: false, message: "Invalid order status filter." });
      where.status = req.query.status;
    }
    const [orders, total] = await Promise.all([
      prisma.order.findMany({
        where,
        include: {
          ...orderInclude,
          user: { select: { id: true, name: true, email: true } },
        },
        orderBy: { createdAt: "desc" },
        skip: (page - 1) * limit,
        take: limit,
      }),
      prisma.order.count({ where }),
    ]);
    return res.json({
      success: true,
      orders,
      pagination: { page, limit, total, pages: Math.ceil(total / limit) },
    });
  } catch (error) {
    console.error("Admin list orders failed:", error);
    return res
      .status(500)
      .json({ success: false, message: "Unable to load orders." });
  }
};

export const getOrderById = async (req, res) => {
  try {
    const order = await prisma.order.findUnique({
      where: { id: req.params.id },
      include: orderInclude,
    });
    if (!order)
      return res
        .status(404)
        .json({ success: false, message: "Order not found." });
    if (req.user.role !== "ADMIN" && order.userId !== req.user.id) {
      return res
        .status(403)
        .json({ success: false, message: "You cannot view this order." });
    }
    return res.json({ success: true, order });
  } catch (error) {
    console.error("Get order failed:", error);
    return res
      .status(500)
      .json({ success: false, message: "Unable to load this order." });
  }
};

export const cancelOrder = async (req, res) => {
  try {
    const order = await prisma.order.findFirst({
      where: { id: req.params.id, userId: req.user.id },
      include: { items: true },
    });
    if (!order)
      return res
        .status(404)
        .json({ success: false, message: "Order not found." });
    if (!["PENDING", "CONFIRMED"].includes(order.status)) {
      return res.status(409).json({
        success: false,
        message: "This order can no longer be cancelled.",
      });
    }
    const updated = await prisma.$transaction(async (tx) => {
      const changed = await tx.order.updateMany({
        where: { id: order.id, status: { in: ["PENDING", "CONFIRMED"] } },
        data: { status: "CANCELLED" },
      });
      if (changed.count !== 1) {
        const error = new Error("This order can no longer be cancelled.");
        error.status = 409;
        throw error;
      }
      for (const item of order.items) {
        await tx.product.update({
          where: { id: item.productId },
          data: { stock: { increment: item.quantity } },
        });
        await tx.stockMovement.create({
          data: {
            productId: item.productId,
            quantity: item.quantity,
            reason: "ORDER_CANCELLED",
            referenceId: order.id,
          },
        });
      }
      await tx.sellerOrder.updateMany({
        where: { orderId: order.id },
        data: { status: "CANCELLED" },
      });
      await tx.couponRedemption.deleteMany({ where: { orderId: order.id } });
      if (order.paymentStatus === "PAID")
        await tx.payment.updateMany({
          where: { orderId: order.id, status: "SUCCEEDED" },
          data: {
            status: "REFUND_REQUESTED",
            refundRequestedAt: new Date(),
            refundReason:
              "Customer cancelled the order; refund review required.",
          },
        });
      return tx.order.findUnique({
        where: { id: order.id },
        include: orderInclude,
      });
    });
    return res.json({
      success: true,
      message: "Order cancelled.",
      order: updated,
    });
  } catch (error) {
    if (error.status)
      return res
        .status(error.status)
        .json({ success: false, message: error.message });
    console.error("Cancel order failed:", error);
    return res
      .status(500)
      .json({ success: false, message: "Unable to cancel this order." });
  }
};

export const updateOrderStatus = async (req, res) => {
  try {
    const { status } = req.body;
    if (!validStatuses.has(status))
      return res
        .status(400)
        .json({ success: false, message: "Invalid order status." });
    if (status === "REFUNDED")
      return res
        .status(409)
        .json({
          success: false,
          message:
            "Use the admin payment refund endpoint after the provider transfer is confirmed.",
        });
    const existing = await prisma.order.findUnique({
      where: { id: req.params.id },
      include: { items: true, sellerOrders: true, payment: true },
    });
    if (!existing)
      return res
        .status(404)
        .json({ success: false, message: "Order not found." });
    const transitions = {
      PENDING: ["CONFIRMED", "CANCELLED"],
      CONFIRMED: ["PROCESSING", "CANCELLED"],
      PROCESSING: ["SHIPPED", "CANCELLED"],
      SHIPPED: ["DELIVERED"],
      DELIVERED: [],
      CANCELLED: [],
      REFUNDED: [],
    };
    if (
      status !== existing.status &&
      !transitions[existing.status]?.includes(status)
    )
      return res
        .status(409)
        .json({
          success: false,
          message: `Order cannot move from ${existing.status} to ${status}.`,
        });
    const order = await prisma.$transaction(
      async (tx) => {
        const data = { status };
        if (status === "DELIVERED" && existing.paymentMethod === "COD")
          data.paymentStatus = "PAID";
        const changed = await tx.order.updateMany({
          where: { id: existing.id, status: existing.status },
          data,
        });
        if (changed.count !== 1)
          throw Object.assign(
            new Error("Order status changed. Reload the order and try again."),
            { status: 409 },
          );
        const childStatus = {
          CONFIRMED: "CONFIRMED",
          PROCESSING: "PROCESSING",
          SHIPPED: "SHIPPED",
          DELIVERED: "DELIVERED",
          CANCELLED: "CANCELLED",
        }[status];
        if (childStatus)
          await tx.sellerOrder.updateMany({
            where: { orderId: existing.id, status: { not: "CANCELLED" } },
            data: { status: childStatus },
          });
        if (status === "CANCELLED" && existing.status !== "CANCELLED") {
          await tx.couponRedemption.deleteMany({
            where: { orderId: existing.id },
          });
          for (const item of existing.items) {
            await tx.product.update({
              where: { id: item.productId },
              data: { stock: { increment: item.quantity } },
            });
            await tx.stockMovement.create({
              data: {
                productId: item.productId,
                quantity: item.quantity,
                reason: "ORDER_CANCELLED",
                referenceId: existing.id,
              },
            });
          }
        }
        if (status === "DELIVERED" && existing.paymentMethod === "COD")
          await tx.payment.updateMany({
            where: { orderId: existing.id, status: "PENDING" },
            data: { status: "SUCCEEDED", paidAt: new Date() },
          });
        if (status === "CANCELLED" && existing.paymentStatus === "PAID")
          await tx.payment.updateMany({
            where: { orderId: existing.id, status: "SUCCEEDED" },
            data: {
              status: "REFUND_REQUESTED",
              refundRequestedAt: new Date(),
              refundReason: "Order cancelled; refund review required.",
            },
          });
        return tx.order.findUnique({
          where: { id: existing.id },
          include: orderInclude,
        });
      },
      { isolationLevel: "Serializable" },
    );
    return res.json({ success: true, message: "Order status updated.", order });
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
          message: "Order changed concurrently. Reload and retry.",
        });
    console.error("Update order status failed:", error);
    return res
      .status(500)
      .json({ success: false, message: "Unable to update order status." });
  }
};
export const requestReturn = async (req, res) => {
  try {
    const order = await prisma.order.findFirst({
      where: { id: req.params.id, userId: req.user.id },
      include: { returnRequest: true },
    });
    if (!order)
      return res
        .status(404)
        .json({ success: false, message: "Order not found." });
    if (order.status !== "DELIVERED")
      return res
        .status(409)
        .json({
          success: false,
          message: "Only delivered orders can be returned.",
        });
    if (Date.now() - order.updatedAt.getTime() > 7 * 86400000)
      return res
        .status(409)
        .json({
          success: false,
          message:
            "Return requests must be submitted within 7 days of delivery.",
        });
    if (order.returnRequest)
      return res
        .status(409)
        .json({
          success: false,
          message: "A return request already exists for this order.",
        });
    const reason =
      typeof req.body.reason === "string"
        ? req.body.reason.trim().slice(0, 200)
        : "";
    if (reason.length < 3)
      return res
        .status(400)
        .json({ success: false, message: "A return reason is required." });
    const request = await prisma.orderReturnRequest.create({
      data: {
        orderId: order.id,
        userId: req.user.id,
        reason,
        details:
          typeof req.body.details === "string"
            ? req.body.details.trim().slice(0, 2000) || null
            : null,
      },
    });
    return res
      .status(201)
      .json({
        success: true,
        message: "Return request submitted for admin review.",
        request,
      });
  } catch (error) {
    if (error?.code === "P2002")
      return res
        .status(409)
        .json({ success: false, message: "A return request already exists." });
    console.error("Request return failed:", error);
    return res
      .status(500)
      .json({ success: false, message: "Unable to submit return request." });
  }
};
