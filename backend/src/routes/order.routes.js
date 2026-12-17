import express from "express";

import * as orderController from "../controllers/order.controller.js";

import authenticate from "../middleware/auth.middleware.js";
import authorize from "../middleware/role.middleware.js";
import validate from "../middleware/validate.middleware.js";

import {
    orderIdValidator,
    placeOrderValidator,
    cancelOrderValidator,
    updateOrderStatusValidator,
    orderQueryValidator,
} from "../validators/order.validator.js";


const router = express.Router();


// All order routes require authentication
router.use(authenticate);


// ==========================
// ADMIN ROUTES
// ==========================


// Get all orders
router.get(
    "/admin",
    authorize("admin"),
    orderQueryValidator,
    validate,
    orderController.getAdminOrders
);


// Get specific order
router.get(
    "/admin/:id",
    authorize("admin"),
    orderIdValidator,
    validate,
    orderController.getAdminOrderById
);


// Update order status
router.patch(
    "/admin/:id/status",
    authorize("admin"),
    orderIdValidator,
    updateOrderStatusValidator,
    validate,
    orderController.updateOrderStatus
);


// ==========================
// CUSTOMER ROUTES
// ==========================


// Place order
router.post(
    "/",
    authorize("customer"),
    placeOrderValidator,
    validate,
    orderController.placeOrder
);


// Get customer orders
router.get(
    "/",
    authorize("customer"),
    orderQueryValidator,
    validate,
    orderController.getCustomerOrders
);


// Get specific customer order
router.get(
    "/:id",
    authorize("customer"),
    orderIdValidator,
    validate,
    orderController.getCustomerOrderById
);


// Cancel customer order
router.patch(
    "/:id/cancel",
    authorize("customer"),
    orderIdValidator,
    cancelOrderValidator,
    validate,
    orderController.cancelOrder
);


export default router;