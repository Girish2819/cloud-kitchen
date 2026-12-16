import * as menuModel from "../models/menuItem.model.js";
import * as categoryModel from "../models/category.model.js";

import AppError from "../utils/AppError.js";
import generateSlug from "../utils/generateSlug.js";


// Allowed menu fields
const allowedFields = [
    "categoryId",
    "name",
    "description",
    "price",
    "discountPrice",
    "imageUrl",
    "isVeg",
    "isAvailable",
    "isFeatured",
    "preparationTime",
];


// Extract only allowed fields
const sanitizeData = (data) => {
    const result = {};

    for (const field of allowedFields) {
        if (
            Object.hasOwn(data, field) &&
            data[field] !== undefined
        ) {
            result[field] = data[field];
        }
    }

    return result;
};


// Validate category
const validateCategory = async (categoryId) => {
    const category =
        await categoryModel.findCategoryById(categoryId);

    if (!category) {
        throw new AppError("Category not found", 404);
    }

    if (!category.is_active) {
        throw new AppError(
            "Selected category is inactive",
            400
        );
    }

    return category;
};


// Validate discount
const validateDiscount = (price, discountPrice) => {
    if (
        discountPrice !== null &&
        discountPrice !== undefined
    ) {
        if (
            Number(discountPrice) <= 0 ||
            Number(discountPrice) >= Number(price)
        ) {
            throw new AppError(
                "Discount price must be greater than zero and lower than original price",
                400
            );
        }
    }
};


// Handle PostgreSQL errors
const handleDatabaseError = (error) => {
    if (error.code === "23505") {
        throw new AppError(
            "Menu item with this slug already exists",
            409
        );
    }

    if (error.code === "23503") {
        throw new AppError(
            "Referenced category does not exist",
            409
        );
    }

    if (error.code === "23514") {
        throw new AppError(
            "Menu item violates database constraints",
            400
        );
    }

    throw error;
};


// Get all menu items
export const getAllMenuItems = async (
    filters = {},
    includeUnavailable = false
) => {
    if (
        filters.minPrice !== undefined &&
        filters.maxPrice !== undefined &&
        Number(filters.minPrice) > Number(filters.maxPrice)
    ) {
        throw new AppError(
            "Minimum price cannot exceed maximum price",
            400
        );
    }

    return menuModel.findAllMenuItems({
        categoryId: filters.categoryId,
        isVeg: filters.isVeg,
        isFeatured: filters.isFeatured,
        search: filters.search,
        minPrice: filters.minPrice,
        maxPrice: filters.maxPrice,
        sort: filters.sort || "newest",
        page: Number(filters.page ?? 1),
        limit: Number(filters.limit ?? 10),
        includeUnavailable,
    });
};


// Get featured menu items
export const getFeaturedMenuItems = async (filters) => {
    return getAllMenuItems({
        ...filters,
        isFeatured: true,
    });
};


// Get single public menu item
export const getMenuItemById = async (id) => {
    const item = await menuModel.findMenuItemById(id);

    if (
        !item ||
        !item.is_available ||
        !item.category_is_active
    ) {
        throw new AppError("Menu item not found", 404);
    }

    return item;
};


// Create menu item
export const createMenuItem = async (data) => {
    const cleanData = sanitizeData(data);

    await validateCategory(cleanData.categoryId);

    validateDiscount(
        cleanData.price,
        cleanData.discountPrice
    );

    const slug = generateSlug(cleanData.name);

    const existingItem =
        await menuModel.findMenuItemBySlug(slug);

    if (existingItem) {
        throw new AppError(
            "Menu item already exists",
            409
        );
    }

    try {
        return await menuModel.createMenuItem({
            ...cleanData,
            slug,
        });

    } catch (error) {
        handleDatabaseError(error);
    }
};


// Update menu item
export const updateMenuItem = async (id, data) => {
    const item = await menuModel.findMenuItemById(id);

    if (!item) {
        throw new AppError("Menu item not found", 404);
    }

    const updates = sanitizeData(data);

    if (Object.keys(updates).length === 0) {
        throw new AppError(
            "No valid fields provided for update",
            400
        );
    }

    // Validate new category
    if (updates.categoryId !== undefined) {
        await validateCategory(updates.categoryId);
    }

    // Validate final price and discount together
    const finalPrice =
        updates.price ?? item.price;

    const finalDiscount =
        updates.discountPrice !== undefined
            ? updates.discountPrice
            : item.discount_price;

    validateDiscount(finalPrice, finalDiscount);

    // Generate slug when name changes
    if (updates.name !== undefined) {
        updates.slug = generateSlug(updates.name);

        const existingItem =
            await menuModel.findMenuItemBySlug(
                updates.slug
            );

        if (
            existingItem &&
            String(existingItem.id) !== String(id)
        ) {
            throw new AppError(
                "Menu item already exists",
                409
            );
        }
    }

    try {
        const updatedItem =
            await menuModel.updateMenuItem(id, updates);

        if (!updatedItem) {
            throw new AppError(
                "Menu item not found",
                404
            );
        }

        return updatedItem;

    } catch (error) {
        handleDatabaseError(error);
    }
};


// Update availability
export const updateAvailability = async (
    id,
    isAvailable
) => {
    const item =
        await menuModel.updateMenuItemAvailability(
            id,
            isAvailable
        );

    if (!item) {
        throw new AppError("Menu item not found", 404);
    }

    return item;
};


// Update featured status
export const updateFeatured = async (
    id,
    isFeatured
) => {
    const item =
        await menuModel.updateMenuItemFeatured(
            id,
            isFeatured
        );

    if (!item) {
        throw new AppError("Menu item not found", 404);
    }

    return item;
};


// Delete menu item
export const deleteMenuItem = async (id) => {
    const item = await menuModel.deleteMenuItem(id);

    if (!item) {
        throw new AppError("Menu item not found", 404);
    }

    return item;
};