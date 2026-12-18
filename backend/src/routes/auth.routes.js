import express from "express";

import {
    register,
    login,
    getMe,
} from "../controllers/auth.controller.js";

import {
    registerValidator,
    loginValidator,
} from "../validators/auth.validator.js";

import validate from "../middleware/validate.middleware.js";
import authenticate from "../middleware/auth.middleware.js";
import authorize from "../middleware/role.middleware.js";

import {
    loginLimiter,
    registerLimiter,
} from "../middleware/rateLimit.middleware.js";


const router = express.Router();

router.use((req, res, next) => {
    res.set("Cache-Control", "no-store");
    next();
});

// ===============================
// PUBLIC ROUTES
// ===============================

router.post(
    "/register",
    registerLimiter,
    registerValidator,
    validate,
    register
);


router.post(
    "/login",
    loginLimiter,
    loginValidator,
    validate,
    login
);


// ===============================
// PROTECTED ROUTES
// ===============================

router.get(
    "/me",
    authenticate,
    getMe
);


// ===============================
// ADMIN-ONLY TEST ROUTE
// ===============================

router.get(
    "/admin/test",
    authenticate,
    authorize("admin"),
    (req, res) => {

        res.status(200).json({
            success: true,
            message: "Welcome to the admin area",
            data: {
                user: req.user,
            },
        });

    }
);


export default router;
