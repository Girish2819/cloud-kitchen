import * as categoryModel from "../models/category.model.js";

import AppError from "../utils/AppError.js";
import generateSlug from "../utils/generateSlug.js";


// Get all categories
export const getAllCategories = async (
    includeInactive = false
) => {
    return categoryModel.findAllCategories(
        includeInactive
    );
};


// Get public category by ID
export const getCategoryById = async (id) => {
    const category =
        await categoryModel.findCategoryById(id);

    if (!category || !category.is_active) {
        throw new AppError("Category not found", 404);
    }

    return category;
};


// Create category
export const createCategory = async (data) => {
    const slug = generateSlug(data.name);

    const existingName =
        await categoryModel.findCategoryByName(data.name);

    if (existingName) {
        throw new AppError(
            "Category name already exists",
            409
        );
    }

    const existingSlug =
        await categoryModel.findCategoryBySlug(slug);

    if (existingSlug) {
        throw new AppError(
            "Category slug already exists",
            409
        );
    }

    try {
        return await categoryModel.createCategory({
            ...data,
            slug,
        });
    } catch (error) {
        if (error.code === "23505") {
            throw new AppError(
                "Category already exists",
                409
            );
        }

        throw error;
    }
};


// Update category
export const updateCategory = async (id, data) => {
    const category =
        await categoryModel.findCategoryById(id);

    if (!category) {
        throw new AppError("Category not found", 404);
    }

    const updates = {};

    const allowedFields = [
        "name",
        "description",
        "imageUrl",
        "displayOrder",
    ];

    for (const field of allowedFields) {
        if (data[field] !== undefined) {
            updates[field] = data[field];
        }
    }

    if (Object.keys(updates).length === 0) {
        throw new AppError(
            "No valid fields provided for update",
            400
        );
    }

    // Generate a new slug when name changes
    if (updates.name !== undefined) {
        const existingName =
            await categoryModel.findCategoryByName(
                updates.name
            );

        if (existingName && existingName.id !== id) {
            throw new AppError(
                "Category name already exists",
                409
            );
        }

        updates.slug = generateSlug(updates.name);

        const existingSlug =
            await categoryModel.findCategoryBySlug(
                updates.slug
            );

        if (existingSlug && existingSlug.id !== id) {
            throw new AppError(
                "Category slug already exists",
                409
            );
        }
    }

    try {
        const updatedCategory =
            await categoryModel.updateCategory(id, updates);

        if (!updatedCategory) {
            throw new AppError("Category not found", 404);
        }

        return updatedCategory;

    } catch (error) {
        if (error.code === "23505") {
            throw new AppError(
                "Category already exists",
                409
            );
        }

        throw error;
    }
};


// Update category status
export const updateCategoryStatus = async (
    id,
    isActive
) => {
    const category =
        await categoryModel.updateCategoryStatus(
            id,
            isActive
        );

    if (!category) {
        throw new AppError("Category not found", 404);
    }

    return category;
};


// Delete category
export const deleteCategory = async (id) => {
    const category =
        await categoryModel.findCategoryById(id);

    if (!category) {
        throw new AppError("Category not found", 404);
    }

    const menuItemCount =
        await categoryModel.countCategoryMenuItems(id);

    if (menuItemCount > 0) {
        throw new AppError(
            "Cannot delete category containing menu items. Deactivate it instead.",
            409
        );
    }

    try {
        const deletedCategory =
            await categoryModel.deleteCategory(id);

        if (!deletedCategory) {
            throw new AppError("Category not found", 404);
        }

        return deletedCategory;

    } catch (error) {
        // PostgreSQL foreign key violation
        if (error.code === "23503") {
            throw new AppError(
                "Category is associated with menu items",
                409
            );
        }

        throw error;
    }
};