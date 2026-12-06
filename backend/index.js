import express from "express";
import cors from "cors";
import helmet from "helmet";
import dotenv from "dotenv";
import http from "http";
import cookieParser from "cookie-parser";

import authRoutes from "./routes/auth.Routes.js";
import productRoutes from "./routes/product.Routes.js";
import categoryRoutes from "./routes/category.routes.js";
import userRoutes from "./routes/user.routes.js";
import AddressRoutes from "./routes/address.routes.js"
import cartRoutes from "./routes/cart.routes.js";
import orderRoutes from "./routes/order.routes.js";
import sellerRoutes from "./routes/seller.routes.js";
import connectCloudinary from "./config/cloudinary.js";

dotenv.config();
connectCloudinary();

// APP

const app = express();
const httpServer = http.createServer(app);

// MIDDLEWARE

app.use(
    cors({
        origin: process.env.FRONTEND_URL || "http://localhost:5173",
        credentials: true,
    })
);

app.use(helmet());

app.use(express.json({ limit: "1mb" }));

app.use(express.urlencoded({ extended: true, limit: "1mb" }));

app.use(cookieParser());

// API ENDPOINT
app.use("/api/auth", authRoutes);
app.use("/api/products", productRoutes);
app.use("/api/categories", categoryRoutes);
app.use("/api/users", userRoutes);
app.use("/api/address", AddressRoutes)
app.use("/api/cart", cartRoutes);
app.use("/api/orders", orderRoutes);
app.use("/api/sellers", sellerRoutes);

// HEALTH CHECK
app.get("/", (req, res) => {
    res.status(200).json({
        success: true,
        message: "E-commers API is running",
    });
});

app.use((req, res) => {
    res.status(404).json({ success: false, message: "API route not found." });
});

app.use((error, _req, res, next) => {
    if (res.headersSent) return next(error);
    const status = error.status === 413 ? 413 : error.status === 400 ? 400 : 500;
    if (status === 500) console.error("Unhandled request error:", error);
    return res.status(status).json({
        success: false,
        message: status === 413 ? "Request body is too large." : status === 400 ? "Invalid request body." : "Internal server error.",
    });
});

// SERVER

const PORT = process.env.PORT || 5000;

httpServer.listen(PORT, () => {
    console.log("E-commers BACKEND STARTED")
});
