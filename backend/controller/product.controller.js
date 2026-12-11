import prisma from "../db.js";
import { randomUUID } from "node:crypto";

const productRelations = {
    category: true,
    seller: {
        select: {
            id: true,
            storeName: true,
            storeSlug: true,
        },
    },
    image: {
        orderBy: {
            position: "asc",
        },
    },
    variants: true,
};

export const getProducts = async (req, res, next) => {
    try {
        const {
            page = 1,
            limit = 12,
            category,
            search,
            minPrice,
            maxPrice,
            sort = "newest",
            brand,
        } = req.query;

        const pageNumber = Math.max(1, Number(page) || 1);
        const limitNumber = Math.min(
            100,
            Math.max(1, Number(limit) || 12)
        );

        const skip = (pageNumber - 1) * limitNumber;

        const where = {
            status: "APPROVED",
            isActive: true,
            seller: { is: { status: "APPROVED" } },
        };

        if (category) {
            where.category = {
                slug: category,
                isActive: true,
            };
        }

        if (search) {
            where.OR = [
                {
                    name: {
                        contains: search,
                        mode: "insensitive",
                    },
                },
                {
                    description: {
                        contains: search,
                        mode: "insensitive",
                    },
                },
            ];
        }

        if (minPrice !== undefined || maxPrice !== undefined) {
            const min = minPrice === undefined ? 0 : Number(minPrice);
            const max =
                maxPrice === undefined ? undefined : Number(maxPrice);

            if (
                !Number.isFinite(min) ||
                min < 0 ||
                (max !== undefined &&
                    (!Number.isFinite(max) || max < min))
            ) {
                return res.status(400).json({
                    success: false,
                    message: "Invalid price range",
                });
            }

            where.price = {
                gte: min,
                ...(max !== undefined ? { lte: max } : {}),
            };
        }

        if (brand) {
            where.brand = {
                equals: brand,
                mode: "insensitive",
            };
        }

        const sortOptions = {
            newest: { createdAt: "desc" },
            oldest: { createdAt: "asc" },
            priceLow: { price: "asc" },
            priceHigh: { price: "desc" },
            name: { name: "asc" },
        };

        const orderBy = sortOptions[sort] || sortOptions.newest;

        const [products, totalProducts] = await Promise.all([
            prisma.product.findMany({
                where,
                include: productRelations,
                orderBy,
                skip,
                take: limitNumber,
            }),

            prisma.product.count({where}),
        ]);

        return res.status(200).json({
            success: true,
            message:"Product fetched successfully",
            data:{
                products,
                pagination:{
                    page: pageNumber,
                limit: limitNumber,
                totalProducts,
                totalpages: Math.ceil(totalProducts/limitNumber),
                },
            },
        });
    } catch (error) {
        console.error("Product error", error);
        return res.status(500).json({
            success: false,
            message: "Unable to fetch products.",
        });
    }
};

export const getProductById = async (req, res) => {
    try {
        const product = await prisma.product.findFirst({
            where: {
                id: req.params.id,
                category: { isActive: true },
                status: "APPROVED",
                isActive: true,
            },
            include: productRelations,
        });

        if (!product) {
            return res.status(404).json({
                success: false,
                message: "Product not found.",
            });
        }

        return res.status(200).json({
            success: true,
            message: "Product fetched successfully.",
            data: product,
        });
    } catch (error) {
        console.error("Get product error:", error);
        return res.status(500).json({
            success: false,
            message: "Unable to fetch the product.",
        });
    }
};

const createUniqueProductSlug = (name) => `${name.normalize("NFKD").toLowerCase().trim().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "") || "product"}-${randomUUID().slice(0, 8)}`;
const getValidPrice = (value) => {
    const price = Number(value);
    return Number.isFinite(price) && price >= 0 ? price : null;
};

const parseBoolean = (value) => {
    if (value === true || value === "true") return true;
    if (value === false || value === "false") return false;
    return null;
};

const findCategory = async (categoryId, categorySlug) => {
    if (!categoryId && !categorySlug) return null;
    return prisma.category.findFirst({
        where: categoryId ? { id: categoryId, isActive: true } : { slug: categorySlug, isActive: true },
        select: { id: true },
    });
};

