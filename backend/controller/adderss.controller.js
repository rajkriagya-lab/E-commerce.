import { prisma } from "../db.js";

export const createAddress = async (req, res) => {
    try {
        const {
            fullName,
            phone,
            street,
            city,
            state,
            postalCode,
            country,
            isDefault,
        } = req.body;

        if ([fullName, phone, street, city].some((value) => typeof value !== "string" || !value.trim())) {
            return res.status(400).json({
                success: false,
                message: "Full name, phone, street and city are required.",
            });
        }
        for (const field of ["state", "postalCode", "country"]) {
            if (req.body[field] !== undefined && typeof req.body[field] !== "string") {
                return res.status(400).json({ success: false, message: `${field} must be text.` });
            }
        }
        if (country !== undefined && typeof country !== "string") {
            return res.status(400).json({ success: false, message: "Country must be text." });
        }
        if (isDefault !== undefined && ![true, false, "true", "false"].includes(isDefault)) {
            return res.status(400).json({ success: false, message: "isDefault must be true or false." });
        }

        const makeDefault = isDefault === true || isDefault === "true" || await prisma.address.count({ where: { userId: req.user.id } }) === 0;
        const address = await prisma.$transaction(async (tx) => {
            if (makeDefault) await tx.address.updateMany({ where: { userId: req.user.id }, data: { isDefault: false } });
            return tx.address.create({
                data: {
                    userId: req.user.id,
                    fullName: fullName.trim(),
                    phone: phone.trim(),
                    street: street.trim(),
                    city: city.trim(),
                    state: state?.trim() || null,
                    postalCode: postalCode?.trim() || null,
                    country: country?.trim() || "Nepal",
                    isDefault: makeDefault,
                },
            });
        });

        return res.status(201).json({
            success: true,
            message: "Address created successfully.",
            address,
        });
    } catch (error) {
        console.log("error", error);
        return res.status(500).json({
            success: false,
            message: error.message,
        });
    }
};

export const getAddress = async (req, res) => {
    try {
        const addresses = await prisma.address.findMany({
            where: { userId: req.user.id },
            orderBy: { createdAt: "desc" },
        });

        return res.status(200).json({
            success: true,
            totalAddresses: addresses.length,
            addresses,
        });
    } catch (error) {
        console.log("error", error);
        return res.status(500).json({
            success: false,
            message: error.message,
        });
    }
};

export const updateAddress = async (req, res) => {
    try {
        const { id } = req.params;

        const address = await prisma.address.findUnique({
            where: { id },
        });

        if (!address) {
            return res.status(404).json({
                success: false,
                message: "Address not found.",
            });
        }

        if (address.userId !== req.user.id) {
            return res.status(403).json({
                success: false,
                message: "You are not authorized to update this address.",
            });
        }

        const {
            fullName,
            phone,
            street,
            city,
            state,
            postalCode,
            country,
            isDefault,
        } = req.body;

        for (const field of ["fullName", "phone", "street", "city", "state", "postalCode", "country"]) {
            if (req.body[field] !== undefined && typeof req.body[field] !== "string") {
                return res.status(400).json({ success: false, message: `${field} must be text.` });
            }
        }
        if (isDefault !== undefined && ![true, false, "true", "false"].includes(isDefault)) {
            return res.status(400).json({ success: false, message: "isDefault must be true or false." });
        }

        const data = {};
        for (const field of ["fullName", "phone", "street", "city", "state", "postalCode", "country"]) {
            if (req.body[field] !== undefined) data[field] = typeof req.body[field] === "string" ? req.body[field].trim() : req.body[field];
        }
        if (isDefault !== undefined) data.isDefault = isDefault === true || isDefault === "true";
        if (Object.keys(data).length === 0) {
            return res.status(400).json({ success: false, message: "Provide address fields to update." });
        }
        if (["fullName", "phone", "street", "city"].some((field) => data[field] !== undefined && !data[field])) {
            return res.status(400).json({ success: false, message: "Name, phone, street and city cannot be empty." });
        }
        const updatedAddress = await prisma.$transaction(async (tx) => {
            if (data.isDefault === true) await tx.address.updateMany({ where: { userId: req.user.id }, data: { isDefault: false } });
            return tx.address.update({ where: { id }, data });
        });

        return res.status(200).json({
            success: true,
            message: "Address updated successfully.",
            address: updatedAddress,
        });
    } catch (error) {
        console.log("error", error);
        return res.status(500).json({
            success: false,
            message: error.message,
        });
    }
};

export const deleteAddress = async (req, res) => {
    try {
        const { id } = req.params;

        const address = await prisma.address.findUnique({
            where: { id },
        });

        if (!address) {
            return res.status(404).json({
                success: false,
                message: "Address not found.",
            });
        }

        if (address.userId !== req.user.id) {
            return res.status(403).json({
                success: false,
                message: "You are not authorized to delete this address.",
            });
        }

        await prisma.$transaction(async (tx) => {
            const replacement = address.isDefault
                ? await tx.address.findFirst({ where: { userId: req.user.id, NOT: { id } }, orderBy: { createdAt: "desc" } })
                : null;
            await tx.address.delete({ where: { id } });
            if (replacement) await tx.address.update({ where: { id: replacement.id }, data: { isDefault: true } });
        });

        return res.status(200).json({
            success: true,
            message: "Address Deleted successfully.",
        });
    } catch (error) {
        console.log("error", error);
        return res.status(500).json({
            success: false,
            message: error.message,
        });
    }
};

export const setDefaultAddress = async (req, res) => {
    try {
        const { id } = req.params;

        const address = await prisma.address.findUnique({
            where: { id },
        });

        if (!address) {
            return res.status(404).json({
                success: false,
                message: "Address not found.",
            });
        }

        if (address.userId !== req.user.id) {
            return res.status(403).json({
                success: false,
                message: "You are not authorized to update this address.",
            });
        }

        const updatedAddress = await prisma.$transaction(async (tx) => {
            await tx.address.updateMany({ where: { userId: req.user.id }, data: { isDefault: false } });
            return tx.address.update({ where: { id }, data: { isDefault: true } });
        });

        return res.status(200).json({
            success: true,
            message: "Default address updated successfully.",
            address: updatedAddress,
        });
    } catch (error) {
        console.log("error", error);
        return res.status(500).json({
            success: false,
            message: error.message,
        });
    }
};
