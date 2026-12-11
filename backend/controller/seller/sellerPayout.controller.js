import prisma from "../../db.js";
import {
  decryptBankAccount,
  encryptBankAccount,
  maskBankAccount,
} from "../../services/secureFields.service.js";
const cents = (value) => Math.round(Number(value) * 100);
const reserved = ["PENDING", "APPROVED", "PROCESSING", "COMPLETED"];
const balanceFor = async (db, sellerId) => {
  const [sales, payouts] = await Promise.all([
    db.orderItem.aggregate({
      where: { sellerOrder: { sellerId, status: "DELIVERED" } },
      _sum: { lineTotal: true },
    }),
    db.sellerPayout.aggregate({
      where: { sellerId, status: { in: reserved } },
      _sum: { amount: true },
    }),
  ]);
  return Math.max(
    0,
    cents(sales._sum.lineTotal || 0) - cents(payouts._sum.amount || 0),
  );
};
export const getPayoutBalance = async (req, res) => {
  try {
    const balance = await balanceFor(prisma, req.seller.id);
    return res.json({
      success: true,
      currency: "NPR",
      availableBalance: balance / 100,
    });
  } catch (error) {
    console.error("Payout balance failed:", error);
    return res
      .status(500)
      .json({ success: false, message: "Unable to load payout balance." });
  }
};
export const requestPayout = async (req, res) => {
  try {
    const amount = Number(req.body.amount);
    const amountCents = cents(amount);
    const bankName =
      typeof req.body.bankName === "string" ? req.body.bankName.trim() : "";
    const accountName =
      typeof req.body.accountName === "string"
        ? req.body.accountName.trim()
        : "";
    const accountNumber =
      typeof req.body.accountNumber === "string"
        ? req.body.accountNumber.replace(/[\s-]/g, "")
        : "";
    if (
      !Number.isFinite(amount) ||
      amountCents <= 0 ||
      amountCents > 100000000000
    )
      return res
        .status(400)
        .json({
          success: false,
          message: "Enter a valid positive payout amount.",
        });
    if (
      bankName.length < 2 ||
      bankName.length > 100 ||
      accountName.length < 2 ||
      accountName.length > 120 ||
      !/^\d{6,34}$/.test(accountNumber)
    )
      return res
        .status(400)
        .json({
          success: false,
          message:
            "Valid Nepal bank name, account holder, and account number are required.",
        });
    const payout = await prisma.$transaction(
      async (tx) => {
        const balance = await balanceFor(tx, req.seller.id);
        if (amountCents > balance)
          throw Object.assign(
            new Error("Payout exceeds your available balance."),
            { status: 409 },
          );
        return tx.sellerPayout.create({
          data: {
            sellerId: req.seller.id,
            amount: amountCents / 100,
            bankName,
            accountName,
            accountNumber: encryptBankAccount(accountNumber),
          },
        });
      },
      { isolationLevel: "Serializable" },
    );
    return res
      .status(201)
      .json({
        success: true,
        message: "Payout request submitted for admin review.",
        payout: {
          ...payout,
          accountNumber: maskBankAccount(payout.accountNumber),
        },
      });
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
          message: "Another payout request is being processed. Retry shortly.",
        });
    console.error("Request payout failed:", error);
    return res
      .status(500)
      .json({ success: false, message: "Unable to request payout." });
  }
};
export const getPayoutHistory = async (req, res) => {
  try {
    const rows = await prisma.sellerPayout.findMany({
      where: { sellerId: req.seller.id },
      orderBy: { requestedAt: "desc" },
    });
    return res.json({
      success: true,
      payouts: rows.map((row) => ({
        ...row,
        accountNumber: maskBankAccount(row.accountNumber),
      })),
    });
  } catch (error) {
    console.error("Payout history failed:", error);
    return res
      .status(500)
      .json({ success: false, message: "Unable to load payout history." });
  }
};
export const getSellerPayout = async (req, res) => {
  try {
    const payout = await prisma.sellerPayout.findFirst({
      where: { id: req.params.id, sellerId: req.seller.id },
    });
    if (!payout)
      return res
        .status(404)
        .json({ success: false, message: "Payout not found." });
    return res.json({
      success: true,
      payout: {
        ...payout,
        accountNumber: maskBankAccount(payout.accountNumber),
      },
    });
  } catch (error) {
    console.error("Get payout failed:", error);
    return res
      .status(500)
      .json({ success: false, message: "Unable to load payout." });
  }
};
export const getPayoutAccount = async (req, res) => {
  try {
    const payout = await prisma.sellerPayout.findFirst({
      where: { sellerId: req.seller.id },
      orderBy: { requestedAt: "desc" },
      select: { bankName: true, accountName: true, accountNumber: true },
    });
    if (!payout)
      return res
        .status(404)
        .json({ success: false, message: "No payout account is saved yet." });
    return res.json({
      success: true,
      payoutAccount: {
        ...payout,
        accountNumber: decryptBankAccount(payout.accountNumber),
      },
    });
  } catch (error) {
    console.error("Get payout account failed:", error);
    return res
      .status(error.status || 500)
      .json({
        success: false,
        message: error.message || "Unable to load payout account.",
      });
  }
};
