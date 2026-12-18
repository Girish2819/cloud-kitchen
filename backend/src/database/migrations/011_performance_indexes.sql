-- =============================================
-- Migration 011: Performance Optimization
-- Cloud Kitchen Database
-- =============================================


-- 1. Customer order history
CREATE INDEX IF NOT EXISTS idx_orders_user_created
ON orders (
    user_id,
    created_at DESC,
    id DESC
);


-- 2. Admin order status filtering
CREATE INDEX IF NOT EXISTS idx_orders_status_created
ON orders (
    status,
    created_at DESC,
    id DESC
);


-- 3. Recent orders and pagination
CREATE INDEX IF NOT EXISTS idx_orders_recent
ON orders (
    created_at DESC,
    id DESC
);


-- 4. Daily collected payment analytics
CREATE INDEX IF NOT EXISTS idx_payments_daily_sales
ON payments (
    paid_at
)
WHERE currency = 'INR'
AND payment_status IN (
    'paid',
    'partially_refunded',
    'refunded'
);


-- 5. Admin payment listing
CREATE INDEX IF NOT EXISTS idx_payments_recent
ON payments (
    created_at DESC,
    id DESC
);


-- 6. Payment status filtering
CREATE INDEX IF NOT EXISTS idx_payments_status_created
ON payments (
    payment_status,
    created_at DESC,
    id DESC
);