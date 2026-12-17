import {
    body,
    param,
    query,
} from "express-validator";


const ORDER_STATUSES = [
    "pending",
    "confirmed",
    "preparing",
    "ready",
    "out_for_delivery",
    "delivered",
    "cancelled",
];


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


// Validate order ID
export const orderIdValidator = [
    param("id").custom(validateId),
];


// Place order validation
export const placeOrderValidator = [
    body("addressId")
        .custom(validateId)
        .bail()
        .customSanitizer((value) => String(value)),

    body("paymentMethod")
        .optional()
        .isString()
        .bail()
        .isIn(["cod"])
        .withMessage(
            "Only Cash on Delivery is currently supported"
        ),

    body("customerNote")
        .optional({ values: "null" })
        .isString()
        .bail()
        .trim()
        .isLength({ max: 500 })
        .withMessage(
            "Customer note cannot exceed 500 characters"
        ),
];


// Cancel order validation
export const cancelOrderValidator = [
    body("reason")
        .optional()
        .isString()
        .bail()
        .trim()
        .isLength({ min: 3, max: 500 })
        .withMessage(
            "Cancellation reason must be 3 to 500 characters"
        ),
];


// Admin status update validation
export const updateOrderStatusValidator = [
    body("status")
        .isString()
        .bail()
        .isIn(ORDER_STATUSES)
        .withMessage("Invalid order status"),

    body("note")
        .optional()
        .isString()
        .bail()
        .trim()
        .isLength({ max: 500 })
        .withMessage(
            "Note cannot exceed 500 characters"
        ),
];


// Order listing query validation
export const orderQueryValidator = [
    query("page")
        .optional()
        .isString()
        .bail()
        .isInt({ min: 1, max: 1000000 })
        .toInt(),

    query("limit")
        .optional()
        .isString()
        .bail()
        .isInt({ min: 1, max: 100 })
        .toInt(),

    query("status")
        .optional()
        .isString()
        .bail()
        .isIn(ORDER_STATUSES),

    query("search")
        .optional()
        .isString()
        .bail()
        .trim()
        .isLength({ max: 100 }),
];
