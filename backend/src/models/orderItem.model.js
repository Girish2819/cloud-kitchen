import pool from "../config/db.js";


// Create order item
export const createOrderItem = async (
    orderId,
    item,
    client
) => {
    const result = await client.query(
        `
        INSERT INTO order_items (
            order_id,
            menu_item_id,
            item_name,
            unit_price,
            quantity
        )
        VALUES ($1, $2, $3, $4, $5)

        RETURNING *
        `,
        [
            orderId,
            item.menu_item_id,
            item.name,
            item.selling_price,
            item.quantity,
        ]
    );

    return result.rows[0];
};


// Create multiple order items
export const createOrderItems = async (
    orderId,
    items,
    client
) => {
    const orderItems = [];

    for (const item of items) {
        const orderItem = await createOrderItem(
            orderId,
            item,
            client
        );

        orderItems.push(orderItem);
    }

    return orderItems;
};


// Retrieve all items belonging to an order
export const findOrderItems = async (
    orderId,
    client = pool
) => {
    const result = await client.query(
        `
        SELECT *
        FROM order_items
        WHERE order_id = $1
        ORDER BY id ASC
        `,
        [orderId]
    );

    return result.rows;
};