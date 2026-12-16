import * as addressService from "../services/address.service.js";

import asyncHandler from "../utils/asyncHandler.js";
import { matchedData } from "express-validator";


// Get all customer addresses
export const getAddresses = asyncHandler(
    async (req, res) => {
        const addresses =
            await addressService.getAddresses(
                req.user.id
            );

        res.status(200).json({
            success: true,
            message: "Addresses fetched successfully",
            count: addresses.length,
            data: addresses,
        });
    }
);


// Get single address
export const getAddress = asyncHandler(
    async (req, res) => {
        const address =
            await addressService.getAddressById(
                req.params.id,
                req.user.id
            );

        res.status(200).json({
            success: true,
            data: address,
        });
    }
);


// Get default address
export const getDefaultAddress = asyncHandler(
    async (req, res) => {
        const address =
            await addressService.getDefaultAddress(
                req.user.id
            );

        res.status(200).json({
            success: true,
            data: address,
        });
    }
);


// Create address
export const createAddress = asyncHandler(
    async (req, res) => {
        const data = matchedData(req, {
            locations: ["body"],
            includeOptionals: true,
        });

        const address =
            await addressService.createAddress(
                req.user.id,
                data
            );

        res.status(201).json({
            success: true,
            message: "Address created successfully",
            data: address,
        });
    }
);


// Update address
export const updateAddress = asyncHandler(
    async (req, res) => {
        const data = matchedData(req, {
            locations: ["body"],
            includeOptionals: true,
        });

        const address =
            await addressService.updateAddress(
                req.params.id,
                req.user.id,
                data
            );

        res.status(200).json({
            success: true,
            message: "Address updated successfully",
            data: address,
        });
    }
);


// Set default address
export const setDefaultAddress = asyncHandler(
    async (req, res) => {
        const address =
            await addressService.setDefaultAddress(
                req.params.id,
                req.user.id
            );

        res.status(200).json({
            success: true,
            message: "Default address updated successfully",
            data: address,
        });
    }
);


// Delete address
export const deleteAddress = asyncHandler(
    async (req, res) => {
        await addressService.deleteAddress(
            req.params.id,
            req.user.id
        );

        res.status(200).json({
            success: true,
            message: "Address deleted successfully",
        });
    }
);