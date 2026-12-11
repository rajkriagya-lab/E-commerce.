const cents = (value) => Math.round(Number(value) * 100);

export const evaluateCoupon = async (tx, codeValue, userId, subtotalCents) => {
  const code = typeof codeValue === "string" ? codeValue.trim().toUpperCase() : "";
  if (!code) return { coupon: null, discountCents: 0 };
  const coupon = await tx.coupon.findUnique({ where: { code } });
  const now = new Date();
  if (!coupon || !coupon.isActive || coupon.startsAt > now || (coupon.expiresAt && coupon.expiresAt <= now)) throw Object.assign(new Error("Coupon is invalid or expired."), { status: 400 });
  if (subtotalCents < cents(coupon.minimumOrder)) throw Object.assign(new Error("Order does not meet this coupon's minimum purchase."), { status: 400 });
  const [totalUses, userUses] = await Promise.all([
    tx.couponRedemption.count({ where: { couponId: coupon.id } }),
    tx.couponRedemption.count({ where: { couponId: coupon.id, userId } }),
  ]);
  if (coupon.usageLimit !== null && totalUses >= coupon.usageLimit) throw Object.assign(new Error("This coupon has reached its usage limit."), { status: 409 });
  if (userUses >= coupon.perUserLimit) throw Object.assign(new Error("You have already used this coupon the maximum number of times."), { status: 409 });
  let discountCents = coupon.discountType === "PERCENTAGE" ? Math.floor(subtotalCents * Number(coupon.discountValue) / 100) : cents(coupon.discountValue);
  if (coupon.maxDiscount !== null) discountCents = Math.min(discountCents, cents(coupon.maxDiscount));
  discountCents = Math.max(0, Math.min(subtotalCents, discountCents));
  return { coupon, discountCents };
};

export const calculateCouponDiscount = async (prisma, code, userId, subtotal) => {
  return prisma.$transaction(async (tx) => evaluateCoupon(tx, code, userId, cents(subtotal)));
};