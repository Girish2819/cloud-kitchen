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

const router = express.Router();


// Public routes
router.post(
    "/register",
    registerValidator,
    validate,
    register
);

router.post(
    "/login",
    loginValidator,
    validate,
    login
);


// Protected route
router.get(
    "/me",
    authenticate,
    getMe
);


// Admin-only test route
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