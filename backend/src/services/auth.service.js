import bcrypt from "bcryptjs";

import {
    createUser,
    findUserByEmail,
    findUserByPhone,
} from "../models/user.model.js";

import AppError from "../utils/AppError.js";
import generateToken from "../utils/generateToken.js";


// Register customer
export const register = async ({
    name,
    email,
    phone,
    password,
}) => {
    // Check existing email
    const existingUser = await findUserByEmail(email);

    if (existingUser) {
        throw new AppError("Email already registered", 409);
    }

    // Check existing phone
    if (phone) {
        const existingPhone = await findUserByPhone(phone);

        if (existingPhone) {
            throw new AppError(
                "Phone number already registered",
                409
            );
        }
    }

    // Hash password
    const passwordHash = await bcrypt.hash(password, 12);

    // Create user
    let user;

    try {
        user = await createUser({
            name,
            email,
            phone,
            passwordHash,
        });
    } catch (error) {
        if (error.code === "23505") {
            throw new AppError(
                "Email or phone already registered",
                409
            );
        }

        throw error;
    }

    // Generate JWT
    const token = generateToken(user.id);

    return {
        user,
        token,
    };
};


// Login customer or admin
export const login = async ({ email, password }) => {
    const user = await findUserByEmail(email);

    if (!user) {
        throw new AppError("Invalid email or password", 401);
    }

    // Compare password
    const isPasswordValid = await bcrypt.compare(
        password,
        user.password_hash
    );

    if (!isPasswordValid) {
        throw new AppError("Invalid email or password", 401);
    }

    // Check account status
    if (!user.is_active) {
        throw new AppError("Account is disabled", 403);
    }

    // Generate JWT
    const token = generateToken(user.id);

    // Remove password hash
    const { password_hash, ...safeUser } = user;

    return {
        user: safeUser,
        token,
    };
};