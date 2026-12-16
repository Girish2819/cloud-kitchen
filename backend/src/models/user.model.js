import pool from "../config/db.js";

// Create a customer account
export const createUser = async ({
    name,
    email,
    phone,
    passwordHash,
}) => {
    const query = `
        INSERT INTO users (
            name,
            email,
            phone,
            password_hash
        )
        VALUES ($1, $2, $3, $4)
        RETURNING
            id,
            name,
            email,
            phone,
            role,
            is_active,
            created_at
    `;

    const values = [
        name,
        email,
        phone || null,
        passwordHash,
    ];

    const result = await pool.query(query, values);

    return result.rows[0];
};


// Find user by email
export const findUserByEmail = async (email) => {
    const result = await pool.query(
        "SELECT * FROM users WHERE email = $1",
        [email]
    );

    return result.rows[0] || null;
};


// Find user by phone
export const findUserByPhone = async (phone) => {
    const result = await pool.query(
        "SELECT id, phone FROM users WHERE phone = $1",
        [phone]
    );

    return result.rows[0] || null;
};


// Find user by ID
export const findUserById = async (id) => {
    const query = `
        SELECT
            id,
            name,
            email,
            phone,
            role,
            is_active,
            created_at,
            updated_at
        FROM users
        WHERE id = $1
    `;

    const result = await pool.query(query, [id]);

    return result.rows[0] || null;
};