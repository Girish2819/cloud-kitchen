import pool from "../config/db.js";

import * as paymentModel from "../models/payment.model.js";
export async function getAdminPayments(filters = {}) {

    return paymentModel.findAllPayments(filters);

}
import * as orderModel from "../models/order.model.js";

import AppError from "../utils/AppError.js";


// 1. Database transaction helper
const withTransaction = async (callback) => {

    const client = await pool.connect();

    try {

        await client.query("BEGIN");

        const result = await callback(client);

        await client.query("COMMIT");

        return result;

    } catch (error) {

        await client.query("ROLLBACK");

        throw error;

    } finally {

        client.release();

    }

};


// 2. Retrieve customer payment history
export const getCustomerPayments = async (
    userId
) => {

    return await paymentModel.findCustomerPayments(
        userId
    );

};


// 3. Retrieve customer payment details
export const getCustomerPaymentById = async (
    paymentId,
    userId
) => {

    const payment =
        await paymentModel.findCustomerPaymentById(
            paymentId,
            userId
        );

    if (!payment) {

        throw new AppError(
            "Payment not found",
            404
        );

    }

    return payment;

};


// 4. Retrieve payment details for admin
export const getAdminPaymentById = async (
    paymentId
) => {

    const payment =
        await paymentModel.findPaymentById(
            paymentId
        );

    if (!payment) {

        throw new AppError(
            "Payment not found",
            404
        );

    }

    return payment;

};


// 5. Retrieve payments associated with an order
export const getOrderPayments = async (
    orderId
) => {

    const order =
        await orderModel.findOrderById(
            orderId
        );

    if (!order) {

        throw new AppError(
            "Order not found",
            404
        );

    }

    return await paymentModel.findPaymentsByOrderId(
        orderId
    );

};


// 6. Confirm cash on delivery payment
export const confirmCodPayment = async (
    orderId
) => {

    return await withTransaction(async (client) => {

        // Lock the order
        const order =
            await orderModel.lockOrderById(
                orderId,
                client
            );


        // Verify order exists
        if (!order) {

            throw new AppError(
                "Order not found",
                404
            );

        }


        // Only delivered orders can be paid
        if (order.status !== "delivered") {

            throw new AppError(
                "COD payment can only be confirmed after delivery",
                409
            );

        }


        // Verify exactly one COD payment exists
        const payments =
            await paymentModel.findPaymentsByOrderId(
                orderId,
                client
            );

        const codPayments = payments.filter(
            payment => payment.payment_method === "cod"
        );

        if (codPayments.length !== 1) {

            throw new AppError(
                "Expected exactly one COD payment for this order",
                409
            );

        }


        // Lock payment record
        const payment =
            await paymentModel.lockPaymentByOrderId(
                orderId,
                client
            );


        // Verify payment exists
        if (!payment) {

            throw new AppError(
                "COD payment not found",
                404
            );

        }


        // Verify payment amount
        if (
            payment.amount !== order.total_amount ||
            payment.currency !== "INR"
        ) {

            throw new AppError(
                "Payment amount or currency mismatch",
                409
            );

        }


        // Prevent duplicate payment confirmation
        if (payment.payment_status === "paid") {

            return payment;

        }


        // Only pending payments can be confirmed
        if (payment.payment_status !== "pending") {

            throw new AppError(
                `Cannot confirm payment with status: ${payment.payment_status}`,
                409
            );

        }


        // Mark payment as paid
        const updatedPayment =
            await paymentModel.markPaymentAsPaid(
                payment.id,
                client
            );


        if (!updatedPayment) {

            throw new AppError(
                "Unable to confirm payment",
                409
            );

        }


        return updatedPayment;

    });

};