import pool from "../config/db.js";


// 1. Order statistics
export const getOrderStats = async () => {

    const result = await pool.query(`
        SELECT
            COUNT(*)::int AS total_orders,

            COUNT(*) FILTER (
                WHERE status = 'pending'
            )::int AS pending_orders,

            COUNT(*) FILTER (
                WHERE status = 'confirmed'
            )::int AS confirmed_orders,

            COUNT(*) FILTER (
                WHERE status = 'preparing'
            )::int AS preparing_orders,

            COUNT(*) FILTER (
                WHERE status = 'ready'
            )::int AS ready_orders,

            COUNT(*) FILTER (
                WHERE status = 'out_for_delivery'
            )::int AS out_for_delivery_orders,

            COUNT(*) FILTER (
                WHERE status = 'delivered'
            )::int AS delivered_orders,

            COUNT(*) FILTER (
                WHERE status = 'cancelled'
            )::int AS cancelled_orders

        FROM orders
    `);

    return result.rows[0];

};


// 2. Payment and revenue statistics
export const getRevenueStats = async () => {

    const result = await pool.query(`
        SELECT
            COALESCE(
                SUM(amount - refunded_amount)
                FILTER (
                    WHERE payment_status IN (
                        'paid',
                        'partially_refunded',
                        'refunded'
                    )
                ), 0
            )::numeric(18,2) AS total_revenue,

            COALESCE(
                SUM(amount)
                FILTER (
                    WHERE payment_status = 'pending'
                ), 0
            )::numeric(18,2) AS pending_amount,

            COALESCE(
                SUM(refunded_amount), 0
            )::numeric(18,2) AS total_refunds,

            COUNT(*) FILTER (
                WHERE payment_status = 'paid'
            )::int AS paid_payments,

            COUNT(*) FILTER (
                WHERE payment_status = 'pending'
            )::int AS pending_payments,

            COUNT(*) FILTER (
                WHERE payment_status = 'failed'
            )::int AS failed_payments

        FROM payments
        WHERE currency = 'INR'
    `);

    return result.rows[0];

};


// 3. Customer statistics
export const getCustomerStats = async () => {

    const result = await pool.query(`
        SELECT
            COUNT(*)::int AS total_customers,

            COUNT(*) FILTER (
                WHERE is_active = true
            )::int AS active_customers,

            COUNT(*) FILTER (
                WHERE is_active = false
            )::int AS inactive_customers,

            COUNT(*) FILTER (
                WHERE created_at >= NOW() - INTERVAL '30 days'
            )::int AS new_customers_last_30_days

        FROM users
        WHERE role = 'customer'
    `);

    return result.rows[0];

};


// 4. Menu statistics
export const getMenuStats = async () => {

    const result = await pool.query(`
        SELECT
            COUNT(*)::int AS total_menu_items,

            COUNT(*) FILTER (
                WHERE m.is_available = true
                AND c.is_active = true
            )::int AS available_items,

            COUNT(*) FILTER (
                WHERE m.is_available = false
                OR c.is_active = false
            )::int AS unavailable_items,

            COUNT(*) FILTER (
                WHERE m.is_veg = true
            )::int AS vegetarian_items,

            COUNT(*) FILTER (
                WHERE m.is_veg = false
            )::int AS non_vegetarian_items

        FROM menu_items m

        INNER JOIN categories c
            ON m.category_id = c.id
    `);

    return result.rows[0];

};


// 5. Category statistics
export const getCategoryStats = async () => {

    const result = await pool.query(`
        SELECT
            COUNT(*)::int AS total_categories,

            COUNT(*) FILTER (
                WHERE is_active = true
            )::int AS active_categories,

            COUNT(*) FILTER (
                WHERE is_active = false
            )::int AS inactive_categories

        FROM categories
    `);

    return result.rows[0];

};


// 6. Recent orders
export const getRecentOrders = async (
    limit = 10
) => {

    const result = await pool.query(
        `
        SELECT
            o.id,
            o.order_number,
            o.status,
            o.total_amount,
            o.created_at,

            u.name AS customer_name,
            u.email AS customer_email

        FROM orders o

        INNER JOIN users u
            ON o.user_id = u.id

        ORDER BY o.created_at DESC, o.id DESC

        LIMIT $1
        `,
        [limit]
    );

    return result.rows;

};


// 7. Best-selling food items
export const getPopularItems = async (
    limit = 5
) => {

    const result = await pool.query(
        `
        SELECT
            oi.menu_item_id,
            oi.item_name,

            SUM(oi.quantity)::int
                AS total_quantity_sold,

            COUNT(DISTINCT oi.order_id)::int
                AS total_orders,

            SUM(oi.total_price)::numeric(18,2)
                AS item_sales

        FROM order_items oi

        INNER JOIN orders o
            ON oi.order_id = o.id

        WHERE o.status = 'delivered'

        GROUP BY
            oi.menu_item_id,
            oi.item_name

        ORDER BY
            total_quantity_sold DESC,
            item_sales DESC,
            oi.item_name ASC

        LIMIT $1
        `,
        [limit]
    );

    return result.rows;

};


// 8. Daily collected payments
export const getDailySales = async (
    days = 7
) => {

    const result = await pool.query(
        `
        WITH dates AS (

            SELECT generate_series(
                (NOW() AT TIME ZONE 'Asia/Kolkata')::date
                    - ($1::int - 1),

                (NOW() AT TIME ZONE 'Asia/Kolkata')::date,

                INTERVAL '1 day'
            )::date AS sales_date

        )

        SELECT
            TO_CHAR(
                d.sales_date,
                'YYYY-MM-DD'
            ) AS date,

            COUNT(DISTINCT p.order_id)::int
                AS paid_orders,

            COALESCE(
                SUM(p.amount), 0
            )::numeric(18,2) AS gross_collections

        FROM dates d

        LEFT JOIN payments p

            ON p.paid_at >= (
                d.sales_date::timestamp
                AT TIME ZONE 'Asia/Kolkata'
            )

            AND p.paid_at < (
                (d.sales_date + 1)::timestamp
                AT TIME ZONE 'Asia/Kolkata'
            )

            AND p.payment_status IN (
                'paid',
                'partially_refunded',
                'refunded'
            )

            AND p.currency = 'INR'

        GROUP BY d.sales_date

        ORDER BY d.sales_date ASC
        `,
        [days]
    );

    return result.rows;

};