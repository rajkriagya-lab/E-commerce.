import prisma from "../db.js";

const orderInclude = { items: true };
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
    if (method !== "COD")
      return res
        .status(400)
        .json({
          success: false,
          message: "Only cash on delivery is currently available.",
        });

    const order = await prisma.$transaction(async (tx) => {
      const cart = await tx.cart.findUnique({
        where: { userId: req.user.id },
        include: {
          items: {
            include: {
              product: {
                include: { image: { orderBy: { position: "asc" }, take: 1 } },
              },
            },
          },
        },
      });
      if (!cart?.items.length) {
        const error = new Error("Your cart is empty.");
        error.status = 400;
        throw error;
      }
      const unavailable = cart.items.find(
        ({ product }) => product.status !== "APPROVED" || !product.isActive,
      );
      if (unavailable) {
        const error = new Error(
          `Product ${unavailable.product.name} is unavailable.`,
        );
        error.status = 409;
        throw error;
      }
      const outOfStock = cart.items.find(
        ({ product, quantity }) => product.stock < quantity,
      );
      if (outOfStock) {
        const error = new Error(
          `Insufficient stock for ${outOfStock.product.name}.`,
        );
        error.status = 409;
        throw error;
      }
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
        if (changed.count !== 1) {
          const error = new Error(
            `Stock changed for ${item.product.name}. Please review your cart.`,
          );
          error.status = 409;
          throw error;
        }
      }
      const subtotalCents = cart.items.reduce(
        (sum, item) => sum + toCents(item.product.price) * item.quantity,
        0,
      );
      const subtotal = subtotalCents / 100;
      return tx.order
        .create({
          data: {
            userId: req.user.id,
            paymentMethod: "COD",
            subtotal,
            shippingFee: 0,
            total: subtotal,
            shippingName: address.fullName,
            shippingPhone: address.phone,
            shippingStreet: address.street,
            shippingCity: address.city,
            shippingState: address.state,
            shippingPostal: address.postalCode,
            shippingCountry: address.country,
            items: {
              create: cart.items.map(({ product, quantity }) => ({
                productId: product.id,
                productName: product.name,
                productImage: product.image[0]?.url ?? null,
                unitPrice: product.price,
                quantity,
                lineTotal: (toCents(product.price) * quantity) / 100,
              })),
            },
          },
          include: orderInclude,
        })
        .then(async (created) => {
          await tx.cartItem.deleteMany({ where: { cartId: cart.id } });
          return created;
        });
    });
    return res
      .status(201)
      .json({ success: true, message: "Order placed.", order });
  } catch (error) {
    if (error.status)
      return res
        .status(error.status)
        .json({ success: false, message: error.message });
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
      return res
        .status(409)
        .json({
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
      }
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
    const existing = await prisma.order.findUnique({
      where: { id: req.params.id },
      include: { items: true },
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
      DELIVERED: ["REFUNDED"],
      CANCELLED: [],
      REFUNDED: [],
    };
    if (
      status !== existing.status &&
      !transitions[existing.status]?.includes(status)
    ) {
      return res
        .status(409)
        .json({
          success: false,
          message: `Order cannot move from ${existing.status} to ${status}.`,
        });
    }
    const order = await prisma.$transaction(async (tx) => {
      const data = { status };
      if (status === "DELIVERED" && existing.paymentMethod === "COD")
        data.paymentStatus = "PAID";
      if (status === "REFUNDED") data.paymentStatus = "REFUNDED";
      const changed = await tx.order.updateMany({
        where: { id: existing.id, status: existing.status },
        data,
      });
      if (changed.count !== 1) {
        const error = new Error(
          "Order status changed. Reload the order and try again.",
        );
        error.status = 409;
        throw error;
      }
      if (status === "CANCELLED" && existing.status !== "CANCELLED") {
        for (const item of existing.items) {
          await tx.product.update({
            where: { id: item.productId },
            data: { stock: { increment: item.quantity } },
          });
        }
      }
      return tx.order.findUnique({
        where: { id: existing.id },
        include: orderInclude,
      });
    });
    return res.json({ success: true, message: "Order status updated.", order });
  } catch (error) {
    if (error.status)
      return res
        .status(error.status)
        .json({ success: false, message: error.message });
    console.error("Update order status failed:", error);
    return res
      .status(500)
      .json({ success: false, message: "Unable to update order status." });
  }
};
