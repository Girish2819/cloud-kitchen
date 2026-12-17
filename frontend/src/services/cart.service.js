import api from "../config/api.js";

// Get authenticated customer's cart
export const getCart = async () => {
    const response = await api.get("/cart");

    return response.data.data;
};

// Add food item to cart
export const addCartItem = async (
    menuItemId,
    quantity = 1
) => {
    const response = await api.post("/cart/items", {
        menuItemId,
        quantity,
    });

    return response.data.data;
};

// Update cart item quantity
export const updateCartItem = async (
    cartItemId,
    quantity
) => {
    const response = await api.patch(
        `/cart/items/${cartItemId}`,
        { quantity }
    );

    return response.data.data;
};

// Remove individual cart item
export const removeCartItem = async (cartItemId) => {
    const response = await api.delete(
        `/cart/items/${cartItemId}`
    );

    return response.data.data;
};

// Clear complete cart
export const clearCart = async () => {
    const response = await api.delete("/cart");

    return response.data.data;
};