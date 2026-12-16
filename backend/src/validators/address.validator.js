import { body, param } from "express-validator";


// Validate PostgreSQL BIGINT address ID
export const addressIdValidator = [
    param("id")
        .matches(/^[1-9]\d{0,18}$/)
        .withMessage("Invalid address ID")
        .bail()
        .custom((value) => {
            if (BigInt(value) > 9223372036854775807n) {
                throw new Error("Invalid address ID");
            }

            return true;
        }),
];


// Reusable text validation
const validateText = (field, min, max) =>
    body(field)
        .isString()
        .withMessage(`${field} must be a string`)
        .bail()
        .trim()
        .isLength({ min, max })
        .withMessage(
            `${field} must contain ${min}-${max} characters`
        );


// Validate address label
const validateLabel = () =>
    body("label")
        .isString()
        .bail()
        .trim()
        .toLowerCase()
        .isIn(["home", "office", "other"])
        .withMessage(
            "Label must be home, office or other"
        );


// Validate Indian mobile number
const validatePhone = () =>
    body("phone")
        .isString()
        .bail()
        .trim()
        .matches(/^[6-9]\d{9}$/)
        .withMessage(
            "Enter a valid 10-digit Indian mobile number"
        );


// Validate Indian PIN code
const validatePincode = () =>
    body("pincode")
        .isString()
        .bail()
        .trim()
        .matches(/^[1-9]\d{5}$/)
        .withMessage(
            "Enter a valid 6-digit PIN code"
        );


// Create address validation
export const createAddressValidator = [
    validateLabel().optional(),

    validateText("fullName", 2, 100),

    validatePhone(),

    validateText("addressLine1", 5, 255),

    validateText("addressLine2", 0, 255)
        .optional({ values: "null" }),

    validateText("landmark", 0, 150)
        .optional({ values: "null" }),

    validateText("city", 2, 100),

    validateText("state", 2, 100),

    validatePincode(),

    body("isDefault")
        .optional()
        .custom((value) => {
            if (typeof value !== "boolean") {
                throw new Error(
                    "isDefault must be true or false"
                );
            }

            return true;
        }),
];


// Update address validation
export const updateAddressValidator = [
    validateLabel().optional(),

    validateText("fullName", 2, 100).optional(),

    validatePhone().optional(),

    validateText("addressLine1", 5, 255).optional(),

    validateText("addressLine2", 0, 255)
        .optional({ values: "null" }),

    validateText("landmark", 0, 150)
        .optional({ values: "null" }),

    validateText("city", 2, 100).optional(),

    validateText("state", 2, 100).optional(),

    validatePincode().optional(),
];