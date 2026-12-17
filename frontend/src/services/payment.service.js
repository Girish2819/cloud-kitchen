import api from "../config/api.js";


// ===============================
// CUSTOMER PAYMENT SERVICES
// ===============================


// Get customer payment history
export async function getCustomerPayments() {

    const response = await api.get("/payments");

    return response.data.data;

}


// Get customer payment details
export async function getCustomerPaymentById(id) {

    const response = await api.get(
        `/payments/${id}`
    );

    return response.data.data;

}


// ===============================
// ADMIN PAYMENT SERVICES
// ===============================


// Get all payments with filters and pagination
export async function getAdminPayments(params = {}) {

    const queryParams = Object.fromEntries(

        Object.entries(params).filter(
            ([, value]) =>
                value !== undefined &&
                value !== null &&
                value !== ""
        )

    );

    const response = await api.get(
        "/payments/admin",
        {
            params: queryParams,
        }
    );

    return {

        payments: response.data.data,

        pagination: response.data.pagination,

    };

}


// Get individual payment details
export async function getAdminPaymentById(id) {

    const response = await api.get(
        `/payments/admin/${id}`
    );

    return response.data.data;

}


// Get all payments associated with an order
export async function getOrderPayments(orderId) {

    const response = await api.get(
        `/payments/admin/order/${orderId}`
    );

    return response.data.data;

}


// Confirm Cash on Delivery payment
export async function confirmCodPayment(orderId) {

    const response = await api.patch(
        `/payments/admin/order/${orderId}/confirm`
    );

    return response.data.data;

}