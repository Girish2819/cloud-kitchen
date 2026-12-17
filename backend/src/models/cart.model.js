import pool from "../config/db.js";


// Execute cart operations inside a transaction
export const withCartTransaction = async (
    userId,
    callback
) => {
    const client = await pool.connect();

    try {
        await client.query("BEGIN");

        // Lock user row to serialize cart operations
        await client.query(
            `
            SELECT id
            FROM users
            WHERE id = $1
            FOR UPDATE
            `,
            [userId]
        );

        const result = await callback(client);

        await client.query("COMMIT");

        return result;

    } catch (error) {
        await client.query("ROLLBACK");
        throw error;

    } finally {
        client.release();
    }
};


// Find cart belonging to a customer
export const findCartByUserId = async (
    userId,
    client = pool
) => {
    const result = await client.query(
        `
        SELECT *
        FROM carts
        WHERE user_id = $1
        `,
        [userId]
    );

    return result.rows[0] || null;
};


// Create a cart if it does not exist
export const getOrCreateCart = async (
    userId,
    client = pool
) => {
    await client.query(
        `
        INSERT INTO carts (user_id)
        VALUES ($1)
        ON CONFLICT (user_id) DO NOTHING
        `,
        [userId]
    );

    return findCartByUserId(userId, client);
};


// Update cart timestamp
export const touchCart = async (
    cartId,
    client = pool
) => {
    const result = await client.query(
        `
        UPDATE carts
        SET updated_at = NOW()
        WHERE id = $1
        RETURNING *
        `,
        [cartId]
    );

    return result.rows[0] || null;
};


// Clear all items from customer's cart
export const clearCart = async (userId) => {
    return withCartTransaction(
        userId,
        async (client) => {
            const cart = await findCartByUserId(
                userId,
                client
            );

            if (!cart) {
                return 0;
            }

            const result = await client.query(
                `
                DELETE FROM cart_items
                WHERE cart_id = $1
                `,
                [cart.id]
            );

            await touchCart(cart.id, client);

            return result.rowCount;
        }
    );
};