export const createProduct = async (req, res) => {
    try {
        const {
            name,
            description,
            brand,
            price,
            stock = 0,
            categoryId,
            categorySlug,
            isActive = true,
            status,
            images = [],
            variants = [],
        } = req.body;
        const activeValue = parseBoolean(isActive);
        if (activeValue === null) {
            return res.status(400).json({ success: false, message: "isActive must be true or false." });
        }

        if (typeof name !== "string" || !name.trim()) {
            return res.status(400).json({
                success: false,
                message: "Product name is required.",
            });
        }

        if ((description !== undefined && description !== null && typeof description !== "string") || (brand !== undefined && brand !== null && typeof brand !== "string")) return res.status(400).json({ success: false, message: "Description and brand must be text." });
        if (!Array.isArray(images) || !Array.isArray(variants)) return res.status(400).json({ success: false, message: "Images and variants must be arrays." });
        const validPrice = getValidPrice(price);
        if (validPrice === null) {
            return res.status(400).json({
                success: false,
                message: "A valid product price is required.",
            });
        }

        const validStock = Number(stock);
        if (!Number.isInteger(validStock) || validStock < 0) {
            return res.status(400).json({ success: false, message: "Stock must be a non-negative whole number." });
        }

        const category = await findCategory(categoryId, categorySlug);
        if (!category) {
            return res.status(400).json({
                success: false,
                message: "A valid category is required.",
            });
        }

        let seller;
        if (req.user.role === "ADMIN" && req.body.sellerId) {
            seller = await prisma.seller.findUnique({
                where: { id: req.body.sellerId },
            });
        } else {
            seller = await prisma.seller.findUnique({
                where: { userId: req.user.id },
            });
        }

        if (!seller) {
            return res.status(400).json({
                success: false,
                message: "A valid seller profile is required.",
            });
        }

        const productStatus =
            req.user.role === "ADMIN" && ["PENDING", "APPROVED", "REJECTED"].includes(status)
                ? status
                : "PENDING";

        const product = await prisma.product.create({
            data: {
                name: name.trim(),
                slug: createUniqueProductSlug(name),
                description: description?.trim() || null,
                brand: brand?.trim() || null,
                price: validPrice,
                stock: validStock,
                categoryId: category.id,
                sellerId: seller.id,
                status: productStatus,
                isActive: activeValue,
                image: {
                    create: Array.isArray(images)
                        ? images
                            .filter((image) => image?.url)
                            .map((image, index) => ({
                                url: image.url,
                                position: Number.isInteger(image.position)
                                    ? image.position
                                    : index,
                            }))
                        : [],
                },
                variants: {
                    create: Array.isArray(variants)
                        ? variants
                            .filter((variant) => variant?.name && variant?.value)
                            .map((variant) => ({
                                name: variant.name.trim(),
                                value: variant.value.trim(),
                                price: variant.price === undefined
                                    ? null
                                    : getValidPrice(variant.price),
                            }))
                        : [],
                },
            },
            include: productRelations,
        });

        return res.status(201).json({
            success: true,
            message: "Product created successfully.",
            data: product,
        });
    } catch (error) {
        console.error("Create product error:", error);
        return res.status(500).json({
            success: false,
            message: "Unable to create the product.",
        });
    }
};

