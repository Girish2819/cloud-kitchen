import api from "../config/api.js";

// ==============================
// Public Category APIs
// ==============================

export const getCategories = async () => {

    const response = await api.get(
        "/categories"
    );

    return response.data.data;
};

export const getCategoryById = async (id) => {

    const response = await api.get(
        `/categories/${id}`
    );

    return response.data.data;
};

// ==============================
// Admin Category APIs
// ==============================

export const getAdminCategories = async () => {

    const response = await api.get(
        "/categories/admin"
    );

    return response.data.data;
};

// Create category

export const createCategory = async (categoryData) => {

    const response = await api.post(
        "/categories",
        categoryData
    );

    return response.data.data;
};

// Update category

export const updateCategory = async (
    id,
    categoryData
) => {

    const response = await api.patch(
        `/categories/${id}`,
        categoryData
    );

    return response.data.data;
};

// Activate or deactivate category

export const updateCategoryStatus = async (
    id,
    isActive
) => {

    const response = await api.patch(
        `/categories/${id}/status`,
        {
            isActive,
        }
    );

    return response.data.data;
};

// Delete category

export const deleteCategory = async (id) => {

    const response = await api.delete(
        `/categories/${id}`
    );

    return response.data;
};