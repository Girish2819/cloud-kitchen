import pool from "../config/db.js";


// Create new order
export const createOrder = async (data, client) => {
    const result = await client.query(
        `
        INSERT INTO orders (
            order_number,
            user_id,
            address_id,
            delivery_address,
            subtotal,
            delivery_fee,
            tax_amount,
            discount_amount,
            total_amount,
            status,
            customer_note
        )
        VALUES (
            $1, $2, $3, $4, $5,
            $6, $7, $8, $9, $10, $11
        )
        RETURNING *
        `,
        [
            data.orderNumber,
            data.userId,
            data.addressId,
            JSON.stringify(data.deliveryAddress),
            data.subtotal,
            data.deliveryFee,
            data.taxAmount,
            data.discountAmount,
            data.totalAmount,
            "pending",
            data.customerNote ?? null,
        ]
    );

    return result.rows[0];
};


// Find order by ID
export const findOrderById = async (
    id,
    client = pool
) => {
    const result = await client.query(
        `
        SELECT *
        FROM orders
        WHERE id = $1
        `,
        [id]
    );

    return result.rows[0] || null;
};


// Find customer-owned order
export const findOrderByUserId = async (
    id,
    userId,
    client = pool
) => {
    const result = await client.query(
        `
        SELECT *
        FROM orders
        WHERE id = $1
        AND user_id = $2
        `,
        [id, userId]
    );

    return result.rows[0] || null;
};


// Find order by order number
export const findOrderByNumber = async (
    orderNumber,
    client = pool
) => {
    const result = await client.query(
        `
        SELECT *
        FROM orders
        WHERE order_number = $1
        `,
        [orderNumber]
    );

    return result.rows[0] || null;
};


// Lock order for status updates
export const lockOrderById = async (
    id,
    client
) => {
    const result = await client.query(
        `
        SELECT *
        FROM orders
        WHERE id = $1
        FOR UPDATE
        `,
        [id]
    );

    return result.rows[0] || null;
};


// Get customer orders
export const findCustomerOrders = async (
    userId,
    {
        page = 1,
        limit = 10,
        status,
    } = {}
) => {
    const values = [userId];
    const conditions = ["user_id = $1"];

    if (status) {
        values.push(status);
        conditions.push(
            `status = $${values.length}`
        );
    }

    const whereClause =
        conditions.join(" AND ");

    const countResult = await pool.query(
        `
        SELECT COUNT(*) AS total
        FROM orders
        WHERE ${whereClause}
        `,
        values
    );

    const total = Number(
        countResult.rows[0].total
    );

    const offset = (page - 1) * limit;

    values.push(limit, offset);

    const result = await pool.query(
        `
        SELECT *
        FROM orders
        WHERE ${whereClause}
        ORDER BY created_at DESC, id DESC
        LIMIT $${values.length - 1}
        OFFSET $${values.length}
        `,
        values
    );

    return {
        orders: result.rows,
        pagination: {
            page,
            limit,
            total,
            totalPages: Math.ceil(total / limit),
        },
    };
};


// Get all orders for admin
export const findAllOrders = async (
    {
        page = 1,
        limit = 10,
        status,
        search,
    } = {}
) => {
    const conditions = [];
    const values = [];

    if (status) {
        values.push(status);

        conditions.push(
            `o.status = $${values.length}`
        );
    }

    if (search) {
        values.push(`%${search}%`);

        const index = values.length;

        conditions.push(`
            (
                o.order_number ILIKE $${index}
                OR u.name ILIKE $${index}
                OR u.email ILIKE $${index}
            )
        `);
    }

    const whereClause = conditions.length
        ? `WHERE ${conditions.join(" AND ")}`
        : "";

    const countResult = await pool.query(
        `
        SELECT COUNT(*) AS total
        FROM orders o
        JOIN users u ON o.user_id = u.id
        ${whereClause}
        `,
        values
    );

    const total = Number(
        countResult.rows[0].total
    );

    const offset = (page - 1) * limit;

    values.push(limit, offset);

    const result = await pool.query(
        `
        SELECT
            o.*,
            u.name AS customer_name,
            u.email AS customer_email,
            u.phone AS customer_phone

        FROM orders o

        JOIN users u
            ON o.user_id = u.id

        ${whereClause}

        ORDER BY o.created_at DESC, o.id DESC

        LIMIT $${values.length - 1}
        OFFSET $${values.length}
        `,
        values
    );

    return {
        orders: result.rows,
        pagination: {
            page,
            limit,
            total,
            totalPages: Math.ceil(total / limit),
        },
    };
};


// Update order status
export const updateOrderStatus = async (
    id,
    status,
    cancellationReason,
    client
) => {
    const result = await client.query(
        `
        UPDATE orders
        SET
            status = $1::varchar(30),

            cancellation_reason =
                CASE
                    WHEN $1::varchar(30) = 'cancelled'
                    THEN $2::text
                    ELSE cancellation_reason
                END,

            delivered_at =
                CASE
                    WHEN $1::varchar(30) = 'delivered'
                    THEN NOW()
                    ELSE delivered_at
                END,

            cancelled_at =
                CASE
                    WHEN $1::varchar(30) = 'cancelled'
                    THEN NOW()
                    ELSE cancelled_at
                END,

            updated_at = NOW()

        WHERE id = $3::bigint

        RETURNING *
        `,
        [
            status,
            cancellationReason ?? null,
            id,
        ]
    );

    return result.rows[0] || null;
};