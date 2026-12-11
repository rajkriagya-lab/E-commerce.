import prisma from "../db.js";
import { calculateShippingFee } from "../services/shipping.service.js";

const cartInclude = {
  items: {
    include: {
      product: {
        include: {
          image: { orderBy: { position: "asc" }, take: 1 },
          seller: { select: { id: true, storeName: true, storeSlug: true } },
        },
      },
    },
    orderBy: { createdAt: "asc" },
  },
};

const getOrCreateCart = (userId) =>
  prisma.cart.upsert({
    where: { userId },
    create: { userId },
    update: {},
    include: cartInclude,
  });

const shapeCart = (cart) => {
  const items = cart.items.map((item) => {
    const price = Number(item.product.price);
    return { ...item, unitPrice: price, lineTotal: price * item.quantity };
  });
  const subtotal = items.reduce((total, item) => total + item.lineTotal, 0);
  const shippingFee = calculateShippingFee(subtotal);
  return { ...cart, items, itemCount: items.reduce((total, item) => total + item.quantity, 0), subtotal, shippingFee, discount: 0, total: subtotal + shippingFee };
};
export const getCart = async (req, res) => {
  try {
    const cart = await getOrCreateCart(req.user.id);
    return res.json({ success: true, cart: shapeCart(cart) });
  } catch (error) {
    console.error("Get cart failed:", error);
    return res
      .status(500)
      .json({ success: false, message: "Unable to load your cart." });
  }
};

export const addToCart = async (req, res) => {
  try {
    const { productId } = req.body;
    const quantity = Number(req.body.quantity ?? 1);
    if (typeof productId !== "string" || !productId.trim()) {
      return res
        .status(400)
        .json({ success: false, message: "Product ID is required." });
    }
    if (!Number.isInteger(quantity) || quantity < 1 || quantity > 99) {
      return res
        .status(400)
        .json({
          success: false,
          message: "Quantity must be a whole number from 1 to 99.",
        });
    }

    const product = await prisma.product.findFirst({
      where: { id: productId, status: "APPROVED", isActive: true, seller: { is: { status: "APPROVED" } }, category: { isActive: true } },
      select: { id: true, stock: true },
    });
    if (!product)
      return res
        .status(404)
        .json({ success: false, message: "Product not found or unavailable." });

    const cart = await prisma.cart.upsert({
      where: { userId: req.user.id },
      create: { userId: req.user.id },
      update: {},
    });
    const currentItem = await prisma.cartItem.findUnique({
      where: { cartId_productId: { cartId: cart.id, productId } },
      select: { quantity: true },
    });
    if ((currentItem?.quantity ?? 0) + quantity > Math.min(product.stock, 99)) {
      return res
        .status(409)
        .json({
          success: false,
          message: `Only ${product.stock} unit(s) are currently in stock.`,
        });
    }
    await prisma.cartItem.upsert({
      where: { cartId_productId: { cartId: cart.id, productId } },
      create: { cartId: cart.id, productId, quantity },
      update: { quantity: { increment: quantity } },
    });
    const updatedCart = await getOrCreateCart(req.user.id);
    return res
      .status(200)
      .json({
        success: true,
        message: "Cart updated.",
        cart: shapeCart(updatedCart),
      });
  } catch (error) {
    console.error("Add to cart failed:", error);
    return res
      .status(500)
      .json({ success: false, message: "Unable to update your cart." });
  }
};

export const updateCartItem = async (req, res) => {
  try {
    const quantity = Number(req.body.quantity);
    if (!Number.isInteger(quantity) || quantity < 1 || quantity > 99) {
      return res
        .status(400)
        .json({
          success: false,
          message: "Quantity must be a whole number from 1 to 99.",
        });
    }
    const item = await prisma.cartItem.findFirst({
      where: { id: req.params.itemId, cart: { userId: req.user.id } },
      include: {
        product: { select: { stock: true, status: true, isActive: true, seller: { select: { status: true } }, category: { select: { isActive: true } } } },
      },
    });
    if (!item)
      return res
        .status(404)
        .json({ success: false, message: "Cart item not found." });
    if (item.product.status !== "APPROVED" || !item.product.isActive || item.product.seller.status !== "APPROVED" || !item.product.category.isActive) {
      return res
        .status(409)
        .json({ success: false, message: "This product is unavailable." });
    }
    if (quantity > item.product.stock) {
      return res
        .status(409)
        .json({
          success: false,
          message: `Only ${item.product.stock} unit(s) are currently in stock.`,
        });
    }
    await prisma.cartItem.update({
      where: { id: item.id },
      data: { quantity },
    });
    const cart = await getOrCreateCart(req.user.id);
    return res.json({ success: true, cart: shapeCart(cart) });
  } catch (error) {
    console.error("Update cart item failed:", error);
    return res
      .status(500)
      .json({ success: false, message: "Unable to update the cart item." });
  }
};

export const removeCartItem = async (req, res) => {
  try {
    const item = await prisma.cartItem.findFirst({
      where: { id: req.params.itemId, cart: { userId: req.user.id } },
      select: { id: true },
    });
    if (!item)
      return res
        .status(404)
        .json({ success: false, message: "Cart item not found." });
    await prisma.cartItem.delete({ where: { id: item.id } });
    const cart = await getOrCreateCart(req.user.id);
    return res.json({
      success: true,
      message: "Item removed.",
      cart: shapeCart(cart),
    });
  } catch (error) {
    console.error("Remove cart item failed:", error);
    return res
      .status(500)
      .json({ success: false, message: "Unable to remove the cart item." });
  }
};

export const clearCart = async (req, res) => {
  try {
    const cart = await prisma.cart.upsert({
      where: { userId: req.user.id },
      create: { userId: req.user.id },
      update: {},
    });
    await prisma.cartItem.deleteMany({ where: { cartId: cart.id } });
    return res.json({
      success: true,
      message: "Cart cleared.",
      cart: shapeCart({ ...cart, items: [] }),
    });
  } catch (error) {
    console.error("Clear cart failed:", error);
    return res
      .status(500)
      .json({ success: false, message: "Unable to clear your cart." });
  }
};
