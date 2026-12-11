import prisma from "../../db.js";
export const listAdminReviews = async (req, res) => {
  try {
    const page = Math.max(1, Number.parseInt(req.query.page, 10) || 1),
      limit = Math.min(
        100,
        Math.max(1, Number.parseInt(req.query.limit, 10) || 25),
      ),
      where = req.query.pending === "true" ? { isApproved: false } : {};
    const [reviews, total] = await Promise.all([
      prisma.review.findMany({
        where,
        include: {
          user: { select: { id: true, name: true, email: true } },
          product: { select: { id: true, name: true, slug: true } },
          _count: { select: { reports: true } },
        },
        orderBy: { createdAt: "desc" },
        skip: (page - 1) * limit,
        take: limit,
      }),
      prisma.review.count({ where }),
    ]);
    return res.json({
      success: true,
      reviews,
      pagination: { page, limit, total, pages: Math.ceil(total / limit) },
    });
  } catch (error) {
    console.error("Admin reviews failed:", error);
    return res
      .status(500)
      .json({ success: false, message: "Unable to load reviews." });
  }
};
export const listReportedReviews = async (req, res) => {
  try {
    const reports = await prisma.reviewReport.findMany({
      where: { status: "PENDING" },
      include: {
        user: { select: { id: true, name: true, email: true } },
        review: {
          include: {
            user: { select: { id: true, name: true } },
            product: { select: { id: true, name: true } },
          },
        },
      },
      orderBy: { createdAt: "asc" },
      take: 100,
    });
    return res.json({ success: true, reports });
  } catch (error) {
    console.error("Review reports failed:", error);
    return res
      .status(500)
      .json({ success: false, message: "Unable to load review reports." });
  }
};
export const approveReview = async (req, res) => {
  try {
    const review = await prisma.review.update({
      where: { id: req.params.id },
      data: { isApproved: true },
    });
    return res.json({ success: true, message: "Review approved.", review });
  } catch (error) {
    if (error?.code === "P2025")
      return res
        .status(404)
        .json({ success: false, message: "Review not found." });
    return res
      .status(500)
      .json({ success: false, message: "Unable to approve review." });
  }
};
export const hideReview = async (req, res) => {
  try {
    const review = await prisma.review.update({
      where: { id: req.params.id },
      data: { isApproved: false },
    });
    return res.json({ success: true, message: "Review hidden.", review });
  } catch (error) {
    if (error?.code === "P2025")
      return res
        .status(404)
        .json({ success: false, message: "Review not found." });
    return res
      .status(500)
      .json({ success: false, message: "Unable to hide review." });
  }
};
export const deleteAdminReview = async (req, res) => {
  try {
    await prisma.review.delete({ where: { id: req.params.id } });
    return res.json({ success: true, message: "Review deleted." });
  } catch (error) {
    if (error?.code === "P2025")
      return res
        .status(404)
        .json({ success: false, message: "Review not found." });
    return res
      .status(500)
      .json({ success: false, message: "Unable to delete review." });
  }
};
export const resolveReviewReport = async (req, res) => {
  if (!["RESOLVED", "DISMISSED"].includes(req.body.status))
    return res
      .status(400)
      .json({ success: false, message: "Invalid report resolution." });
  try {
    const report = await prisma.reviewReport.update({
      where: { id: req.params.reportId },
      data: { status: req.body.status },
    });
    return res.json({ success: true, report });
  } catch (error) {
    if (error?.code === "P2025")
      return res
        .status(404)
        .json({ success: false, message: "Review report not found." });
    return res
      .status(500)
      .json({ success: false, message: "Unable to resolve report." });
  }
};
