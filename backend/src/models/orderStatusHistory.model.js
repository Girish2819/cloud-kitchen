import pool from "../config/db.js";


// Record order status change
export const createStatusHistory = async (
    data,
    client
) => {
    const result = await client.query(
        `
        INSERT INTO order_status_history (
            order_id,
            changed_by,
            old_status,
            new_status,
            note
        )
        VALUES ($1, $2, $3, $4, $5)

        RETURNING *
        `,
        [
            data.orderId,
            data.changedBy ?? null,
            data.oldStatus ?? null,
            data.newStatus,
            data.note ?? null,
        ]
    );

    return result.rows[0];
};


// Retrieve complete order status history
export const findOrderStatusHistory = async (
    orderId,
    client = pool
) => {
    const result = await client.query(
        `
        SELECT
            osh.*,
            u.name AS changed_by_name,
            u.role AS changed_by_role

        FROM order_status_history osh

        LEFT JOIN users u
            ON osh.changed_by = u.id

        WHERE osh.order_id = $1

        ORDER BY osh.created_at ASC, osh.id ASC
        `,
        [orderId]
    );

    return result.rows;
};