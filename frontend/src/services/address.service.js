import api from "../config/api.js";

// Fetch all customer addresses.

export const getAddresses = async () => {
    const response = await api.get("/addresses");

    return response.data.data;
};

// Fetch default delivery address.

export const getDefaultAddress = async () => {
    const response = await api.get("/addresses/default");

    return response.data.data;
};

// Fetch individual address.

export const getAddressById = async (id) => {
    const response = await api.get(`/addresses/${id}`);

    return response.data.data;
};

// Create a new delivery address.

export const createAddress = async (addressData) => {
    const response = await api.post(
        "/addresses",
        addressData
    );

    return response.data.data;
};

// Update an existing address.

export const updateAddress = async (id, addressData) => {
    const response = await api.patch(
        `/addresses/${id}`,
        addressData
    );

    return response.data.data;
};

// Set default delivery address.

export const setDefaultAddress = async (id) => {
    const response = await api.patch(
        `/addresses/${id}/default`
    );

    return response.data.data;
};

// Delete delivery address.

export const deleteAddress = async (id) => {
    const response = await api.delete(
        `/addresses/${id}`
    );

    return response.data;
};