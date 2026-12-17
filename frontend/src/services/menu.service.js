import api from "../config/api.js";

// ==============================
// Normalize menu list response
// ==============================

function normalizeMenuResponse(payload) {

    const data = payload.data;

    return {
        items: Array.isArray(data)
            ? data
            : data?.items || [],

        pagination:
            payload.pagination ||
            data?.pagination ||
            null,
    };
}

// ==============================
// Public menu APIs
// ==============================

export const getMenuItems = async (params = {}) => {

    const response = await api.get(
        "/menu",
        { params }
    );

    return normalizeMenuResponse(response.data);
};

export const getFeaturedMenuItems = async (params = {}) => {

    const response = await api.get(
        "/menu/featured",
        { params }
    );

    return normalizeMenuResponse(response.data);
};

export const getMenuItemById = async (id) => {

    const response = await api.get(
        `/menu/${id}`
    );

    return response.data.data;
};

// ==============================
// Admin menu APIs
// ==============================

export const getAdminMenuItems = async (params = {}) => {

    const response = await api.get(
        "/menu/admin",
        { params }
    );

    return normalizeMenuResponse(response.data);
};

// Create food item

export const createMenuItem = async (menuData) => {

    const response = await api.post(
        "/menu",
        menuData
    );

    return response.data.data;
};

// Update food item

export const updateMenuItem = async (id, menuData) => {

    const response = await api.patch(
        `/menu/${id}`,
        menuData
    );

    return response.data.data;
};

// Update availability

export const updateMenuItemAvailability = async (
    id,
    isAvailable
) => {

    const response = await api.patch(
        `/menu/${id}/availability`,
        { isAvailable }
    );

    return response.data.data;
};

// Update featured status

export const updateMenuItemFeatured = async (
    id,
    isFeatured
) => {

    const response = await api.patch(
        `/menu/${id}/featured`,
        { isFeatured }
    );

    return response.data.data;
};

// Delete food item

export const deleteMenuItem = async (id) => {

    const response = await api.delete(
        `/menu/${id}`
    );

    return response.data;
};