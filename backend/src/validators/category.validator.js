import { body, param } from "express-validator";

import generateSlug from "../utils/generateSlug.js";


// Validate category ID
export const categoryIdValidator = [
    param("id")
        .matches(/^[1-9]\d{0,18}$/)
        .withMessage("Invalid category ID")
        .bail()
        .custom((value) => {
            if (BigInt(value) > 9223372036854775807n) {
                throw new Error("Invalid category ID");
            }

            return true;
        }),
];


// Reusable name validation
const validateName = () =>
    body("name")
        .isString()
        .bail()
        .trim()
        .isLength({ min: 2, max: 100 })
        .withMessage("Name must be 2-100 characters")
        .custom((value) => {
            if (!generateSlug(value)) {
                throw new Error("Invalid category name");
            }

            return true;
        });


// Create category validation
export const createCategoryValidator = [
    validateName(),

    body("description")
        .optional({ nullable: true })
        .isString()
        .bail()
        .trim()
        .isLength({ max: 1000 })
        .withMessage("Description is too long"),

    body("imageUrl")
        .optional({ nullable: true })
        .isString()
        .bail()
        .isURL({
            protocols: ["http", "https"],
            require_protocol: true,
        })
        .withMessage("Enter a valid image URL"),

    body("displayOrder")
        .optional()
        .isInt({ min: 0, max: 2147483647 })
        .withMessage("Display order must be a non-negative integer")
        .toInt(),
];


// Update category validation
export const updateCategoryValidator = [
    validateName().optional(),

    body("description")
        .optional({ nullable: true })
        .isString()
        .bail()
        .trim()
        .isLength({ max: 1000 }),

    body("imageUrl")
        .optional({ nullable: true })
        .isString()
        .bail()
        .isURL({
            protocols: ["http", "https"],
            require_protocol: true,
        })
        .withMessage("Enter a valid image URL"),

    body("displayOrder")
        .optional()
        .isInt({ min: 0, max: 2147483647 })
        .toInt(),
];


// Category status validation
export const categoryStatusValidator = [
    body("isActive")
        .custom((value) => {
            if (typeof value !== "boolean") {
                throw new Error(
                    "isActive must be true or false"
                );
            }

            return true;
        }),
];