import * as orderService from "../services/order.service.js";

import asyncHandler from "../utils/asyncHandler.js";
import { matchedData } from "express-validator";


// Place customer order
export const placeOrder = asyncHandler(
    async (req, res) => {

        const data = matchedData(req, {
            locations: ["body"],
        });

        const order = await orderService.placeOrder(
            req.user.id,
            data
        );

        res.status(201).json({
            success: true,
            message: "Order placed successfully",
            data: order,
        });
    }
);


// Get customer orders
export const getCustomerOrders = asyncHandler(
    async (req, res) => {

        const filters = matchedData(req, {
            locations: ["query"],
        });

        const result =
            await orderService.getCustomerOrders(
                req.user.id,
                filters
            );

        res.status(200).json({
            success: true,
            message: "Orders fetched successfully",
            data: result.orders,
            pagination: result.pagination,
        });
    }
);


// Get specific customer order
export const getCustomerOrderById = asyncHandler(
    async (req, res) => {

        const order =
            await orderService.getCustomerOrderById(
                req.params.id,
                req.user.id
            );

        res.status(200).json({
            success: true,
            message: "Order fetched successfully",
            data: order,
        });
    }
);


// Cancel customer order
export const cancelOrder = asyncHandler(
    async (req, res) => {

        const { reason } = matchedData(req, {
            locations: ["body"],
        });

        const order =
            await orderService.cancelCustomerOrder(
                req.params.id,
                req.user.id,
                reason
            );

        res.status(200).json({
            success: true,
            message: "Order cancelled successfully",
            data: order,
        });
    }
);


// Admin retrieves all orders
export const getAdminOrders = asyncHandler(
    async (req, res) => {

        const filters = matchedData(req, {
            locations: ["query"],
        });

        const result =
            await orderService.getAdminOrders(
                filters
            );

        res.status(200).json({
            success: true,
            message: "Orders fetched successfully",
            data: result.orders,
            pagination: result.pagination,
        });
    }
);


// Admin retrieves specific order
export const getAdminOrderById = asyncHandler(
    async (req, res) => {

        const order =
            await orderService.getAdminOrderById(
                req.params.id
            );

        res.status(200).json({
            success: true,
            message: "Order fetched successfully",
            data: order,
        });
    }
);


// Admin updates order status
export const updateOrderStatus = asyncHandler(
    async (req, res) => {

        const { status, note } = matchedData(req, {
            locations: ["body"],
        });

        const order =
            await orderService.updateOrderStatus(
                req.params.id,
                req.user.id,
                status,
                note
            );

        res.status(200).json({
            success: true,
            message: "Order status updated successfully",
            data: order,
        });
    }
);