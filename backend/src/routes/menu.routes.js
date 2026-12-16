import express from "express";

import * as menuController from "../controllers/menu.controller.js";

import authenticate from "../middleware/auth.middleware.js";
import authorize from "../middleware/role.middleware.js";
import validate from "../middleware/validate.middleware.js";

import {
    menuIdValidator,
    createMenuValidator,
    updateMenuValidator,
    availabilityValidator,
    featuredValidator,
    menuQueryValidator,
} from "../validators/menu.validator.js";

const router = express.Router();


// Public menu
router.get(
    "/",
    menuQueryValidator,
    validate,
    menuController.getMenuItems
);


// Featured menu
router.get(
    "/featured",
    menuQueryValidator,
    validate,
    menuController.getFeaturedMenuItems
);


// Admin menu
router.get(
    "/admin",
    authenticate,
    authorize("admin"),
    menuQueryValidator,
    validate,
    menuController.getAdminMenuItems
);


// Single menu item
router.get(
    "/:id",
    menuIdValidator,
    validate,
    menuController.getMenuItem
);


// Create menu item
router.post(
    "/",
    authenticate,
    authorize("admin"),
    createMenuValidator,
    validate,
    menuController.createMenuItem
);


// Update menu item
router.patch(
    "/:id",
    authenticate,
    authorize("admin"),
    menuIdValidator,
    updateMenuValidator,
    validate,
    menuController.updateMenuItem
);


// Update availability
router.patch(
    "/:id/availability",
    authenticate,
    authorize("admin"),
    menuIdValidator,
    availabilityValidator,
    validate,
    menuController.updateAvailability
);


// Update featured status
router.patch(
    "/:id/featured",
    authenticate,
    authorize("admin"),
    menuIdValidator,
    featuredValidator,
    validate,
    menuController.updateFeatured
);


// Delete menu item
router.delete(
    "/:id",
    authenticate,
    authorize("admin"),
    menuIdValidator,
    validate,
    menuController.deleteMenuItem
);

export default router;