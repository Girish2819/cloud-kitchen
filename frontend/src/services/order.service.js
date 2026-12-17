import api from "../config/api.js";

// ==============================
// Customer order APIs
// ==============================

// Place new order

export const placeOrder = async (orderData) => {
    const response = await api.post(
        "/orders",
        orderData
    );

    return response.data.data;
};

// Get customer orders

export const getCustomerOrders = async (params = {}) => {
    const response = await api.get(
        "/orders",
        { params }
    );

    return {
        orders: response.data.data,
        pagination: response.data.pagination,
    };
};

// Get customer order details

export const getCustomerOrderById = async (id) => {
    const response = await api.get(
        `/orders/${id}`
    );

    return response.data.data;
};

// Cancel customer order

export const cancelOrder = async (id, reason) => {
    const response = await api.patch(
        `/orders/${id}/cancel`,
        { reason }
    );

    return response.data.data;
};

// ==============================
// Admin order APIs
// ==============================

// Get all customer orders

export const getAdminOrders = async (params = {}) => {
    const response = await api.get(
        "/orders/admin",
        { params }
    );

    return {
        orders: response.data.data,
        pagination: response.data.pagination,
    };
};

// Get complete order details

export const getAdminOrderById = async (id) => {
    const response = await api.get(
        `/orders/admin/${id}`
    );

    return response.data.data;
};

// Update order status

export const updateOrderStatus = async (
    id,
    status,
    note
) => {
    const response = await api.patch(
        `/orders/admin/${id}/status`,
        {
            status,
            note,
        }
    );

    return response.data.data;
};