import jwt from "jsonwebtoken";
import prisma from "../db.js";

export const protect = async (req, res, next) => {
    try {
        const cookiesToken = req.cookies?.token;
        const authorization = req.headers.authorization;
        const bearerToken = authorization?.startsWith("Bearer ")
            ? authorization.slice(7)
            : null;
        const token = cookiesToken || bearerToken;

        if (!token) {
            return res.status(401).json({
                success: false,
                message: "Not authorized"
            });
        }

        const decoded = jwt.verify(token, process.env.JWT_SECRET);

        const user = await prisma.user.findUnique({
            where: {
                id: decoded.id,
            },
        });

        if (!user || user.deletedAt || user.status !== "ACTIVE") {
            return res.status(401).json({
                success: false,
                message: "User not found",
            })
        }

        req.user = user;

        next();
    } catch (error) {
        console.log("Auth middleware error:", error);
        return res.status(401).json({
            success: false,
            message: "Invalid token",
        });
    }
};