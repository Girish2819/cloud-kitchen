import express from "express";

import * as cartController from "../controllers/cart.controller.js";

import authenticate from "../middleware/auth.middleware.js";
import authorize from "../middleware/role.middleware.js";
import validate from "../middleware/validate.middleware.js";

import {
    cartItemIdValidator,
    addCartItemValidator,
    updateCartItemValidator,
} from "../validators/cart.validator.js";


const router = express.Router();


// Protect all cart routes
router.use(authenticate);
router.use(authorize("customer"));


// Get customer cart
router.get(
    "/",
    cartController.getCart
);


// Add item to cart
router.post(
    "/items",
    addCartItemValidator,
    validate,
    cartController.addItem
);


// Update item quantity
router.patch(
    "/items/:id",
    cartItemIdValidator,
    updateCartItemValidator,
    validate,
    cartController.updateItemQuantity
);


// Remove individual item
router.delete(
    "/items/:id",
    cartItemIdValidator,
    validate,
    cartController.removeItem
);


// Clear entire cart
router.delete(
    "/",
    cartController.clearCart
);


export default router;