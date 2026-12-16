import { body, param, query } from "express-validator";
import generateSlug from "../utils/generateSlug.js";


// PostgreSQL BIGINT ID validation
const validateId = (value) => {
    if (
        !/^[1-9]\d{0,18}$/.test(String(value)) ||
        BigInt(value) > 9223372036854775807n
    ) {
        throw new Error("Invalid ID");
    }

    return true;
};


// Menu item ID
export const menuIdValidator = [
    param("id").custom(validateId),
];


// Name validation
const validateName = () =>
    body("name")
        .isString()
        .bail()
        .trim()
        .isLength({ min: 2, max: 100 })
        .withMessage("Name must be 2-100 characters")
        .custom((value) => {
            if (!generateSlug(value)) {
                throw new Error("Invalid menu item name");
            }

            return true;
        });


// Price validation
const validatePrice = (field) =>
    body(field)
        .custom((value) => {
            if (
                !["number", "string"].includes(typeof value) ||
                !/^\d{1,8}(\.\d{1,2})?$/.test(String(value)) ||
                Number(value) <= 0
            ) {
                throw new Error(
                    `${field} must be a positive price with at most 2 decimal places`
                );
            }

            return true;
        });


// Strict boolean validation
const validateBoolean = (field) =>
    body(field).custom((value) => {
        if (typeof value !== "boolean") {
            throw new Error(`${field} must be true or false`);
        }

        return true;
    });


// Optional menu item fields
const optionalFields = () => [
    body("description")
        .optional({ values: "null" })
        .isString()
        .bail()
        .trim()
        .isLength({ max: 2000 }),

    validatePrice("discountPrice")
        .optional({ values: "null" }),

    body("imageUrl")
        .optional({ values: "null" })
        .isString()
        .bail()
        .isURL({
            protocols: ["http", "https"],
            require_protocol: true,
        })
        .withMessage("Invalid image URL"),

    validateBoolean("isVeg").optional(),

    validateBoolean("isAvailable").optional(),

    validateBoolean("isFeatured").optional(),

    body("preparationTime")
        .optional()
        .isInt({ min: 1, max: 1440 })
        .withMessage("Invalid preparation time")
        .toInt(),
];


// Create menu item validation
export const createMenuValidator = [
    body("categoryId").custom(validateId),

    validateName(),

    validatePrice("price"),

    ...optionalFields(),
];


// Update menu item validation
export const updateMenuValidator = [
    body("categoryId")
        .optional()
        .custom(validateId),

    validateName().optional(),

    validatePrice("price").optional(),

    ...optionalFields(),
];


// Availability validation
export const availabilityValidator = [
    validateBoolean("isAvailable"),
];


// Featured validation
export const featuredValidator = [
    validateBoolean("isFeatured"),
];


// Query parameter validation
export const menuQueryValidator = [
    query("categoryId")
        .optional()
        .custom(validateId),

    query("isVeg")
        .optional()
        .isIn(["true", "false"])
        .toBoolean(true),

    query("isFeatured")
        .optional()
        .isIn(["true", "false"])
        .toBoolean(true),

    query("search")
        .optional()
        .isString()
        .bail()
        .trim()
        .isLength({ max: 100 }),

    query("minPrice")
        .optional()
        .isFloat({ min: 0, max: 99999999.99 })
        .toFloat(),

    query("maxPrice")
        .optional()
        .isFloat({ min: 0, max: 99999999.99 })
        .toFloat(),

    query("sort")
        .optional()
        .isIn([
            "newest",
            "oldest",
            "price_asc",
            "price_desc",
            "name_asc",
            "name_desc",
        ]),

    query("page")
        .optional()
        .isInt({ min: 1, max: 1000000 })
        .toInt(),

    query("limit")
        .optional()
        .isInt({ min: 1, max: 100 })
        .toInt(),
];