import multer from "multer";
import { randomUUID } from "node:crypto";
import { cloudinary } from "../config/cloudinary.js";
import prisma from "../db.js";

const supported = new Set(["image/jpeg", "image/png", "image/webp"]);
export const uploadImages = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 5 * 1024 * 1024, files: 10 },
  fileFilter: (_req, file, callback) =>
    supported.has(file.mimetype)
      ? callback(null, true)
      : callback(new Error("Only JPEG, PNG, or WebP images are accepted.")),
}).array("images", 10);

const sniffType = (buffer) => {
  if (
    buffer.length >= 3 &&
    buffer[0] === 0xff &&
    buffer[1] === 0xd8 &&
    buffer[2] === 0xff
  )
    return "image/jpeg";
  if (
    buffer.length >= 8 &&
    buffer.subarray(0, 8).equals(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]))
  )
    return "image/png";
  if (
    buffer.length >= 12 &&
    buffer.toString("ascii", 0, 4) === "RIFF" &&
    buffer.toString("ascii", 8, 12) === "WEBP"
  )
    return "image/webp";
  return null;
};
const uploadStream = (file, folder) =>
  new Promise((resolve, reject) => {
    const stream = cloudinary.uploader.upload_stream(
      {
        folder,
        resource_type: "image",
        public_id: randomUUID(),
        overwrite: false,
      },
      (error, result) => (error ? reject(error) : resolve(result)),
    );
    stream.end(file.buffer);
  });

export const uploadImagesToCloudinary = async (req, res) => {
  const purpose = req.body.purpose;
  if (!["product", "profile", "store"].includes(purpose))
    return res
      .status(400)
      .json({
        success: false,
        message: "purpose must be product, profile, or store.",
      });
  if (!req.files?.length)
    return res
      .status(400)
      .json({
        success: false,
        message: "At least one image is required in the images field.",
      });
  if (purpose !== "profile" && req.user.role !== "ADMIN") {
    const seller = await prisma.seller.findUnique({
      where: { userId: req.user.id },
      select: { status: true },
    });
    if (seller?.status !== "APPROVED")
      return res
        .status(403)
        .json({
          success: false,
          message:
            "An approved seller account is required for store and product images.",
        });
  }
  for (const file of req.files)
    if (sniffType(file.buffer) !== file.mimetype)
      return res
        .status(400)
        .json({
          success: false,
          message: "An uploaded file does not match its declared image type.",
        });
  const folder = `marketplace/${req.user.id}/${purpose}`;
  const results = [];
  try {
    for (const file of req.files) {
      const uploaded = await uploadStream(file, folder);
      results.push({
        url: uploaded.secure_url,
        publicId: uploaded.public_id,
        width: uploaded.width,
        height: uploaded.height,
        format: uploaded.format,
        bytes: uploaded.bytes,
      });
    }
    return res.status(201).json({ success: true, images: results });
  } catch (error) {
    await Promise.allSettled(
      results.map(({ publicId }) =>
        cloudinary.uploader.destroy(publicId, { resource_type: "image" }),
      ),
    );
    console.error("Image upload failed:", error);
    return res
      .status(502)
      .json({ success: false, message: "Unable to upload images." });
  }
};

export const deleteCloudinaryImage = async (req, res) => {
  try {
    const { publicId } = req.body;
    if (typeof publicId !== "string" || !publicId.trim())
      return res
        .status(400)
        .json({ success: false, message: "Cloudinary publicId is required." });
    const ownerPrefix = `marketplace/${req.user.id}/`;
    if (req.user.role !== "ADMIN" && !publicId.startsWith(ownerPrefix))
      return res
        .status(403)
        .json({ success: false, message: "You cannot delete this image." });
    const result = await cloudinary.uploader.destroy(publicId, {
      resource_type: "image",
      invalidate: true,
    });
    if (result.result !== "ok" && result.result !== "not found")
      return res
        .status(502)
        .json({
          success: false,
          message: "Cloudinary did not delete the image.",
        });
    return res.json({
      success: true,
      message: "Image deleted.",
      result: result.result,
    });
  } catch (error) {
    console.error("Delete image failed:", error);
    return res
      .status(502)
      .json({ success: false, message: "Unable to delete image." });
  }
};

export const handleImageUploadError = (error, _req, res, next) => {
  if (!error) return next();
  const message =
    error instanceof multer.MulterError && error.code === "LIMIT_FILE_SIZE"
      ? "Each image must be 5 MB or smaller."
      : error instanceof multer.MulterError
        ? "Upload at most 10 images per request."
        : error.message;
  return res.status(400).json({ success: false, message });
};
