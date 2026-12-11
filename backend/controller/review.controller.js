import prisma from "../db.js";

export const createReview = async (req, res) => {
  try {
    const { productId } = req.body;
    const rating = Number(req.body.rating);
    if (
      typeof productId !== "string" ||
      !productId ||
      !Number.isInteger(rating) ||
      rating < 1 ||
      rating > 5
    )
      return res
        .status(400)
        .json({
          success: false,
          message:
            "Product ID and a whole-number rating from 1 to 5 are required.",
        });
    const purchase = await prisma.orderItem.findFirst({
      where: {
        productId,
        order: { userId: req.user.id },
        sellerOrder: { is: { status: "DELIVERED" } },
      },
      select: { id: true },
    });
    if (!purchase)
      return res
        .status(403)
        .json({
          success: false,
          message:
            "Only customers with a delivered purchase can review this product.",
        });
    const title =
      typeof req.body.title === "string"
        ? req.body.title.trim().slice(0, 160) || null
        : null;
    const comment =
      typeof req.body.comment === "string"
        ? req.body.comment.trim().slice(0, 5000) || null
        : null;
    const review = await prisma.review.create({
      data: {
        userId: req.user.id,
        productId,
        rating,
        title,
        comment,
        verifiedPurchase: true,
      },
      select: {
        id: true,
        productId: true,
        rating: true,
        title: true,
        comment: true,
        verifiedPurchase: true,
        isApproved: true,
        createdAt: true,
      },
    });
    return res
      .status(201)
      .json({
        success: true,
        message: "Review submitted for moderation.",
        review,
      });
  } catch (error) {
    if (error?.code === "P2002")
      return res
        .status(409)
        .json({
          success: false,
          message: "You have already reviewed this product.",
        });
    if (error?.code === "P2003")
      return res
        .status(404)
        .json({ success: false, message: "Product not found." });
    console.error("Create review failed:", error);
    return res
      .status(500)
      .json({ success: false, message: "Unable to submit review." });
  }
};

export const getProductReviews = async (req, res) => {
  try {
    const page = Math.max(1, Number.parseInt(req.query.page, 10) || 1);
    const limit = Math.min(
      100,
      Math.max(1, Number.parseInt(req.query.limit, 10) || 20),
    );
    const where = { productId: req.params.productId, isApproved: true };
    const [reviews, total, average] = await Promise.all([
      prisma.review.findMany({
        where,
        select: {
          id: true,
          rating: true,
          title: true,
          comment: true,
          verifiedPurchase: true,
          createdAt: true,
          user: { select: { id: true, name: true } },
        },
        orderBy: { createdAt: "desc" },
        skip: (page - 1) * limit,
        take: limit,
      }),
      prisma.review.count({ where }),
      prisma.review.aggregate({ where, _avg: { rating: true } }),
    ]);
    return res.json({
      success: true,
      reviews,
      averageRating: average._avg.rating ?? 0,
      pagination: { page, limit, total, pages: Math.ceil(total / limit) },
    });
  } catch (error) {
    console.error("Get product reviews failed:", error);
    return res
      .status(500)
      .json({ success: false, message: "Unable to load reviews." });
  }
};

export const getMyReviews = async (req, res) => {
  try {
    const reviews = await prisma.review.findMany({
      where: { userId: req.user.id },
      include: {
        product: {
          select: {
            id: true,
            name: true,
            slug: true,
            image: { orderBy: { position: "asc" }, take: 1 },
          },
        },
      },
      orderBy: { updatedAt: "desc" },
    });
    return res.json({ success: true, reviews });
  } catch (error) {
    console.error("List customer reviews failed:", error);
    return res
      .status(500)
      .json({ success: false, message: "Unable to load your reviews." });
  }
};

export const updateReview = async (req, res) => {
  try {
    const review = await prisma.review.findFirst({
      where: { id: req.params.id, userId: req.user.id },
      select: { id: true },
    });
    if (!review)
      return res
        .status(404)
        .json({ success: false, message: "Review not found." });
    const data = {};
    if (req.body.rating !== undefined) {
      const rating = Number(req.body.rating);
      if (!Number.isInteger(rating) || rating < 1 || rating > 5)
        return res
          .status(400)
          .json({
            success: false,
            message: "Rating must be a whole number from 1 to 5.",
          });
      data.rating = rating;
    }
    if (req.body.title !== undefined)
      data.title =
        typeof req.body.title === "string"
          ? req.body.title.trim().slice(0, 160) || null
          : null;
    if (req.body.comment !== undefined)
      data.comment =
        typeof req.body.comment === "string"
          ? req.body.comment.trim().slice(0, 5000) || null
          : null;
    if (!Object.keys(data).length)
      return res
        .status(400)
        .json({
          success: false,
          message: "Provide a rating, title, or comment to update.",
        });
    data.isApproved = false;
    const updated = await prisma.review.update({
      where: { id: review.id },
      data,
    });
    return res.json({
      success: true,
      message: "Review updated and returned to moderation.",
      review: updated,
    });
  } catch (error) {
    console.error("Update review failed:", error);
    return res
      .status(500)
      .json({ success: false, message: "Unable to update review." });
  }
};

export const deleteReview = async (req, res) => {
  try {
    const deleted = await prisma.review.deleteMany({
      where: { id: req.params.id, userId: req.user.id },
    });
    if (!deleted.count)
      return res
        .status(404)
        .json({ success: false, message: "Review not found." });
    return res.json({ success: true, message: "Review deleted." });
  } catch (error) {
    console.error("Delete review failed:", error);
    return res
      .status(500)
      .json({ success: false, message: "Unable to delete review." });
  }
};
export const reportReview = async (req, res) => {
  const reason =
    typeof req.body.reason === "string"
      ? req.body.reason.trim().slice(0, 500)
      : "";
  if (reason.length < 3)
    return res
      .status(400)
      .json({ success: false, message: "A report reason is required." });
  try {
    const review = await prisma.review.findFirst({
      where: { id: req.params.id, isApproved: true },
      select: { id: true },
    });
    if (!review)
      return res
        .status(404)
        .json({ success: false, message: "Review not found." });
    const report = await prisma.reviewReport.create({
      data: { reviewId: review.id, userId: req.user.id, reason },
    });
    return res
      .status(201)
      .json({
        success: true,
        message: "Review report submitted.",
        report: { id: report.id, status: report.status },
      });
  } catch (error) {
    if (error?.code === "P2002")
      return res
        .status(409)
        .json({
          success: false,
          message: "You have already reported this review.",
        });
    console.error("Report review failed:", error);
    return res
      .status(500)
      .json({ success: false, message: "Unable to report review." });
  }
};
