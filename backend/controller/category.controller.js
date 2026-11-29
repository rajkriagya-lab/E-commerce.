import prisma from "../db.js";

const slugify = (value) => value
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");

const requireAdmin = (req, res) => {
    if (!req.user) {
        res.status(401).json({
            success: false,
            message: "Authentication is required.",
        });
        return false;
    }

    if (req.user.role !== "ADMIN") {
        res.status(403).json({
            success: false,
            message: "Only an admin can manage categories.",
        });
        return false;
    }

    return true;
};

const handleCategoryError = (error, res, action) => {
    if (error?.code === "P2002") {
        return res.status(409).json({
            success: false,
            message: "A category with this name already exists.",
        });
    }

    console.error(`${action} category failed:`, error);
    return res.status(500).json({
        success: false,
        message: `Unable to ${action} category.`,
    });
};

export const createCategory = async (req, res) => {
    if (!requireAdmin(req, res)) return;

    try {
        const name = typeof req.body.name === "string"
            ? req.body.name.trim().replace(/\s+/g, " ")
            : "";

        if (!name) {
            return res.status(400).json({
                success: false,
                message: "Category name is required.",
            });
        }

        const slug = slugify(name);
        if (!slug) {
            return res.status(400).json({
                success: false,
                message: "Category name must contain letters or numbers.",
            });
        }

        const category = await prisma.category.create({
            data: { name, slug },
            include: { _count: { select: { products: true } } },
        });

        return res.status(201).json({
            success: true,
            message: "Category created successfully.",
            category,
        });
    } catch (error) {
        return handleCategoryError(error, res, "create");
    }
};

export const getAllCategories = async (_req, res) => {
    try {
        const categories = await prisma.category.findMany({
            orderBy: { name: "asc" },
            include: { _count: { select: { products: true } } },
        });

        return res.status(200).json({
            success: true,
            totalCategories: categories.length,
            categories,
        });
    } catch (error) {
        console.error("Get categories failed:", error);
        return res.status(500).json({
            success: false,
            message: "Unable to fetch categories.",
        });
    }
};

export const getSellerCategories = async (req, res) => {
    try {
        const { sellerId } = req.params;
        if (!sellerId) {
            return res.status(400).json({
                success: false,
                message: "Seller ID is required.",
            });
        }

        const seller = await prisma.seller.findUnique({
            where: { id: sellerId },
            select: { id: true },
        });
        if (!seller) {
            return res.status(404).json({
                success: false,
                message: "Seller not found.",
            });
        }

        const categories = await prisma.category.findMany({
            where: {
                products: {
                    some: { sellerId },
                },
            },
            orderBy: { name: "asc" },
            include: { _count: { select: { products: true } } },
        });

        return res.status(200).json({
            success: true,
            totalCategories: categories.length,
            categories,
        });
    } catch (error) {
        console.error("Get seller categories failed:", error);
        return res.status(500).json({
            success: false,
            message: "Unable to fetch seller categories.",
        });
    }
};

export const updateCategory = async (req, res) => {
    if (!requireAdmin(req, res)) return;

    try {
        const { id } = req.params;
        const category = await prisma.category.findUnique({ where: { id } });
        if (!category) {
            return res.status(404).json({
                success: false,
                message: "Category not found.",
            });
        }

        const data = {};
        if (req.body.name !== undefined) {
            const name = typeof req.body.name === "string"
                ? req.body.name.trim().replace(/\s+/g, " ")
                : "";
            if (!name) {
                return res.status(400).json({
                    success: false,
                    message: "Category name cannot be empty.",
                });
            }

            const slug = slugify(name);
            if (!slug) {
                return res.status(400).json({
                    success: false,
                    message: "Category name must contain letters or numbers.",
                });
            }

            data.name = name;
            data.slug = slug;
        }

        if (Object.keys(data).length === 0) {
            return res.status(400).json({
                success: false,
                message: "Provide a category name to update.",
            });
        }

        const updatedCategory = await prisma.category.update({
            where: { id },
            data,
            include: { _count: { select: { products: true } } },
        });

        return res.status(200).json({
            success: true,
            message: "Category updated successfully.",
            category: updatedCategory,
        });
    } catch (error) {
        return handleCategoryError(error, res, "update");
    }
};

export const deleteCategory = async (req, res) => {
    if (!requireAdmin(req, res)) return;

    try {
        const { id } = req.params;
        const category = await prisma.category.findUnique({
            where: { id },
            include: { _count: { select: { products: true } } },
        });

        if (!category) {
            return res.status(404).json({
                success: false,
                message: "Category not found.",
            });
        }

        if (category._count.products > 0) {
            return res.status(409).json({
                success: false,
                message: "Cannot delete a category that contains products.",
            });
        }

        await prisma.category.delete({ where: { id } });
        return res.status(200).json({
            success: true,
            message: "Category deleted successfully.",
        });
    } catch (error) {
        return handleCategoryError(error, res, "delete");
    }
};
