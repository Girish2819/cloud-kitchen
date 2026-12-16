import * as menuService from "../services/menu.service.js";

import asyncHandler from "../utils/asyncHandler.js";
import { matchedData } from "express-validator";


// Get public menu items
export const getMenuItems = asyncHandler(
    async (req, res) => {
        const filters = matchedData(req, {
            locations: ["query"],
        });

        const result =
            await menuService.getAllMenuItems(filters);

        res.status(200).json({
            success: true,
            message: "Menu items fetched successfully",
            data: result.items,
            pagination: result.pagination,
        });
    }
);


// Get admin menu items
export const getAdminMenuItems = asyncHandler(
    async (req, res) => {
        const filters = matchedData(req, {
            locations: ["query"],
        });

        const result =
            await menuService.getAllMenuItems(
                filters,
                true
            );

        res.status(200).json({
            success: true,
            message: "Menu items fetched successfully",
            data: result.items,
            pagination: result.pagination,
        });
    }
);


// Get featured menu items
export const getFeaturedMenuItems = asyncHandler(
    async (req, res) => {
        const filters = matchedData(req, {
            locations: ["query"],
        });

        const result =
            await menuService.getFeaturedMenuItems(
                filters
            );

        res.status(200).json({
            success: true,
            data: result.items,
            pagination: result.pagination,
        });
    }
);


// Get single menu item
export const getMenuItem = asyncHandler(
    async (req, res) => {
        const item =
            await menuService.getMenuItemById(
                req.params.id
            );

        res.status(200).json({
            success: true,
            data: item,
        });
    }
);


// Create menu item
export const createMenuItem = asyncHandler(
    async (req, res) => {
        const item =
            await menuService.createMenuItem(req.body);

        res.status(201).json({
            success: true,
            message: "Menu item created successfully",
            data: item,
        });
    }
);


// Update menu item
export const updateMenuItem = asyncHandler(
    async (req, res) => {
        const item =
            await menuService.updateMenuItem(
                req.params.id,
                req.body
            );

        res.status(200).json({
            success: true,
            message: "Menu item updated successfully",
            data: item,
        });
    }
);


// Update availability
export const updateAvailability = asyncHandler(
    async (req, res) => {
        const item =
            await menuService.updateAvailability(
                req.params.id,
                req.body.isAvailable
            );

        res.status(200).json({
            success: true,
            message: "Availability updated successfully",
            data: item,
        });
    }
);


// Update featured status
export const updateFeatured = asyncHandler(
    async (req, res) => {
        const item =
            await menuService.updateFeatured(
                req.params.id,
                req.body.isFeatured
            );

        res.status(200).json({
            success: true,
            message: "Featured status updated successfully",
            data: item,
        });
    }
);


// Delete menu item
export const deleteMenuItem = asyncHandler(
    async (req, res) => {
        await menuService.deleteMenuItem(
            req.params.id
        );

        res.status(200).json({
            success: true,
            message: "Menu item deleted successfully",
        });
    }
);