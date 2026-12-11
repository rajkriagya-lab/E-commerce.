import prisma from "../../db.js";
import {
  getAllOrders,
  getOrderById,
  updateOrderStatus,
} from "../order.controller.js";
export {
  getAllOrders as listAdminOrders,
  getOrderById as getAdminOrder,
  updateOrderStatus as setAdminOrderStatus,
};
export const listReturnRequests = async (req, res) => {
  try {
    const page = Math.max(1, Number.parseInt(req.query.page, 10) || 1),
      limit = Math.min(
        100,
        Math.max(1, Number.parseInt(req.query.limit, 10) || 25),
      ),
      where = req.query.status
        ? { status: req.query.status }
        : { status: "REQUESTED" };
    const [requests, total] = await Promise.all([
      prisma.orderReturnRequest.findMany({
        where,
        include: {
          order: {
            select: {
              id: true,
              total: true,
              status: true,
              paymentStatus: true,
              items: true,
              payment: true,
            },
          },
          user: { select: { id: true, name: true, email: true } },
        },
        orderBy: { createdAt: "asc" },
        skip: (page - 1) * limit,
        take: limit,
      }),
      prisma.orderReturnRequest.count({ where }),
    ]);
    return res.json({
      success: true,
      requests,
      pagination: { page, limit, total, pages: Math.ceil(total / limit) },
    });
  } catch (error) {
    console.error("Return requests failed:", error);
    return res
      .status(500)
      .json({ success: false, message: "Unable to load return requests." });
  }
};
export const resolveReturnRequest = async (req, res) => {
  const status = req.body.status;
  if (!["APPROVED", "REJECTED", "COMPLETED"].includes(status))
    return res.status(400).json({
      success: false,
      message: "status must be APPROVED, REJECTED, or COMPLETED.",
    });
  try {
    const current = await prisma.orderReturnRequest.findUnique({
      where: { id: req.params.id },
    });
    if (!current)
      return res
        .status(404)
        .json({ success: false, message: "Return request not found." });
    if (
      current.status !== "REQUESTED" &&
      !(current.status === "APPROVED" && status === "COMPLETED")
    )
      return res.status(409).json({
        success: false,
        message: "Return request has already been resolved.",
      });
    if (status === "COMPLETED" && req.body.returnReceived !== true)
      return res.status(400).json({
        success: false,
        message: "Confirm receipt of the returned goods before completion.",
      });
    const request = await prisma.orderReturnRequest.update({
      where: { id: current.id },
      data: {
        status,
        adminNote:
          typeof req.body.note === "string"
            ? req.body.note.trim().slice(0, 1000) || null
            : null,
      },
    });
    return res.json({ success: true, request });
  } catch (error) {
    console.error("Resolve return failed:", error);
    return res
      .status(500)
      .json({ success: false, message: "Unable to update return request." });
  }
};
