export const calculateCommission = (grossAmount, commissionPercent) => {
  const gross = Number(grossAmount);
  const rate = Number(commissionPercent);
  if (!Number.isFinite(gross) || gross < 0 || !Number.isFinite(rate) || rate < 0 || rate > 100) {
    throw new TypeError("Commission requires a non-negative amount and a rate between 0 and 100.");
  }
  return Math.round(gross * rate) / 100;
};

