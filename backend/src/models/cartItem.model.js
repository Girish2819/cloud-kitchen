import pool from "../config/db.js";

import AppError from "../utils/AppError.js";

import {
    withCartTransaction,
    findCartByUserId,
    getOrCreateCart,
    touchCart,
} from "./cart.model.js";


// Base query for retrieving cart items
const baseQuery = `
    SELECT
        ci.id,
        ci.cart_id,
        ci.menu_item_id,
        ci.quantity,
        ci.created_at,
        ci.updated_at,

        m.name,
        m.slug,
        m.image_url,
        m.price,
        m.discount_price,
        m.is_veg,
        m.is_available,
        m.preparation_time,

        c.name AS category_name,
        c.is_active AS category_is_active,

        COALESCE(
            m.discount_price,
            m.price
        ) AS selling_price,

        (m.price * ci.quantity)
            AS original_total,

        (
            COALESCE(m.discount_price, m.price)
            * ci.quantity
        ) AS item_total,

        (
            (
                m.price -
                COALESCE(m.discount_price, m.price)
            ) * ci.quantity
        ) AS discount_amount,

        (
            m.is_available AND c.is_active
        ) AS can_order

    FROM cart_items ci

    INNER JOIN carts ct
        ON ci.cart_id = ct.id

    INNER JOIN menu_items m
        ON ci.menu_item_id = m.id

    INNER JOIN categories c
        ON m.category_id = c.id
`;


// Retrieve all cart items belonging to a customer
export const findCartItems = async (
    userId,
    client = pool
) => {
    const result = await client.query(
        `
        ${baseQuery}
        WHERE ct.user_id = $1
        ORDER BY ci.created_at ASC, ci.id ASC
        `,
        [userId]
    );

    return result.rows;
};


// Retrieve a specific cart item
export const findCartItemById = async (
    id,
    userId,
    client = pool
) => {
    const result = await client.query(
        `
        ${baseQuery}
        WHERE ci.id = $1
        AND ct.user_id = $2
        `,
        [id, userId]
    );

    return result.rows[0] || null;
};


// Check whether menu item can be ordered
const validateMenuItem = async (
    menuItemId,
    client
) => {
    const result = await client.query(
        `
        SELECT
            m.id,
            m.name,
            m.is_available,
            c.is_active AS category_is_active
        FROM menu_items m
        INNER JOIN categories c
            ON m.category_id = c.id
        WHERE m.id = $1
        FOR SHARE OF m, c
        `,
        [menuItemId]
    );

    const item = result.rows[0];

    if (!item) {
        throw new AppError(
            "Menu item not found",
            404
        );
    }

    if (
        !item.is_available ||
        !item.category_is_active
    ) {
        throw new AppError(
            "Menu item is currently unavailable",
            409
        );
    }

    return item;
};


// Validate quantity
const validateQuantity = (quantity) => {
    if (
        !Number.isInteger(quantity) ||
        quantity < 1 ||
        quantity > 99
    ) {
        throw new AppError(
            "Quantity must be between 1 and 99",
            400
        );
    }
};


// Add menu item to cart
export const addCartItem = async (
    userId,
    menuItemId,
    quantity = 1
) => {
    validateQuantity(quantity);

    return withCartTransaction(
        userId,
        async (client) => {

            await validateMenuItem(
                menuItemId,
                client
            );

            const cart = await getOrCreateCart(
                userId,
                client
            );

            // Insert item or increase existing quantity
            const result = await client.query(
                `
                INSERT INTO cart_items (
                    cart_id,
                    menu_item_id,
                    quantity
                )
                VALUES ($1, $2, $3)

                ON CONFLICT (
                    cart_id,
                    menu_item_id
                )
                DO UPDATE SET
                    quantity =
                        cart_items.quantity
                        + EXCLUDED.quantity,

                    updated_at = NOW()

                WHERE
                    cart_items.quantity
                    + EXCLUDED.quantity <= 99

                RETURNING id
                `,
                [
                    cart.id,
                    menuItemId,
                    quantity,
                ]
            );

            if (result.rowCount === 0) {
                throw new AppError(
                    "Maximum quantity per item is 99",
                    400
                );
            }

            await touchCart(cart.id, client);

            return findCartItemById(
                result.rows[0].id,
                userId,
                client
            );
        }
    );
};


// Update cart item quantity
export const updateCartItemQuantity = async (
    id,
    userId,
    quantity
) => {
    validateQuantity(quantity);

    return withCartTransaction(
        userId,
        async (client) => {

            const item = await findCartItemById(
                id,
                userId,
                client
            );

            if (!item) {
                throw new AppError(
                    "Cart item not found",
                    404
                );
            }

            // Allow reducing unavailable items,
            // but prevent increasing their quantity
            if (quantity > item.quantity) {
                await validateMenuItem(
                    item.menu_item_id,
                    client
                );
            }

            await client.query(
                `
                UPDATE cart_items
                SET
                    quantity = $1,
                    updated_at = NOW()
                WHERE id = $2
                AND cart_id = $3
                `,
                [
                    quantity,
                    id,
                    item.cart_id,
                ]
            );

            await touchCart(
                item.cart_id,
                client
            );

            return findCartItemById(
                id,
                userId,
                client
            );
        }
    );
};


// Remove individual cart item
export const removeCartItem = async (
    id,
    userId
) => {
    return withCartTransaction(
        userId,
        async (client) => {

            const cart = await findCartByUserId(
                userId,
                client
            );

            if (!cart) {
                throw new AppError(
                    "Cart item not found",
                    404
                );
            }

            const result = await client.query(
                `
                DELETE FROM cart_items
                WHERE id = $1
                AND cart_id = $2
                RETURNING *
                `,
                [id, cart.id]
            );

            if (result.rowCount === 0) {
                throw new AppError(
                    "Cart item not found",
                    404
                );
            }

            await touchCart(cart.id, client);

            return result.rows[0];
        }
    );
};


// Calculate cart totals directly in PostgreSQL
export const calculateCartTotals = async (
    userId,
    client = pool
) => {
    const result = await client.query(
        `
        SELECT
            COUNT(ci.id)::INTEGER
                AS unique_items,

            COALESCE(
                SUM(ci.quantity), 0
            )::INTEGER AS total_quantity,

            COALESCE(
                SUM(m.price * ci.quantity), 0
            )::NUMERIC(18, 2)
                AS original_subtotal,

            COALESCE(
                SUM(
                    (
                        m.price -
                        COALESCE(
                            m.discount_price,
                            m.price
                        )
                    ) * ci.quantity
                ), 0
            )::NUMERIC(18, 2)
                AS total_discount,

            COALESCE(
                SUM(
                    COALESCE(
                        m.discount_price,
                        m.price
                    ) * ci.quantity
                ), 0
            )::NUMERIC(18, 2)
                AS subtotal,

            COUNT(ci.id) FILTER (
                WHERE
                    NOT m.is_available
                    OR NOT c.is_active
            )::INTEGER AS unavailable_items

        FROM carts ct

        INNER JOIN cart_items ci
            ON ct.id = ci.cart_id

        INNER JOIN menu_items m
            ON ci.menu_item_id = m.id

        INNER JOIN categories c
            ON m.category_id = c.id

        WHERE ct.user_id = $1
        `,
        [userId]
    );

    return result.rows[0];
};