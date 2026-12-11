import prisma from "../../db.js";
const cents = (v) => Math.round(Number(v) * 100);
export const getSellerAnalytics = async (req, res) => {
  try {
    const sellerId = req.seller.id;
    const [productCount, orders, deliveredItems, recentOrders, pendingOrders] =
      await Promise.all([
        prisma.product.count({ where: { sellerId } }),
        prisma.sellerOrder.count({ where: { sellerId } }),
        prisma.orderItem.findMany({
          where: { sellerOrder: { sellerId, status: "DELIVERED" } },
          select: {
            quantity: true,
            lineTotal: true,
            productId: true,
            productName: true,
            order: { select: { createdAt: true } },
          },
        }),
        prisma.sellerOrder.findMany({
          where: { sellerId },
          include: {
            order: {
              select: { id: true, createdAt: true, shippingName: true },
            },
            items: {
              select: { productName: true, quantity: true, lineTotal: true },
            },
          },
          orderBy: { createdAt: "desc" },
          take: 10,
        }),
        prisma.sellerOrder.count({
          where: {
            sellerId,
            status: { in: ["PENDING", "CONFIRMED", "PROCESSING"] },
          },
        }),
      ]);
    const monthly = new Map();
    const daily = new Map();
    const best = new Map();
    let revenueCents = 0;
    let units = 0;
    for (const item of deliveredItems) {
      const amount = cents(item.lineTotal);
      revenueCents += amount;
      units += item.quantity;
      const date = new Date(item.order.createdAt);
      const monthKey = `${date.getUTCFullYear()}-${String(date.getUTCMonth() + 1).padStart(2, "0")}`;
      const dayKey = date.toISOString().slice(0, 10);
      monthly.set(monthKey, (monthly.get(monthKey) || 0) + amount);
      daily.set(dayKey, (daily.get(dayKey) || 0) + amount);
      const row = best.get(item.productId) || {
        productId: item.productId,
        productName: item.productName,
        quantity: 0,
        revenueCents: 0,
      };
      row.quantity += item.quantity;
      row.revenueCents += amount;
      best.set(item.productId, row);
    }
    const revenue = revenueCents / 100;
    return res.json({
      success: true,
      analytics: {
        totalRevenue: revenue,
        totalSales: units,
        totalOrders: orders,
        pendingOrders,
        totalProducts: productCount,
        monthlyRevenue: [...monthly]
          .sort(([a], [b]) => a.localeCompare(b))
          .map(([month, value]) => ({ month, revenue: value / 100 })),
        dailySales: [...daily]
          .sort(([a], [b]) => a.localeCompare(b))
          .slice(-30)
          .map(([date, value]) => ({ date, revenue: value / 100 })),
        bestSellingProducts: [...best.values()]
          .sort((a, b) => b.quantity - a.quantity)
          .slice(0, 10)
          .map(({ revenueCents: amount, ...product }) => ({
            ...product,
            revenue: amount / 100,
          })),
        recentOrders,
      },
    });
  } catch (error) {
    console.error("Seller analytics failed:", error);
    return res
      .status(500)
      .json({ success: false, message: "Unable to load analytics." });
  }
};
