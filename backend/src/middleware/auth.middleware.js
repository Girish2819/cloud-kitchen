import jwt from "jsonwebtoken";

import { findUserById } from "../models/user.model.js";
import AppError from "../utils/AppError.js";
import asyncHandler from "../utils/asyncHandler.js";
import env from "../config/env.js";
const authenticate = asyncHandler(async (req, res, next) => {
    res.set("Cache-Control", "no-store");
    const authHeader = req.headers.authorization;

    // Check authorization header
    if (!authHeader || !authHeader.startsWith("Bearer ")) {
        throw new AppError(
            "Authentication required",
            401
        );
    }

    // Extract JWT
    const token = authHeader.split(" ")[1];

    if (!token) {
        throw new AppError("Token is missing", 401);
    }

    let decoded;

    // Verify JWT
    try {
        decoded = jwt.verify(
            token,
            env.JWT_SECRET,
            {
                algorithms: ["HS256"],
            }
        );
    } catch (error) {
        if (error.name === "TokenExpiredError") {
            throw new AppError(
                "Token has expired. Please login again",
                401
            );
        }

        throw new AppError("Invalid token", 401);
    }

    // Validate user ID
    if (
        typeof decoded.sub !== "string" ||
        !/^[1-9]\d{0,18}$/.test(decoded.sub) ||
        BigInt(decoded.sub) > 9223372036854775807n
    ) {
        throw new AppError("Invalid token payload", 401);
    }

    // Fetch current user from PostgreSQL
    const user = await findUserById(decoded.sub);

    if (!user) {
        throw new AppError("User not found", 401);
    }

    if (!user.is_active) {
        throw new AppError("Account is disabled", 403);
    }

    // Attach authenticated user to request
    req.user = user;

    next();
});

export default authenticate;
