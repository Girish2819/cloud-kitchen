import api from "../config/api.js";


// Register customer
export const register = async (userData) => {

    const response = await api.post(
        "/auth/register",
        userData
    );

    return response.data.data;
};


// Login customer or admin
export const login = async (credentials) => {

    const response = await api.post(
        "/auth/login",
        credentials
    );

    return response.data.data;
};


// Get authenticated user profile
export const getMe = async () => {

    const response = await api.get(
        "/auth/me"
    );

    return response.data.data.user;
};