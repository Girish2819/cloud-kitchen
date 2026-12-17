import * as cartService from "../services/cart.service.js";

import asyncHandler from "../utils/asyncHandler.js";
import { matchedData } from "express-validator";


// Get customer cart
export const getCart = asyncHandler(
    async (req, res) => {

        const cart = await cartService.getCart(
            req.user.id
        );

        res.status(200).json({
            success: true,
            message: "Cart fetched successfully",
            data: cart,
        });
    }
);


// Add item to cart
export const addItem = asyncHandler(
    async (req, res) => {

        const { menuItemId, quantity } =
            matchedData(req, {
                locations: ["body"],
            });

        const cart = await cartService.addItem(
            req.user.id,
            menuItemId,
            quantity ?? 1
        );

        res.status(200).json({
            success: true,
            message: "Item added to cart successfully",
            data: cart,
        });
    }
);


// Update cart item quantity
export const updateItemQuantity = asyncHandler(
    async (req, res) => {

        const { quantity } = matchedData(req, {
            locations: ["body"],
        });

        const cart =
            await cartService.updateItemQuantity(
                req.params.id,
                req.user.id,
                quantity
            );

        res.status(200).json({
            success: true,
            message: "Cart item updated successfully",
            data: cart,
        });
    }
);


// Remove item from cart
export const removeItem = asyncHandler(
    async (req, res) => {

        const cart = await cartService.removeItem(
            req.params.id,
            req.user.id
        );

        res.status(200).json({
            success: true,
            message: "Item removed from cart successfully",
            data: cart,
        });
    }
);


// Clear entire cart
export const clearCart = asyncHandler(
    async (req, res) => {

        const cart = await cartService.clearCart(
            req.user.id
        );

        res.status(200).json({
            success: true,
            message: "Cart cleared successfully",
            data: cart,
        });
    }
);