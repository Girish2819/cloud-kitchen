import * as cartModel from "../models/cart.model.js";
import * as cartItemModel from "../models/cartItem.model.js";


// Retrieve complete customer cart
export const getCart = async (userId) => {
    return cartModel.withCartTransaction(
        userId,
        async (client) => {

            // Use a consistent snapshot for items and totals
            const cart = await cartModel.findCartByUserId(
                userId,
                client
            );

            const items =
                await cartItemModel.findCartItems(
                    userId,
                    client
                );

            // Calculate totals from the same item snapshot
            const toPaise = (value) => {
                const [whole, fraction = ""] =
                    String(value).split(".");

                return (
                    BigInt(whole) * 100n +
                    BigInt(fraction.padEnd(2, "0"))
                );
            };

            const formatMoney = (value) =>
                `${value / 100n}.${String(
                    value % 100n
                ).padStart(2, "0")}`;

            let originalSubtotal = 0n;
            let subtotal = 0n;
            let totalQuantity = 0;
            let unavailableItems = 0;

            for (const item of items) {
                originalSubtotal += toPaise(
                    item.original_total
                );

                subtotal += toPaise(item.item_total);

                totalQuantity += item.quantity;

                if (!item.can_order) {
                    unavailableItems++;
                }
            }

            const totals = {
                unique_items: items.length,
                total_quantity: totalQuantity,

                original_subtotal:
                    formatMoney(originalSubtotal),

                total_discount:
                    formatMoney(
                        originalSubtotal - subtotal
                    ),

                subtotal: formatMoney(subtotal),

                unavailable_items: unavailableItems,
            };

            return {
                id: cart?.id ?? null,
                user_id: userId,

                items,
                totals,

                can_checkout:
                    items.length > 0 &&
                    unavailableItems === 0,

                created_at: cart?.created_at ?? null,
                updated_at: cart?.updated_at ?? null,
            };
        }
    );
};


// Add menu item to cart
export const addItem = async (
    userId,
    menuItemId,
    quantity = 1
) => {
    await cartItemModel.addCartItem(
        userId,
        menuItemId,
        quantity
    );

    return getCart(userId);
};


// Update item quantity
export const updateItemQuantity = async (
    id,
    userId,
    quantity
) => {
    await cartItemModel.updateCartItemQuantity(
        id,
        userId,
        quantity
    );

    return getCart(userId);
};


// Remove individual cart item
export const removeItem = async (id, userId) => {
    await cartItemModel.removeCartItem(
        id,
        userId
    );

    return getCart(userId);
};


// Clear customer cart
export const clearCart = async (userId) => {
    await cartModel.clearCart(userId);

    return getCart(userId);
};