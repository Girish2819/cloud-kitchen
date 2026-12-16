import * as authService from "../services/auth.service.js";

import asyncHandler from "../utils/asyncHandler.js";


// Register controller
export const register = asyncHandler(async (req, res) => {
    const { name, email, phone, password } = req.body;

    const result = await authService.register({
        name,
        email,
        phone,
        password,
    });

    res.status(201).json({
        success: true,
        message: "Registration successful",
        data: result,
    });
});


// Login controller
export const login = asyncHandler(async (req, res) => {
    const { email, password } = req.body;

    const result = await authService.login({
        email,
        password,
    });

    res.status(200).json({
        success: true,
        message: "Login successful",
        data: result,
    });
});

// Get currently authenticated user
export const getMe = asyncHandler(async (req, res) => {
    res.status(200).json({
        success: true,
        message: "User profile fetched successfully",
        data: {
            user: req.user,
        },
    });
});