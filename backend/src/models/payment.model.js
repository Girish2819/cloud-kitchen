import pool from "../config/db.js";


// 1. Create initial payment record
export const createPayment = async (
    data,
    client
) => {
    const result = await client.query(
        `
        INSERT INTO payments (
            order_id,
            payment_method,
            payment_status,
            amount,
            currency
        )
        VALUES ($1, $2, $3, $4, $5)

        RETURNING *
        `,
        [
            data.orderId,
            data.paymentMethod,
            "pending",
            data.amount,
            "INR",
        ]
    );

    return result.rows[0];
};


// 2. Find payment by ID
export const findPaymentById = async (
    id,
    client = pool
) => {
    const result = await client.query(
        `
        SELECT *
        FROM payments
        WHERE id = $1
        `,
        [id]
    );

    return result.rows[0] || null;
};


// 3. Retrieve payment records for an order
export const findPaymentsByOrderId = async (
    orderId,
    client = pool
) => {
    const result = await client.query(
        `
        SELECT *
        FROM payments
        WHERE order_id = $1
        ORDER BY created_at DESC, id DESC
        `,
        [orderId]
    );

    return result.rows;
};


// 4. Mark pending payments as failed
export const failPendingPayments = async (
    orderId,
    reason,
    client
) => {
    const result = await client.query(
        `
        UPDATE payments
        SET
            payment_status = 'failed',
            failure_reason = $1,
            updated_at = NOW()

        WHERE order_id = $2
        AND payment_status = 'pending'

        RETURNING *
        `,
        [reason, orderId]
    );

    return result.rows;
};


// 5. Lock COD payment record for safe updates
export const lockPaymentByOrderId = async (
    orderId,
    client
) => {
    const result = await client.query(
        `
        SELECT *
        FROM payments
        WHERE order_id = $1
        AND payment_method = 'cod'
        ORDER BY id DESC
        LIMIT 1
        FOR UPDATE
        `,
        [orderId]
    );

    return result.rows[0] || null;
};


// 6. Mark COD payment as paid
export const markPaymentAsPaid = async (
    paymentId,
    client
) => {
    const result = await client.query(
        `
        UPDATE payments
        SET
            payment_status = 'paid',
            paid_at = NOW(),
            failure_reason = NULL,
            updated_at = NOW()

        WHERE id = $1
        AND payment_method = 'cod'
        AND payment_status = 'pending'

        RETURNING *
        `,
        [paymentId]
    );

    return result.rows[0] || null;
};


// 7. Retrieve customer payment details
export const findCustomerPaymentById = async (
    paymentId,
    userId
) => {
    const result = await pool.query(
        `
        SELECT
            p.*,
            o.order_number,
            o.status AS order_status

        FROM payments p

        INNER JOIN orders o
            ON p.order_id = o.id

        WHERE p.id = $1
        AND o.user_id = $2
        `,
        [paymentId, userId]
    );

    return result.rows[0] || null;
};


// 8. Retrieve customer payment history
export const findCustomerPayments = async (
    userId
) => {
    const result = await pool.query(
        `
        SELECT
            p.*,
            o.order_number,
            o.status AS order_status

        FROM payments p

        INNER JOIN orders o
            ON p.order_id = o.id

        WHERE o.user_id = $1

        ORDER BY p.created_at DESC, p.id DESC
        `,
        [userId]
    );

    return result.rows;
};

export async function findAllPayments({
    page = 1,
    limit = 10,
    status,
    paymentMethod,
    search,
} = {}) {

    const conditions = [];
    const values = [];

    // Payment status filter

    if (status) {

        values.push(status);

        conditions.push(
            `p.payment_status = $${values.length}`
        );

    }

    // Payment method filter

    if (paymentMethod) {

        values.push(paymentMethod);

        conditions.push(
            `p.payment_method = $${values.length}`
        );

    }

    // Search payments

    if (search?.trim()) {

        values.push(`%${search.trim()}%`);

        const index = values.length;

        conditions.push(`
            (
                p.id::text ILIKE $${index}
                OR o.id::text ILIKE $${index}
                OR o.order_number ILIKE $${index}
                OR u.name ILIKE $${index}
                OR u.email ILIKE $${index}
                OR p.transaction_id ILIKE $${index}
            )
        `);

    }

    const whereClause = conditions.length
        ? `WHERE ${conditions.join(" AND ")}`
        : "";

    const baseQuery = `
        FROM payments p

        INNER JOIN orders o
            ON p.order_id = o.id

        INNER JOIN users u
            ON o.user_id = u.id

        ${whereClause}
    `;

    // Count matching payments

    const countResult = await pool.query(
        `
        SELECT COUNT(*) AS total

        ${baseQuery}
        `,
        values
    );

    const total = Number(
        countResult.rows[0].total
    );

    const offset = (page - 1) * limit;

    const queryValues = [
        ...values,
        limit,
        offset,
    ];

    // Fetch paginated payment records

    const result = await pool.query(
        `
        SELECT
            p.*,

            o.order_number,
            o.status AS order_status,
            o.total_amount AS order_total_amount,

            u.id AS customer_id,
            u.name AS customer_name,
            u.email AS customer_email,
            u.phone AS customer_phone

        ${baseQuery}

        ORDER BY
            p.created_at DESC,
            p.id DESC

        LIMIT $${values.length + 1}

        OFFSET $${values.length + 2}
        `,
        queryValues
    );

    return {

        payments: result.rows,

        pagination: {
            page,
            limit,
            total,
            totalPages: Math.ceil(total / limit),
        },

    };
}