import express from "express";

import * as dashboardController
    from "../controllers/dashboard.controller.js";

import authenticate
    from "../middleware/auth.middleware.js";

import authorize
    from "../middleware/role.middleware.js";

import validate
    from "../middleware/validate.middleware.js";

import {
    limitValidator,
    daysValidator,
} from "../validators/dashboard.validator.js";


const router = express.Router();


// All dashboard routes are admin-only
router.use(
    authenticate,
    authorize("admin")
);


// Complete dashboard overview
router.get(
    "/overview",
    dashboardController.getDashboardOverview
);


// Order statistics
router.get(
    "/orders",
    dashboardController.getOrderStats
);


// Revenue statistics
router.get(
    "/revenue",
    dashboardController.getRevenueStats
);


// Customer statistics
router.get(
    "/customers",
    dashboardController.getCustomerStats
);


// Menu statistics
router.get(
    "/menu",
    dashboardController.getMenuStats
);


// Recent orders
router.get(
    "/recent-orders",
    limitValidator,
    validate,
    dashboardController.getRecentOrders
);


// Popular food items
router.get(
    "/popular-items",
    limitValidator,
    validate,
    dashboardController.getPopularItems
);


// Daily sales
router.get(
    "/daily-sales",
    daysValidator,
    validate,
    dashboardController.getDailySales
);


export default router;