export const updateProduct = async (req, res) => {
    try {
        const product = await prisma.product.findUnique({
            where: { id: req.params.id },
            include: { seller: true },
        });

        if (!product) {
            return res.status(404).json({
                success: false,
                message: "Product not found.",
            });
        }

        if (
            req.user.role !== "ADMIN" &&
            product.seller.userId !== req.user.id
        ) {
            return res.status(403).json({
                success: false,
                message: "You cannot update this product.",
            });
        }

        if ((req.body.name !== undefined && typeof req.body.name !== "string") || (req.body.description !== undefined && req.body.description !== null && typeof req.body.description !== "string") || (req.body.brand !== undefined && req.body.brand !== null && typeof req.body.brand !== "string")) return res.status(400).json({ success: false, message: "Name, description, and brand must be text." });
        const data = {};
        if (req.body.name !== undefined) {
            if (typeof req.body.name !== "string" || !req.body.name.trim()) {
                return res.status(400).json({
                    success: false,
                    message: "Product name cannot be empty.",
                });
            }
            data.name = req.body.name.trim();
            data.slug = createUniqueProductSlug(data.name);
        }
        if (req.body.description !== undefined) {
            data.description = req.body.description?.trim() || null;
        }
        if (req.body.brand !== undefined) {
            data.brand = req.body.brand?.trim() || null;
        }
        if (req.body.price !== undefined) {
            const validPrice = getValidPrice(req.body.price);
            if (validPrice === null) {
                return res.status(400).json({
                    success: false,
                    message: "A valid product price is required.",
                });
            }
            data.price = validPrice;
        }
        if (req.body.stock !== undefined) {
            const stock = Number(req.body.stock);
            if (!Number.isInteger(stock) || stock < 0) {
                return res.status(400).json({ success: false, message: "Stock must be a non-negative whole number." });
            }
            data.stock = stock;
        }
        if (req.body.isActive !== undefined) {
            const activeValue = parseBoolean(req.body.isActive);
            if (activeValue === null) {
                return res.status(400).json({ success: false, message: "isActive must be true or false." });
            }
            data.isActive = activeValue;
        }
        if (
            req.user.role === "ADMIN" &&
            ["PENDING", "APPROVED", "REJECTED"].includes(req.body.status)
        ) {
            data.status = req.body.status;
        }
        if (req.body.categoryId !== undefined || req.body.categorySlug !== undefined) {
            const category = await findCategory(
                req.body.categoryId,
                req.body.categorySlug,
            );
            if (!category) {
                return res.status(400).json({
                    success: false,
                    message: "A valid category is required.",
                });
            }
            data.categoryId = category.id;
        }

        if (Array.isArray(req.body.images)) {
            data.image = {
                deleteMany: {},
                create: req.body.images
                    .filter((image) => image?.url)
                    .map((image, index) => ({
                        url: image.url,
                        position: Number.isInteger(image.position)
                            ? image.position
                            : index,
                    })),
            };
        }

        if (Array.isArray(req.body.variants)) {
            data.variants = {
                deleteMany: {},
                create: req.body.variants
                    .filter((variant) => variant?.name && variant?.value)
                    .map((variant) => ({
                        name: variant.name.trim(),
                        value: variant.value.trim(),
                        price: variant.price === undefined
                            ? null
                            : getValidPrice(variant.price),
                    })),
            };
        }

        const updatedProduct = await prisma.product.update({
            where: { id: req.params.id },
            data,
            include: productRelations,
        });

        return res.status(200).json({
            success: true,
            message: "Product updated successfully.",
            data: updatedProduct,
        });
    } catch (error) {
        console.error("Update product error:", error);
        return res.status(500).json({
            success: false,
            message: "Unable to update the product.",
        });
    }
};

export const deleteProduct = async (req, res) => {
    try {
        const product = await prisma.product.findUnique({
            where: { id: req.params.id },
            include: { seller: true, _count: { select: { orderItems: true } } },
        });

        if (!product) {
            return res.status(404).json({
                success: false,
                message: "Product not found.",
            });
        }

        if (
            req.user.role !== "ADMIN" &&
            product.seller.userId !== req.user.id
        ) {
            return res.status(403).json({
                success: false,
                message: "You cannot delete this product.",
            });
        }

        if (product._count.orderItems > 0) {
            await prisma.product.update({ where: { id: req.params.id }, data: { isActive: false } });
        } else {
            await prisma.product.delete({ where: { id: req.params.id } });
        }

        return res.status(200).json({
            success: true,
            message: "Product deleted successfully.",
        });
    } catch (error) {
        console.error("Delete product error:", error);
        return res.status(500).json({
            success: false,
            message: "Unable to delete the product.",
        });
    }
};

