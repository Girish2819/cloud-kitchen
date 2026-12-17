import api from "../config/api.js";

// ==============================
// Customer Payment APIs
// ==============================

export const getCustomerPayments = async () => {

    const response = await api.get("/payments");

    return response.data.data;
};

export const getCustomerPaymentById = async (id) => {

    const response = await api.get(
        `/payments/${id}`
    );

    return response.data.data;
};

// ==============================
// Admin Payment APIs
// ==============================

export const getAdminPaymentById = async (id) => {

    const response = await api.get(
        `/payments/admin/${id}`
    );

    return response.data.data;
};

export const getOrderPayments = async (orderId) => {

    const response = await api.get(
        `/payments/admin/order/${orderId}`
    );

    return response.data.data;
};

export const confirmCodPayment = async (orderId) => {

    const response = await api.patch(
        `/payments/admin/order/${orderId}/confirm`
    );

    return response.data.data;
};