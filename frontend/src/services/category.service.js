import api from "../config/api.js";


// Get all active categories
export const getCategories = async () => {
    const response = await api.get("/categories");

    return response.data.data;
};


// Get category by ID
export const getCategoryById = async (id) => {
    const response = await api.get(`/categories/${id}`);

    return response.data.data;
};


// Admin: Get all categories
export const getAdminCategories = async () => {
    const response = await api.get("/categories/admin");

    return response.data.data;
};


// Admin: Create category
export const createCategory = async (data) => {
    const response = await api.post("/categories", data);

    return response.data.data;
};


// Admin: Update category
export const updateCategory = async (id, data) => {
    const response = await api.patch(
        `/categories/${id}`,
        data
    );

    return response.data.data;
};


// Admin: Update category status
export const updateCategoryStatus = async (id, isActive) => {
    const response = await api.patch(
        `/categories/${id}/status`,
        { isActive }
    );

    return response.data.data;
};


// Admin: Delete category
export const deleteCategory = async (id) => {
    const response = await api.delete(`/categories/${id}`);

    return response.data;
};