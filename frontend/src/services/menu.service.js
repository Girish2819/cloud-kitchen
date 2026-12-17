import api from "../config/api.js";


// Normalize paginated menu responses
const normalizeMenuResponse = (response) => {
    const payload = response.data;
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
};


// Get available menu items
export const getMenuItems = async (params = {}) => {
    const response = await api.get("/menu", {
        params,
    });

    return normalizeMenuResponse(response);
};


// Get featured menu items
export const getFeaturedMenuItems = async (params = {}) => {
    const response = await api.get("/menu/featured", {
        params,
    });

    return normalizeMenuResponse(response);
};


// Get individual menu item
export const getMenuItemById = async (id) => {
    const response = await api.get(`/menu/${id}`);

    return response.data.data;
};


// Admin: Get all menu items
export const getAdminMenuItems = async (params = {}) => {
    const response = await api.get("/menu/admin", {
        params,
    });

    return normalizeMenuResponse(response);
};


// Admin: Create menu item
export const createMenuItem = async (data) => {
    const response = await api.post("/menu", data);

    return response.data.data;
};


// Admin: Update menu item
export const updateMenuItem = async (id, data) => {
    const response = await api.patch(`/menu/${id}`, data);

    return response.data.data;
};


// Admin: Update availability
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


// Admin: Update featured status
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


// Admin: Delete menu item
export const deleteMenuItem = async (id) => {
    const response = await api.delete(`/menu/${id}`);

    return response.data;
};