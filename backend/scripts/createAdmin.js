import bcrypt from "bcryptjs";
import dotenv from "dotenv";
import pool from "../src/config/db.js";

dotenv.config();

const createAdmin = async () => {
    try {
        const name = process.env.ADMIN_NAME;
        const email = process.env.ADMIN_EMAIL
            ?.trim()
            .toLowerCase();

        const password = process.env.ADMIN_PASSWORD;

        // Validate credentials
        if (!name || !email || !password) {
            throw new Error(
                "Admin credentials are missing"
            );
        }

        if (
            password.length < 12 ||
            Buffer.byteLength(password, "utf8") > 72
        ) {
            throw new Error(
                "Admin password must be at least 12 characters and at most 72 bytes"
            );
        }

        // Check existing account
        const existingUser = await pool.query(
            "SELECT id, role FROM users WHERE email = $1",
            [email]
        );

        if (existingUser.rows.length > 0) {
            console.log(
                "An account with this email already exists."
            );
            return;
        }

        // Hash admin password
        const passwordHash = await bcrypt.hash(
            password,
            12
        );

        // Insert administrator
        const result = await pool.query(
            `
            INSERT INTO users (
                name,
                email,
                password_hash,
                role
            )
            VALUES ($1, $2, $3, $4)
            RETURNING id, name, email, role, created_at
            `,
            [name, email, passwordHash, "admin"]
        );

        console.log("Admin created successfully!");
        console.table(result.rows);

    } catch (error) {
        console.error(
            "Admin creation failed:",
            error.message
        );

        process.exitCode = 1;

    } finally {
        await pool.end();
    }
};

createAdmin();