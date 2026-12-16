import express from "express";

import * as categoryController from "../controllers/category.controller.js";

import authenticate from "../middleware/auth.middleware.js";
import authorize from "../middleware/role.middleware.js";
import validate from "../middleware/validate.middleware.js";

import {
    categoryIdValidator,
    createCategoryValidator,
    updateCategoryValidator,
    categoryStatusValidator,
} from "../validators/category.validator.js";

const router = express.Router();


// Public routes
router.get(
    "/",
    categoryController.getCategories
);


// Admin routes
router.get(
    "/admin",
    authenticate,
    authorize("admin"),
    categoryController.getAdminCategories
);


router.get(
    "/:id",
    categoryIdValidator,
    validate,
    categoryController.getCategory
);


router.post(
    "/",
    authenticate,
    authorize("admin"),
    createCategoryValidator,
    validate,
    categoryController.createCategory
);


router.patch(
    "/:id",
    authenticate,
    authorize("admin"),
    categoryIdValidator,
    updateCategoryValidator,
    validate,
    categoryController.updateCategory
);


router.patch(
    "/:id/status",
    authenticate,
    authorize("admin"),
    categoryIdValidator,
    categoryStatusValidator,
    validate,
    categoryController.updateCategoryStatus
);


router.delete(
    "/:id",
    authenticate,
    authorize("admin"),
    categoryIdValidator,
    validate,
    categoryController.deleteCategory
);

export default router;