import express from "express";
import cors from "cors";
import helmet from "helmet";
import morgan from "morgan";
import cookieParser from "cookie-parser";
import dotenv from "dotenv";

import pool from "./config/db.js";

// Middleware
import { apiLimiter } from "./middleware/rateLimit.middleware.js";
import errorHandler from "./middleware/errorHandler.js";
import notFound from "./middleware/notFound.middleware.js";

// Routes
import authRoutes from "./routes/auth.routes.js";
import categoryRoutes from "./routes/category.routes.js";
import menuRoutes from "./routes/menu.routes.js";
import addressRoutes from "./routes/address.routes.js";
import cartRoutes from "./routes/cart.routes.js";
import orderRoutes from "./routes/order.routes.js";
import paymentRoutes from "./routes/payment.routes.js";
import dashboardRoutes from "./routes/dashboard.routes.js";

dotenv.config();

const app = express();

// Security middleware
app.disable("x-powered-by");

app.use(helmet());

// CORS configuration
app.use(
    cors({
        origin: process.env.CLIENT_URL,
        credentials: true,
    })
);

// Request logging
if (process.env.NODE_ENV === "development") {
    app.use(morgan("dev"));
}

// Root route
app.get("/", (req, res) => {
    res.status(200).json({
        success: true,
        message: "Cloud Kitchen API is running",
    });
});

// Application health check
app.get("/api/health", (req, res) => {
    res.status(200).json({
        success: true,
        status: "healthy",
        uptime: process.uptime(),
        timestamp: new Date().toISOString(),
    });
});

// Global API rate limiter
app.use("/api", apiLimiter);

// Body parser middleware
app.use(
    express.json({
        limit: "1mb",
    })
);

app.use(
    express.urlencoded({
        extended: true,
        limit: "1mb",
    })
);

// Cookie parser
app.use(cookieParser());

// Database health check
app.get("/api/health/db", async (req, res) => {
    try {
        await pool.query("SELECT 1");

        res.status(200).json({
            success: true,
            message: "Database is connected",
        });

    } catch (error) {
        console.error(
            "Database health check failed:",
            error.message
        );

        res.status(503).json({
            success: false,
            message: "Database connection failed",
        });
    }
});

// Application API routes
app.use("/api/auth", authRoutes);
app.use("/api/categories", categoryRoutes);
app.use("/api/menu", menuRoutes);
app.use("/api/addresses", addressRoutes);
app.use("/api/cart", cartRoutes);
app.use("/api/orders", orderRoutes);
app.use("/api/payments", paymentRoutes);
app.use("/api/dashboard", dashboardRoutes);

// Undefined routes
app.use(notFound);

// Global error handler
app.use(errorHandler);

export default app;