export const getProductBySlug = async (req, res) => {
  try {
    const product = await prisma.product.findFirst({ where: { slug: req.params.slug, status: "APPROVED", isActive: true, seller: { is: { status: "APPROVED" } }, category: { isActive: true } }, include: productRelations });
    if (!product) return res.status(404).json({ success: false, message: "Product not found." });
    return res.json({ success: true, data: product });
  } catch (error) { console.error("Get product by slug failed:", error); return res.status(500).json({ success: false, message: "Unable to load the product." }); }
};

export const getFeaturedProducts = async (req, res) => {
  try {
    const limit = Math.min(100, Math.max(1, Number.parseInt(req.query.limit, 10) || 12));
    const products = await prisma.product.findMany({ where: { isFeatured: true, isActive: true, status: "APPROVED", seller: { is: { status: "APPROVED" } }, category: { isActive: true } }, include: productRelations, orderBy: { updatedAt: "desc" }, take: limit });
    return res.json({ success: true, products });
  } catch (error) { console.error("Get featured products failed:", error); return res.status(500).json({ success: false, message: "Unable to load featured products." }); }
};

export const getNewArrivals = async (req, res) => {
  try {
    const limit = Math.min(100, Math.max(1, Number.parseInt(req.query.limit, 10) || 12));
    const products = await prisma.product.findMany({ where: { isActive: true, status: "APPROVED", seller: { is: { status: "APPROVED" } }, category: { isActive: true } }, include: productRelations, orderBy: { createdAt: "desc" }, take: limit });
    return res.json({ success: true, products });
  } catch (error) { console.error("Get new arrivals failed:", error); return res.status(500).json({ success: false, message: "Unable to load new arrivals." }); }
};

export const getTrendingProducts = async (req, res) => {
  try {
    const limit = Math.min(100, Math.max(1, Number.parseInt(req.query.limit, 10) || 12));
    const ranked = await prisma.orderItem.groupBy({ by: ["productId"], where: { order: { status: "DELIVERED" } }, _sum: { quantity: true }, orderBy: { _sum: { quantity: "desc" } }, take: limit });
    if (!ranked.length) return res.json({ success: true, products: [] });
    const found = await prisma.product.findMany({ where: { id: { in: ranked.map((row) => row.productId) }, isActive: true, status: "APPROVED", seller: { is: { status: "APPROVED" } }, category: { isActive: true } }, include: productRelations });
    const byId = new Map(found.map((product) => [product.id, product]));
    return res.json({ success: true, products: ranked.map(({ productId }) => byId.get(productId)).filter(Boolean) });
  } catch (error) { console.error("Get trending products failed:", error); return res.status(500).json({ success: false, message: "Unable to load trending products." }); }
};

export const getRelatedProducts = async (req, res) => {
  try {
    const current = await prisma.product.findFirst({ where: { id: req.params.id, status: "APPROVED", isActive: true, seller: { is: { status: "APPROVED" } }, category: { isActive: true } }, select: { id: true, categoryId: true } });
    if (!current) return res.status(404).json({ success: false, message: "Product not found." });
    const limit = Math.min(50, Math.max(1, Number.parseInt(req.query.limit, 10) || 8));
    const products = await prisma.product.findMany({ where: { id: { not: current.id }, categoryId: current.categoryId, status: "APPROVED", isActive: true, seller: { is: { status: "APPROVED" } } }, include: productRelations, orderBy: { createdAt: "desc" }, take: limit });
    return res.json({ success: true, products });
  } catch (error) { console.error("Get related products failed:", error); return res.status(500).json({ success: false, message: "Unable to load related products." }); }
};

export const getProductAvailability = async (req, res) => {
  try {
    const product = await prisma.product.findFirst({ where: { id: req.params.id, status: "APPROVED", isActive: true, seller: { is: { status: "APPROVED" } }, category: { isActive: true } }, select: { id: true, stock: true } });
    if (!product) return res.status(404).json({ success: false, message: "Product not found." });
    return res.json({ success: true, available: product.stock > 0, stock: product.stock });
  } catch (error) { console.error("Check product availability failed:", error); return res.status(500).json({ success: false, message: "Unable to check availability." }); }
};