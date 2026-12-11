import prisma from "../db.js";
import { calculateCouponDiscount } from "../services/coupon.service.js";

const integerOrNull = (value) =>
  value === null || value === "" ? null : Number(value);
const parseCouponInput = (body, partial = false) => {
  const data = {};
  if (!partial || body.code !== undefined) {
    const code =
      typeof body.code === "string" ? body.code.trim().toUpperCase() : "";
    if (!/^[A-Z0-9_-]{3,40}$/.test(code))
      return {
        error:
          "Coupon code must be 3 to 40 letters, numbers, underscores, or hyphens.",
      };
    data.code = code;
  }
  if (!partial || body.discountType !== undefined) {
    if (!["PERCENTAGE", "FIXED"].includes(body.discountType))
      return { error: "Discount type must be PERCENTAGE or FIXED." };
    data.discountType = body.discountType;
  }
  if (!partial || body.discountValue !== undefined) {
    const value = Number(body.discountValue);
    if (
      !Number.isFinite(value) ||
      value <= 0 ||
      (data.discountType === "PERCENTAGE" && value > 100)
    )
      return {
        error:
          "Discount value must be positive and percentage discounts cannot exceed 100.",
      };
    data.discountValue = value;
  }
  for (const field of ["minimumOrder", "maxDiscount"])
    if (
      (!partial || body[field] !== undefined) &&
      (field !== "maxDiscount" || (body[field] !== null && body[field] !== ""))
    ) {
      const value = Number(body[field] ?? 0);
      if (!Number.isFinite(value) || value < 0)
        return { error: `${field} must be a non-negative amount.` };
      data[field] = value;
    }
  for (const field of ["usageLimit", "perUserLimit"])
    if (!partial || body[field] !== undefined) {
      const value =
        field === "usageLimit"
          ? integerOrNull(body[field])
          : Number(body[field] ?? 1);
      if (value !== null && (!Number.isInteger(value) || value < 1))
        return {
          error: `${field} must be a positive whole number${field === "usageLimit" ? " or null" : ""}.`,
        };
      data[field] = value;
    }
  for (const field of ["startsAt", "expiresAt"])
    if (body[field] !== undefined) {
      const value = body[field] ? new Date(body[field]) : null;
      if (value && Number.isNaN(value.getTime()))
        return { error: `${field} must be a valid date.` };
      data[field] = value;
    }
  if (body.isActive !== undefined) {
    if (![true, false, "true", "false"].includes(body.isActive))
      return { error: "isActive must be true or false." };
    data.isActive = body.isActive === true || body.isActive === "true";
  }
  if (data.discountType === "PERCENTAGE" && data.discountValue > 100)
    return { error: "Percentage discounts cannot exceed 100." };
  return { data };
};

export const validateCoupon = async (req, res) => {
  try {
    const amount = Number(req.body.subtotal);
    if (!Number.isFinite(amount) || amount < 0)
      return res
        .status(400)
        .json({
          success: false,
          message: "A valid order subtotal is required.",
        });
    const result = await calculateCouponDiscount(
      prisma,
      req.body.code,
      req.user.id,
      amount,
    );
    return res.json({
      success: true,
      valid: true,
      coupon: {
        code: result.coupon.code,
        discountType: result.coupon.discountType,
      },
      discount: result.discountCents / 100,
      subtotalAfterDiscount: amount - result.discountCents / 100,
    });
  } catch (error) {
    return res
      .status(error.status || 500)
      .json({
        success: false,
        valid: false,
        message: error.message || "Unable to validate coupon.",
      });
  }
};

export const createCoupon = async (req, res) => {
  const { data, error } = parseCouponInput(req.body);
  if (error) return res.status(400).json({ success: false, message: error });
  try {
    const coupon = await prisma.coupon.create({ data });
    return res.status(201).json({ success: true, coupon });
  } catch (e) {
    if (e?.code === "P2002")
      return res
        .status(409)
        .json({ success: false, message: "Coupon code already exists." });
    console.error("Create coupon failed:", e);
    return res
      .status(500)
      .json({ success: false, message: "Unable to create coupon." });
  }
};

export const listCoupons = async (req, res) => {
  try {
    const page = Math.max(1, Number.parseInt(req.query.page, 10) || 1);
    const limit = Math.min(
      100,
      Math.max(1, Number.parseInt(req.query.limit, 10) || 30),
    );
    const [coupons, total] = await Promise.all([
      prisma.coupon.findMany({
        include: { _count: { select: { redemptions: true } } },
        orderBy: { createdAt: "desc" },
        skip: (page - 1) * limit,
        take: limit,
      }),
      prisma.coupon.count(),
    ]);
    return res.json({
      success: true,
      coupons,
      pagination: { page, limit, total, pages: Math.ceil(total / limit) },
    });
  } catch (error) {
    console.error("List coupons failed:", error);
    return res
      .status(500)
      .json({ success: false, message: "Unable to load coupons." });
  }
};

export const updateCoupon = async (req, res) => {
  const { data, error } = parseCouponInput(req.body, true);
  if (error) return res.status(400).json({ success: false, message: error });
  if (!Object.keys(data).length)
    return res
      .status(400)
      .json({ success: false, message: "Provide coupon fields to update." });
  try {
    const coupon = await prisma.coupon.update({
      where: { id: req.params.id },
      data,
    });
    return res.json({ success: true, coupon });
  } catch (e) {
    if (e?.code === "P2025")
      return res
        .status(404)
        .json({ success: false, message: "Coupon not found." });
    if (e?.code === "P2002")
      return res
        .status(409)
        .json({ success: false, message: "Coupon code already exists." });
    console.error("Update coupon failed:", e);
    return res
      .status(500)
      .json({ success: false, message: "Unable to update coupon." });
  }
};

export const deleteCoupon = async (req, res) => {
  try {
    const coupon = await prisma.coupon.findUnique({
      where: { id: req.params.id },
      include: { _count: { select: { redemptions: true } } },
    });
    if (!coupon)
      return res
        .status(404)
        .json({ success: false, message: "Coupon not found." });
    if (coupon._count.redemptions) {
      await prisma.coupon.update({
        where: { id: coupon.id },
        data: { isActive: false },
      });
      return res.json({
        success: true,
        message: "Coupon deactivated because it has redemption history.",
      });
    }
    await prisma.coupon.delete({ where: { id: coupon.id } });
    return res.json({ success: true, message: "Coupon deleted." });
  } catch (error) {
    console.error("Delete coupon failed:", error);
    return res
      .status(500)
      .json({ success: false, message: "Unable to delete coupon." });
  }
};

export const getCouponStats = async (req, res) => {
  try {
    const coupon = await prisma.coupon.findUnique({
      where: { id: req.params.id },
      include: {
        redemptions: {
          select: {
            userId: true,
            orderId: true,
            discount: true,
            createdAt: true,
          },
          orderBy: { createdAt: "desc" },
        },
      },
    });
    if (!coupon)
      return res
        .status(404)
        .json({ success: false, message: "Coupon not found." });
    return res.json({ success: true, coupon });
  } catch (error) {
    console.error("Coupon stats failed:", error);
    return res
      .status(500)
      .json({ success: false, message: "Unable to load coupon statistics." });
  }
};
