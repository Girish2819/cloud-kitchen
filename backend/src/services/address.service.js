import * as addressModel from "../models/address.model.js";

import AppError from "../utils/AppError.js";


// Allowed address fields
const allowedFields = [
    "label",
    "fullName",
    "phone",
    "addressLine1",
    "addressLine2",
    "landmark",
    "city",
    "state",
    "pincode",
];


// Extract permitted address fields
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


// Get all saved addresses
export const getAddresses = async (userId) => {
    return addressModel.findAllAddresses(userId);
};


// Get a single address
export const getAddressById = async (id, userId) => {
    const address =
        await addressModel.findAddressById(id, userId);

    if (!address) {
        throw new AppError("Address not found", 404);
    }

    return address;
};


// Get default address
export const getDefaultAddress = async (userId) => {
    const address =
        await addressModel.findDefaultAddress(userId);

    if (!address) {
        throw new AppError(
            "No default address found",
            404
        );
    }

    return address;
};


// Create address
export const createAddress = async (userId, data) => {
    const cleanData = sanitizeData(data);

    if (data.isDefault !== undefined) {
        cleanData.isDefault = data.isDefault;
    }

    return addressModel.createAddress(
        userId,
        cleanData
    );
};


// Update address
export const updateAddress = async (
    id,
    userId,
    data
) => {
    const updates = sanitizeData(data);

    if (Object.keys(updates).length === 0) {
        throw new AppError(
            "No valid fields provided for update",
            400
        );
    }

    const address =
        await addressModel.updateAddress(
            id,
            userId,
            updates
        );

    if (!address) {
        throw new AppError("Address not found", 404);
    }

    return address;
};


// Set default address
export const setDefaultAddress = async (
    id,
    userId
) => {
    const address =
        await addressModel.setDefaultAddress(
            id,
            userId
        );

    if (!address) {
        throw new AppError("Address not found", 404);
    }

    return address;
};


// Delete address
export const deleteAddress = async (id, userId) => {
    const address =
        await addressModel.deleteAddress(
            id,
            userId
        );

    if (!address) {
        throw new AppError("Address not found", 404);
    }

    return address;
};