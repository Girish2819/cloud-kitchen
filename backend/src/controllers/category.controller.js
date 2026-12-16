import * as categoryService from "../services/category.service.js";

import asyncHandler from "../utils/asyncHandler.js";


// Get public categories
export const getCategories = asyncHandler(
    async (req, res) => {
        const categories =
            await categoryService.getAllCategories();

        res.status(200).json({
            success: true,
            message: "Categories fetched successfully",
            count: categories.length,
            data: categories,
        });
    }
);


// Get all categories for admin
export const getAdminCategories = asyncHandler(
    async (req, res) => {
        const categories =
            await categoryService.getAllCategories(true);

        res.status(200).json({
            success: true,
            message: "Categories fetched successfully",
            count: categories.length,
            data: categories,
        });
    }
);


// Get single category
export const getCategory = asyncHandler(
    async (req, res) => {
        const category =
            await categoryService.getCategoryById(
                req.params.id
            );

        res.status(200).json({
            success: true,
            data: category,
        });
    }
);


// Create category
export const createCategory = asyncHandler(
    async (req, res) => {
        const {
            name,
            description,
            imageUrl,
            displayOrder,
        } = req.body;

        const category =
            await categoryService.createCategory({
                name,
                description,
                imageUrl,
                displayOrder,
            });

        res.status(201).json({
            success: true,
            message: "Category created successfully",
            data: category,
        });
    }
);


// Update category
export const updateCategory = asyncHandler(
    async (req, res) => {
        const category =
            await categoryService.updateCategory(
                req.params.id,
                req.body
            );

        res.status(200).json({
            success: true,
            message: "Category updated successfully",
            data: category,
        });
    }
);


// Update category status
export const updateCategoryStatus = asyncHandler(
    async (req, res) => {
        const category =
            await categoryService.updateCategoryStatus(
                req.params.id,
                req.body.isActive
            );

        res.status(200).json({
            success: true,
            message: "Category status updated successfully",
            data: category,
        });
    }
);


// Delete category
export const deleteCategory = asyncHandler(
    async (req, res) => {
        await categoryService.deleteCategory(
            req.params.id
        );

        res.status(200).json({
            success: true,
            message: "Category deleted successfully",
        });
    }
);