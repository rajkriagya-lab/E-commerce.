import prisma from "../db.js";
export const reportProduct = async (req, res) => {
  const reason =
    typeof req.body.reason === "string"
      ? req.body.reason.trim().slice(0, 120)
      : "";
  const details =
    typeof req.body.details === "string"
      ? req.body.details.trim().slice(0, 2000) || null
      : null;
  if (reason.length < 3)
    return res
      .status(400)
      .json({
        success: false,
        message: "A report reason of at least 3 characters is required.",
      });
  try {
    const product = await prisma.product.findFirst({
      where: { id: req.params.id, status: "APPROVED", isActive: true },
      select: { id: true },
    });
    if (!product)
      return res
        .status(404)
        .json({ success: false, message: "Product not found." });
    const report = await prisma.productReport.create({
      data: { userId: req.user.id, productId: product.id, reason, details },
    });
    return res
      .status(201)
      .json({
        success: true,
        message: "Product report submitted for review.",
        report: { id: report.id, status: report.status },
      });
  } catch (error) {
    console.error("Report product failed:", error);
    return res
      .status(500)
      .json({ success: false, message: "Unable to submit product report." });
  }
};
