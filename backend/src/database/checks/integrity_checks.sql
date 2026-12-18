-- =============================================
-- Cloud Kitchen Database Integrity Checks
-- Read-only database verification
-- =============================================

\pset pager off

BEGIN TRANSACTION ISOLATION LEVEL REPEATABLE READ READ ONLY;

WITH checks AS (

    -- 1. Duplicate email addresses
    SELECT
        'Duplicate user emails' AS check_name,
        COUNT(*) AS violations
    FROM (
        SELECT LOWER(email)
        FROM users
        GROUP BY LOWER(email)
        HAVING COUNT(*) > 1
    ) duplicates

    UNION ALL

    -- 2. Invalid user roles
    SELECT
        'Invalid user roles',
        COUNT(*)
    FROM users
    WHERE role NOT IN ('admin', 'customer')

    UNION ALL

    -- 3. Orphan menu items
    SELECT
        'Menu items without categories',
        COUNT(*)
    FROM menu_items m
    LEFT JOIN categories c
        ON m.category_id = c.id
    WHERE c.id IS NULL

    UNION ALL

    -- 4. Invalid menu prices
    SELECT
        'Invalid menu prices',
        COUNT(*)
    FROM menu_items
    WHERE price <= 0
    OR discount_price <= 0
    OR discount_price >= price

    UNION ALL

    -- 5. Orphan addresses
    SELECT
        'Addresses without users',
        COUNT(*)
    FROM addresses a
    LEFT JOIN users u
        ON a.user_id = u.id
    WHERE u.id IS NULL

    UNION ALL

    -- 6. Multiple default addresses
    SELECT
        'Users with multiple default addresses',
        COUNT(*)
    FROM (
        SELECT user_id
        FROM addresses
        WHERE is_default = true
        GROUP BY user_id
        HAVING COUNT(*) > 1
    ) duplicates

    UNION ALL

    -- 7. Missing default address
    SELECT
        'Users with addresses but no default',
        COUNT(*)
    FROM (
        SELECT user_id
        FROM addresses
        GROUP BY user_id
        HAVING COUNT(*) FILTER (
            WHERE is_default = true
        ) = 0
    ) missing_defaults

    UNION ALL

    -- 8. Duplicate customer carts
    SELECT
        'Users with multiple carts',
        COUNT(*)
    FROM (
        SELECT user_id
        FROM carts
        GROUP BY user_id
        HAVING COUNT(*) > 1
    ) duplicates

    UNION ALL

    -- 9. Orphan cart items
    SELECT
        'Cart items without carts',
        COUNT(*)
    FROM cart_items ci
    LEFT JOIN carts c
        ON ci.cart_id = c.id
    WHERE c.id IS NULL

    UNION ALL

    -- 10. Invalid cart menu references
    SELECT
        'Cart items without menu items',
        COUNT(*)
    FROM cart_items ci
    LEFT JOIN menu_items m
        ON ci.menu_item_id = m.id
    WHERE m.id IS NULL

    UNION ALL

    -- 11. Invalid cart quantities
    SELECT
        'Invalid cart quantities',
        COUNT(*)
    FROM cart_items
    WHERE quantity < 1
    OR quantity > 99

    UNION ALL

    -- 12. Duplicate cart products
    SELECT
        'Duplicate products inside carts',
        COUNT(*)
    FROM (
        SELECT cart_id, menu_item_id
        FROM cart_items
        GROUP BY cart_id, menu_item_id
        HAVING COUNT(*) > 1
    ) duplicates

    UNION ALL

    -- 13. Orders without customers
    SELECT
        'Orders without users',
        COUNT(*)
    FROM orders o
    LEFT JOIN users u
        ON o.user_id = u.id
    WHERE u.id IS NULL

    UNION ALL

    -- 14. Orders without products
    SELECT
        'Orders without order items',
        COUNT(*)
    FROM orders o
    WHERE NOT EXISTS (
        SELECT 1
        FROM order_items oi
        WHERE oi.order_id = o.id
    )

    UNION ALL

    -- 15. Incorrect order totals
    SELECT
        'Incorrect order totals',
        COUNT(*)
    FROM orders
    WHERE total_amount <> (
        subtotal
        + delivery_fee
        + tax_amount
        - discount_amount
    )

    UNION ALL

    -- 16. Order item total mismatches
    SELECT
        'Incorrect order item totals',
        COUNT(*)
    FROM order_items
    WHERE total_price <> unit_price * quantity

    UNION ALL

    -- 17. Order subtotal mismatches
    SELECT
        'Order discounted subtotal mismatches',
        COUNT(*)
    FROM orders o
    WHERE o.subtotal - o.discount_amount <> (
        SELECT COALESCE(SUM(oi.total_price), 0)
        FROM order_items oi
        WHERE oi.order_id = o.id
    )

    UNION ALL

    -- 18. Payments without orders
    SELECT
        'Payments without orders',
        COUNT(*)
    FROM payments p
    LEFT JOIN orders o
        ON p.order_id = o.id
    WHERE o.id IS NULL

    UNION ALL

    -- 19. Orders without payments
    SELECT
        'Orders without payments',
        COUNT(*)
    FROM orders o
    WHERE NOT EXISTS (
        SELECT 1
        FROM payments p
        WHERE p.order_id = o.id
    )

    UNION ALL

    -- 20. Duplicate COD payments
    SELECT
        'Orders with duplicate COD payments',
        COUNT(*)
    FROM (
        SELECT order_id
        FROM payments
        WHERE payment_method = 'cod'
        GROUP BY order_id
        HAVING COUNT(*) > 1
    ) duplicates

    UNION ALL

    -- 21. Payment amount mismatches
    SELECT
        'COD payment amount mismatches',
        COUNT(*)
    FROM payments p
    INNER JOIN orders o
        ON p.order_id = o.id
    WHERE p.payment_method = 'cod'
    AND p.amount <> o.total_amount

    UNION ALL

    -- 22. Invalid refund amounts
    SELECT
        'Invalid refund amounts',
        COUNT(*)
    FROM payments
    WHERE refunded_amount < 0
    OR refunded_amount > amount

    UNION ALL

    -- 23. COD paid before delivery
    SELECT
        'COD paid before delivery',
        COUNT(*)
    FROM payments p
    INNER JOIN orders o
        ON p.order_id = o.id
    WHERE p.payment_method = 'cod'
    AND p.payment_status = 'paid'
    AND o.status <> 'delivered'

    UNION ALL

    -- 24. Cancelled orders with pending payments
    SELECT
        'Cancelled orders with pending COD payments',
        COUNT(*)
    FROM payments p
    INNER JOIN orders o
        ON p.order_id = o.id
    WHERE o.status = 'cancelled'
    AND p.payment_method = 'cod'
    AND p.payment_status = 'pending'

    UNION ALL

    -- 25. Missing delivery timestamps
    SELECT
        'Delivered orders without timestamps',
        COUNT(*)
    FROM orders
    WHERE status = 'delivered'
    AND delivered_at IS NULL

    UNION ALL

    -- 26. Missing cancellation timestamps
    SELECT
        'Cancelled orders without timestamps',
        COUNT(*)
    FROM orders
    WHERE status = 'cancelled'
    AND cancelled_at IS NULL

    UNION ALL

    -- 27. Missing payment timestamps
    SELECT
        'Paid payments without timestamps',
        COUNT(*)
    FROM payments
    WHERE payment_status = 'paid'
    AND paid_at IS NULL

    UNION ALL

    -- 28. Missing order status history
    SELECT
        'Orders without status history',
        COUNT(*)
    FROM orders o
    WHERE NOT EXISTS (
        SELECT 1
        FROM order_status_history h
        WHERE h.order_id = o.id
    )

    UNION ALL

    -- 29. Latest order status mismatch
    SELECT
        'Order status history mismatches',
        COUNT(*)
    FROM orders o
    JOIN LATERAL (
        SELECT new_status
        FROM order_status_history h
        WHERE h.order_id = o.id
        ORDER BY h.created_at DESC, h.id DESC
        LIMIT 1
    ) latest ON true
    WHERE o.status <> latest.new_status

    UNION ALL

    -- 30. Unvalidated database constraints
    SELECT
        'Unvalidated database constraints',
        COUNT(*)
    FROM pg_constraint
    WHERE connamespace = 'public'::regnamespace
    AND NOT convalidated

    UNION ALL

    -- 31. Invalid database indexes
    SELECT
        'Invalid database indexes',
        COUNT(*)
    FROM pg_index i
    JOIN pg_class c
        ON i.indexrelid = c.oid
    JOIN pg_namespace n
        ON c.relnamespace = n.oid
    WHERE n.nspname = 'public'
    AND (
        NOT i.indisvalid
        OR NOT i.indisready
    )

)

SELECT
    ROW_NUMBER() OVER () AS check_id,
    check_name,
    violations,
    CASE
        WHEN violations = 0 THEN 'PASS'
        ELSE 'FAIL'
    END AS result
FROM checks;

COMMIT;