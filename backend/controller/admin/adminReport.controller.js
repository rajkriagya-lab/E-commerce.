import prisma from "../../db.js";
const parseDate = (value) => {
  if (value === undefined) return undefined;
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? null : date;
};
const csvCell = (value) => `"${String(value ?? "").replace(/"/g, '""')}"`;
export const getAdminReport = async (req, res) => {
  const type = req.params.type;
  const allowed = new Set([
    "sales",
    "revenue",
    "orders",
    "customers",
    "sellers",
    "products",
    "payments",
  ]);
  if (!allowed.has(type))
    return res
      .status(404)
      .json({ success: false, message: "Unknown report type." });
  const from = parseDate(req.query.from),
    to = parseDate(req.query.to);
  if (from === null || to === null)
    return res
      .status(400)
      .json({ success: false, message: "from and to must be valid dates." });
  if (from && to && from > to)
    return res
      .status(400)
      .json({ success: false, message: "from must be earlier than to." });
  const createdAt = {
    ...(from ? { gte: from } : {}),
    ...(to ? { lte: to } : {}),
  };
  try {
    let rows = [];
    if (["sales", "revenue", "orders"].includes(type))
      rows = await prisma.order.findMany({
        where: { ...(Object.keys(createdAt).length ? { createdAt } : {}) },
        select: {
          id: true,
          userId: true,
          status: true,
          paymentStatus: true,
          paymentMethod: true,
          subtotal: true,
          discountAmount: true,
          shippingFee: true,
          total: true,
          createdAt: true,
          items: {
            select: { productName: true, quantity: true, lineTotal: true },
          },
        },
        orderBy: { createdAt: "desc" },
        take: 10000,
      });
    else if (type === "customers")
      rows = await prisma.user.findMany({
        where: {
          role: "CUSTOMER",
          ...(Object.keys(createdAt).length ? { createdAt } : {}),
        },
        select: {
          id: true,
          name: true,
          email: true,
          status: true,
          createdAt: true,
          _count: { select: { orders: true } },
        },
        orderBy: { createdAt: "desc" },
        take: 10000,
      });
    else if (type === "sellers")
      rows = await prisma.seller.findMany({
        where: Object.keys(createdAt).length ? { createdAt } : {},
        select: {
          id: true,
          storeName: true,
          storeSlug: true,
          status: true,
          businessName: true,
          createdAt: true,
          _count: { select: { products: true, sellerOrders: true } },
        },
        orderBy: { createdAt: "desc" },
        take: 10000,
      });
    else if (type === "products")
      rows = await prisma.product.findMany({
        where: Object.keys(createdAt).length ? { createdAt } : {},
        select: {
          id: true,
          name: true,
          slug: true,
          sku: true,
          status: true,
          price: true,
          stock: true,
          createdAt: true,
          seller: { select: { storeName: true } },
          _count: { select: { orderItems: true } },
        },
        orderBy: { createdAt: "desc" },
        take: 10000,
      });
    else
      rows = await prisma.payment.findMany({
        where: Object.keys(createdAt).length ? { createdAt } : {},
        select: {
          id: true,
          orderId: true,
          provider: true,
          status: true,
          amount: true,
          currency: true,
          providerReference: true,
          createdAt: true,
          paidAt: true,
          refundedAt: true,
        },
        orderBy: { createdAt: "desc" },
        take: 10000,
      });
    if (req.query.format === "csv") {
      const headers = rows.length
        ? Object.keys(rows[0]).filter(
            (key) => typeof rows[0][key] !== "object" || rows[0][key] === null,
          )
        : ["id"];
      const lines = [
        headers.join(","),
        ...rows.map((row) => headers.map((key) => csvCell(row[key])).join(",")),
      ];
      res.type("text/csv").attachment(`${type}-report.csv`);
      return res.send(lines.join("\r\n"));
    }
    return res.json({
      success: true,
      report: {
        type,
        from: from || null,
        to: to || null,
        count: rows.length,
        rows,
      },
    });
  } catch (error) {
    console.error("Admin report failed:", error);
    return res
      .status(500)
      .json({ success: false, message: "Unable to generate report." });
  }
};
