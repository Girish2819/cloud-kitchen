import express from "express";

import * as addressController from "../controllers/address.controller.js";

import authenticate from "../middleware/auth.middleware.js";
import authorize from "../middleware/role.middleware.js";
import validate from "../middleware/validate.middleware.js";

import {
    addressIdValidator,
    createAddressValidator,
    updateAddressValidator,
} from "../validators/address.validator.js";


const router = express.Router();


// Protect all address routes
router.use(authenticate);
router.use(authorize("customer"));


// Get all addresses
router.get(
    "/",
    addressController.getAddresses
);


// Get default address
router.get(
    "/default",
    addressController.getDefaultAddress
);


// Get single address
router.get(
    "/:id",
    addressIdValidator,
    validate,
    addressController.getAddress
);


// Create address
router.post(
    "/",
    createAddressValidator,
    validate,
    addressController.createAddress
);


// Update address
router.patch(
    "/:id",
    addressIdValidator,
    updateAddressValidator,
    validate,
    addressController.updateAddress
);


// Set default address
router.patch(
    "/:id/default",
    addressIdValidator,
    validate,
    addressController.setDefaultAddress
);


// Delete address
router.delete(
    "/:id",
    addressIdValidator,
    validate,
    addressController.deleteAddress
);


export default router;