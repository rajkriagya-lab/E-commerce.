import prisma from "../../db.js";
export const getAdminDashboard = async (_req, res) => {
  try {
    const since = new Date(Date.now() - 365 * 86400000);
    const [
      totalUsers,
      totalSellers,
      pendingSellerApprovals,
      totalProducts,
      pendingProductApprovals,
      totalOrders,
      pendingPayments,
      revenue,
      paidOrders,
      recentOrders,
      recentUsers,
    ] = await Promise.all([
      prisma.user.count({ where: { status: "ACTIVE" } }),
      prisma.seller.count(),
      prisma.seller.count({ where: { status: "PENDING" } }),
      prisma.product.count(),
      prisma.product.count({ where: { status: "PENDING" } }),
      prisma.order.count(),
      prisma.payment.count({ where: { status: "PENDING" } }),
      prisma.order.aggregate({
        where: { paymentStatus: "PAID" },
        _sum: { total: true },
      }),
      prisma.order.findMany({
        where: { paymentStatus: "PAID", createdAt: { gte: since } },
        select: { total: true, createdAt: true },
      }),
      prisma.order.findMany({
        include: {
          user: { select: { id: true, name: true, email: true } },
          items: true,
        },
        orderBy: { createdAt: "desc" },
        take: 10,
      }),
      prisma.user.findMany({
        where: { status: "ACTIVE" },
        select: {
          id: true,
          name: true,
          email: true,
          role: true,
          createdAt: true,
        },
        orderBy: { createdAt: "desc" },
        take: 10,
      }),
    ]);
    const monthly = new Map();
    for (const order of paidOrders) {
      const d = new Date(order.createdAt);
      const key = `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, "0")}`;
      monthly.set(
        key,
        (monthly.get(key) || 0) + Math.round(Number(order.total) * 100),
      );
    }
    return res.json({
      success: true,
      dashboard: {
        totalUsers,
        totalSellers,
        pendingSellerApprovals,
        totalProducts,
        pendingProductApprovals,
        totalOrders,
        pendingPayments,
        totalRevenue: Number(revenue._sum.total || 0),
        monthlyRevenue: [...monthly]
          .sort(([a], [b]) => a.localeCompare(b))
          .map(([month, cents]) => ({ month, revenue: cents / 100 })),
        recentOrders,
        recentUsers,
      },
    });
  } catch (error) {
    console.error("Admin dashboard failed:", error);
    return res
      .status(500)
      .json({ success: false, message: "Unable to load admin dashboard." });
  }
};
