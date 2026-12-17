import * as paymentService
    from "../services/payment.service.js";

import asyncHandler from "../utils/asyncHandler.js";
import { matchedData } from "express-validator";
export const getAdminPayments = asyncHandler(
    async (req, res) => {

        const filters = matchedData(req, {
            locations: ["query"],
        });

        const result =
            await paymentService.getAdminPayments(
                filters
            );

        res.status(200).json({

            success: true,

            message: "Payments fetched successfully",

            data: result.payments,

            pagination: result.pagination,

        });

    }
);
// 1. Get customer payment history
export const getCustomerPayments = asyncHandler(
    async (req, res) => {

        const payments =
            await paymentService.getCustomerPayments(
                req.user.id
            );

        res.status(200).json({
            success: true,
            message: "Payments fetched successfully",
            data: payments,
        });

    }
);


// 2. Get customer payment details
export const getCustomerPaymentById = asyncHandler(
    async (req, res) => {

        const payment =
            await paymentService.getCustomerPaymentById(
                req.params.id,
                req.user.id
            );

        res.status(200).json({
            success: true,
            message: "Payment fetched successfully",
            data: payment,
        });

    }
);


// 3. Get payment details for admin
export const getAdminPaymentById = asyncHandler(
    async (req, res) => {

        const payment =
            await paymentService.getAdminPaymentById(
                req.params.id
            );

        res.status(200).json({
            success: true,
            message: "Payment fetched successfully",
            data: payment,
        });

    }
);


// 4. Get payments associated with an order
export const getOrderPayments = asyncHandler(
    async (req, res) => {

        const payments =
            await paymentService.getOrderPayments(
                req.params.orderId
            );

        res.status(200).json({
            success: true,
            message: "Order payments fetched successfully",
            data: payments,
        });

    }
);


// 5. Confirm COD payment
export const confirmCodPayment = asyncHandler(
    async (req, res) => {

        const payment =
            await paymentService.confirmCodPayment(
                req.params.orderId
            );

        res.status(200).json({
            success: true,
            message: "COD payment confirmed successfully",
            data: payment,
        });

    }
);
