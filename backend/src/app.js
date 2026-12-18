import express from "express";
import cors from "cors";
import helmet from "helmet";
import cookieParser from "cookie-parser";

import env from "./config/env.js";
import pool from "./config/db.js";

// Middleware
import requestId from "./middleware/requestId.middleware.js";
import requestLogger from "./middleware/requestLogger.middleware.js";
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

const app = express();

// Request tracking
app.use(requestId);
app.use(requestLogger);

// Security middleware
app.disable("x-powered-by");
app.set("trust proxy", env.TRUST_PROXY_HOPS);

app.use(helmet());

// CORS configuration
app.use((req, res, next) => {
    res.vary("Origin");
    next();
});

app.use(
    cors({
        origin: (origin, callback) => callback(null, origin === env.CLIENT_URL),
        credentials: true,
        exposedHeaders: ["X-Request-ID"],
    })
);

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
app.use(express.json({ limit: "1mb" }));

app.use(
    express.urlencoded({
        extended: true,
        limit: "1mb",
    })
);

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

        console.error(JSON.stringify({
            timestamp: new Date().toISOString(),
            level: "error",
            event: "database_health_check_failed",
            requestId: req.requestId,
            errorCode: error.code,
        }));

        res.status(503).json({
            success: false,
            message: "Database connection failed",
            requestId: req.requestId,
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
