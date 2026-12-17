import { body, param } from "express-validator";


// Validate PostgreSQL BIGINT ID
const validateId = (value) => {
    if (
        !["string", "number"].includes(typeof value) ||
        (
            typeof value === "number" &&
            !Number.isSafeInteger(value)
        ) ||
        !/^[1-9]\d{0,18}$/.test(String(value)) ||
        BigInt(value) > 9223372036854775807n
    ) {
        throw new Error("Invalid ID");
    }

    return true;
};


// Validate cart item ID
export const cartItemIdValidator = [
    param("id").custom(validateId),
];


// Reusable quantity validation
const validateQuantity = () =>
    body("quantity")
        .custom((value) => {
            if (
                !Number.isInteger(value) ||
                value < 1 ||
                value > 99
            ) {
                throw new Error(
                    "Quantity must be an integer between 1 and 99"
                );
            }

            return true;
        });


// Add item to cart
export const addCartItemValidator = [
    body("menuItemId")
        .custom(validateId)
        .bail()
        .customSanitizer((value) => String(value)),

    validateQuantity().optional(),
];


// Update cart item quantity
export const updateCartItemValidator = [
    validateQuantity(),
];