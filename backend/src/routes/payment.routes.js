import express from "express";

import * as paymentController
    from "../controllers/payment.controller.js";

import authenticate
    from "../middleware/auth.middleware.js";

import authorize
    from "../middleware/role.middleware.js";

import validate
    from "../middleware/validate.middleware.js";

import {
    paymentIdValidator,
    orderIdValidator,
    adminPaymentQueryValidator,
} from "../validators/payment.validator.js";


const router = express.Router();


// All payment routes require authentication
router.use(authenticate);


// ===============================
// ADMIN ROUTES
// ===============================


// Get all payments with filters and pagination
router.get(
    "/admin",
    authorize("admin"),
    adminPaymentQueryValidator,
    validate,
    paymentController.getAdminPayments
);


// Get payment details
router.get(
    "/admin/:id",
    authorize("admin"),
    paymentIdValidator,
    validate,
    paymentController.getAdminPaymentById
);


// Get all payments for an order
router.get(
    "/admin/order/:orderId",
    authorize("admin"),
    orderIdValidator,
    validate,
    paymentController.getOrderPayments
);


// Confirm COD payment
router.patch(
    "/admin/order/:orderId/confirm",
    authorize("admin"),
    orderIdValidator,
    validate,
    paymentController.confirmCodPayment
);


// ===============================
// CUSTOMER ROUTES
// ===============================


// Get customer payment history
router.get(
    "/",
    authorize("customer"),
    paymentController.getCustomerPayments
);


// Get customer payment details
router.get(
    "/:id",
    authorize("customer"),
    paymentIdValidator,
    validate,
    paymentController.getCustomerPaymentById
);


export default router;