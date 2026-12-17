import * as dashboardService
    from "../services/dashboard.service.js";

import asyncHandler
    from "../utils/asyncHandler.js";

import { matchedData }
    from "express-validator";


// 1. Complete dashboard overview
export const getDashboardOverview = asyncHandler(
    async (req, res) => {

        const data =
            await dashboardService.getDashboardOverview();

        res.status(200).json({
            success: true,
            message: "Dashboard fetched successfully",
            data,
        });

    }
);


// 2. Order statistics
export const getOrderStats = asyncHandler(
    async (req, res) => {

        const data =
            await dashboardService.getOrderStats();

        res.status(200).json({
            success: true,
            message: "Order statistics fetched successfully",
            data,
        });

    }
);


// 3. Revenue statistics
export const getRevenueStats = asyncHandler(
    async (req, res) => {

        const data =
            await dashboardService.getRevenueStats();

        res.status(200).json({
            success: true,
            message: "Revenue statistics fetched successfully",
            data,
        });

    }
);


// 4. Customer statistics
export const getCustomerStats = asyncHandler(
    async (req, res) => {

        const data =
            await dashboardService.getCustomerStats();

        res.status(200).json({
            success: true,
            message: "Customer statistics fetched successfully",
            data,
        });

    }
);


// 5. Menu statistics
export const getMenuStats = asyncHandler(
    async (req, res) => {

        const data =
            await dashboardService.getMenuStats();

        res.status(200).json({
            success: true,
            message: "Menu statistics fetched successfully",
            data,
        });

    }
);


// 6. Recent orders
export const getRecentOrders = asyncHandler(
    async (req, res) => {

        const { limit = 10 } = matchedData(req, {
            locations: ["query"],
        });

        const data =
            await dashboardService.getRecentOrders(
                limit
            );

        res.status(200).json({
            success: true,
            message: "Recent orders fetched successfully",
            data,
        });

    }
);


// 7. Popular food items
export const getPopularItems = asyncHandler(
    async (req, res) => {

        const { limit = 5 } = matchedData(req, {
            locations: ["query"],
        });

        const data =
            await dashboardService.getPopularItems(
                limit
            );

        res.status(200).json({
            success: true,
            message: "Popular items fetched successfully",
            data,
        });

    }
);


// 8. Daily sales
export const getDailySales = asyncHandler(
    async (req, res) => {

        const { days = 7 } = matchedData(req, {
            locations: ["query"],
        });

        const data =
            await dashboardService.getDailySales(
                days
            );

        res.status(200).json({
            success: true,
            message: "Daily sales fetched successfully",
            data,
        });

    }
);