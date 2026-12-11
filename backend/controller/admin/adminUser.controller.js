import { randomBytes } from "node:crypto";
import bcrypt from "bcryptjs";
import prisma from "../../db.js";
const safe = {
  id: true,
  name: true,
  email: true,
  phone: true,
  role: true,
  status: true,
  emailVerified: true,
  avatar: true,
  createdAt: true,
  updatedAt: true,
};
export const listUsers = async (req, res) => {
  try {
    const page = Math.max(1, Number.parseInt(req.query.page, 10) || 1),
      limit = Math.min(
        100,
        Math.max(1, Number.parseInt(req.query.limit, 10) || 25),
      ),
      q = typeof req.query.q === "string" ? req.query.q.trim() : "";
    const where = {
      ...(req.query.status ? { status: req.query.status } : {}),
      ...(q
        ? {
            OR: [
              { name: { contains: q, mode: "insensitive" } },
              { email: { contains: q, mode: "insensitive" } },
              { phone: { contains: q } },
            ],
          }
        : {}),
    };
    const [users, total] = await Promise.all([
      prisma.user.findMany({
        where,
        select: safe,
        orderBy: { createdAt: "desc" },
        skip: (page - 1) * limit,
        take: limit,
      }),
      prisma.user.count({ where }),
    ]);
    return res.json({
      success: true,
      users,
      pagination: { page, limit, total, pages: Math.ceil(total / limit) },
    });
  } catch (error) {
    console.error("Admin list users failed:", error);
    return res
      .status(500)
      .json({ success: false, message: "Unable to list users." });
  }
};
export const getUserDetails = async (req, res) => {
  try {
    const user = await prisma.user.findUnique({
      where: { id: req.params.id },
      select: {
        ...safe,
        _count: { select: { orders: true, addresses: true, reviews: true } },
        seller: {
          select: { id: true, status: true, storeName: true, storeSlug: true },
        },
      },
    });
    if (!user)
      return res
        .status(404)
        .json({ success: false, message: "User not found." });
    return res.json({ success: true, user });
  } catch (error) {
    console.error("Admin user detail failed:", error);
    return res
      .status(500)
      .json({ success: false, message: "Unable to load user." });
  }
};
export const updateUser = async (req, res) => {
  const data = {};
  for (const f of ["name", "email", "phone"])
    if (req.body[f] !== undefined) {
      if (req.body[f] !== null && typeof req.body[f] !== "string")
        return res
          .status(400)
          .json({ success: false, message: `${f} must be text.` });
      data[f] = typeof req.body[f] === "string" ? req.body[f].trim() : null;
    }
  if (data.email) data.email = data.email.toLowerCase();
  if (data.name !== undefined && !data.name)
    return res
      .status(400)
      .json({ success: false, message: "Name cannot be empty." });
  if (!Object.keys(data).length)
    return res.status(400).json({
      success: false,
      message: "No supported user fields were supplied.",
    });
  try {
    const user = await prisma.user.update({
      where: { id: req.params.id },
      data,
      select: safe,
    });
    return res.json({ success: true, user });
  } catch (error) {
    if (error?.code === "P2025")
      return res
        .status(404)
        .json({ success: false, message: "User not found." });
    if (error?.code === "P2002")
      return res
        .status(409)
        .json({ success: false, message: "Email is already in use." });
    console.error("Admin update user failed:", error);
    return res
      .status(500)
      .json({ success: false, message: "Unable to update user." });
  }
};
export const suspendUser = async (req, res) => {
  if (req.params.id === req.user.id)
    return res.status(400).json({
      success: false,
      message: "You cannot suspend your own admin account.",
    });
  try {
    const existing = await prisma.user.findUnique({
      where: { id: req.params.id },
      include: { seller: { select: { id: true } } },
    });
    if (!existing)
      return res
        .status(404)
        .json({ success: false, message: "User not found." });
    if (existing.role === "ADMIN")
      return res.status(409).json({
        success: false,
        message: "Admin accounts cannot be suspended through this endpoint.",
      });
    const user = await prisma.$transaction(async (tx) => {
      const updated = await tx.user.update({
        where: { id: req.params.id },
        data: { status: "SUSPENDED" },
        select: safe,
      });
      if (existing.seller) {
        await tx.seller.update({
          where: { id: existing.seller.id },
          data: { status: "SUSPENDED" },
        });
        await tx.product.updateMany({
          where: { sellerId: existing.seller.id },
          data: { isActive: false },
        });
      }
      return updated;
    });
    return res.json({ success: true, message: "User suspended.", user });
  } catch (error) {
    console.error("Suspend user failed:", error);
    return res
      .status(500)
      .json({ success: false, message: "Unable to suspend user." });
  }
};
export const activateUser = async (req, res) => {
  try {
    const existing = await prisma.user.findUnique({
      where: { id: req.params.id },
      select: { status: true, deletedAt: true },
    });
    if (!existing)
      return res
        .status(404)
        .json({ success: false, message: "User not found." });
    if (existing.status === "DELETED" || existing.deletedAt)
      return res.status(409).json({
        success: false,
        message: "Closed accounts cannot be reactivated.",
      });
    const user = await prisma.user.update({
      where: { id: req.params.id },
      data: { status: "ACTIVE" },
      select: safe,
    });
    return res.json({ success: true, message: "User activated.", user });
  } catch (error) {
    console.error("Activate user failed:", error);
    return res
      .status(500)
      .json({ success: false, message: "Unable to activate user." });
  }
};
export const deleteUser = async (req, res) => {
  if (req.params.id === req.user.id)
    return res.status(400).json({
      success: false,
      message: "You cannot delete your own admin account.",
    });
  try {
    const old = await prisma.user.findUnique({
      where: { id: req.params.id },
      include: { seller: { select: { id: true } } },
    });
    if (!old)
      return res
        .status(404)
        .json({ success: false, message: "User not found." });
    if (old.seller) {
      await prisma.seller.update({
        where: { id: old.seller.id },
        data: { status: "SUSPENDED" },
      });
      await prisma.product.updateMany({
        where: { sellerId: old.seller.id },
        data: { isActive: false },
      });
    }
    const user = await prisma.user.update({
      where: { id: old.id },
      data: {
        status: "DELETED",
        deletedAt: new Date(),
        email: `deleted-${old.id}@account.invalid`,
        name: "Deleted account",
        phone: null,
        avatar: null,
        password: await bcrypt.hash(randomBytes(32).toString("hex"), 12),
      },
      select: safe,
    });
    return res.json({
      success: true,
      message: "Account anonymized; order and financial records retained.",
      user,
    });
  } catch (error) {
    console.error("Admin delete user failed:", error);
    return res
      .status(500)
      .json({ success: false, message: "Unable to delete user." });
  }
};
