const readAmount = (name, fallback) => {
  const raw = process.env[name];
  const value = raw === undefined || raw === "" ? fallback : Number(raw);
  if (!Number.isFinite(value) || value < 0) throw new Error(`${name} must be a non-negative amount.`);
  return Math.round(value * 100) / 100;
};

export const calculateShippingFee = (subtotal) => {
  const fee = readAmount("DEFAULT_SHIPPING_FEE_NPR", 0);
  const thresholdRaw = process.env.FREE_SHIPPING_THRESHOLD_NPR;
  if (thresholdRaw === undefined || thresholdRaw === "") return fee;
  const threshold = readAmount("FREE_SHIPPING_THRESHOLD_NPR", 0);
  return Number(subtotal) >= threshold ? 0 : fee;
};