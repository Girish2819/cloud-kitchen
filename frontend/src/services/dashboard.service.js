import api from "../config/api.js";

// ==============================
// Dashboard Overview
// ==============================

export const getDashboardOverview = async () => {

    const response = await api.get(
        "/dashboard/overview"
    );

    return response.data.data;
};

// ==============================
// Order Statistics
// ==============================

export const getOrderStats = async () => {

    const response = await api.get(
        "/dashboard/orders"
    );

    return response.data.data;
};

// ==============================
// Revenue Statistics
// ==============================

export const getRevenueStats = async () => {

    const response = await api.get(
        "/dashboard/revenue"
    );

    return response.data.data;
};

// ==============================
// Customer Statistics
// ==============================

export const getCustomerStats = async () => {

    const response = await api.get(
        "/dashboard/customers"
    );

    return response.data.data;
};

// ==============================
// Menu and Category Statistics
// ==============================

export const getMenuStats = async () => {

    const response = await api.get(
        "/dashboard/menu"
    );

    return response.data.data;
};

// ==============================
// Recent Orders
// ==============================

export const getRecentOrders = async (
    limit = 10
) => {

    const response = await api.get(
        "/dashboard/recent-orders",
        {
            params: {
                limit,
            },
        }
    );

    return response.data.data;
};

// ==============================
// Popular Menu Items
// ==============================

export const getPopularItems = async (
    limit = 5
) => {

    const response = await api.get(
        "/dashboard/popular-items",
        {
            params: {
                limit,
            },
        }
    );

    return response.data.data;
};

// ==============================
// Daily Sales Analytics
// ==============================

export const getDailySales = async (
    days = 7
) => {

    const response = await api.get(
        "/dashboard/daily-sales",
        {
            params: {
                days,
            },
        }
    );

    return response.data.data;
};