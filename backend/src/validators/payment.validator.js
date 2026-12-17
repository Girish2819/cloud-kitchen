import { param, query } from "express-validator";

const PAYMENT_STATUSES = [
    "pending",
    "processing",
    "paid",
    "failed",
    "refunded",
    "partially_refunded",
];

const PAYMENT_METHODS = [
    "cod",
    "upi",
    "card",
    "net_banking",
];

export const adminPaymentQueryValidator = [

    query("page")
        .optional()
        .isString()
        .bail()
        .isInt({ min: 1, max: 1000000 })
        .withMessage("Invalid page number")
        .toInt(),

    query("limit")
        .optional()
        .isString()
        .bail()
        .isInt({ min: 1, max: 100 })
        .withMessage("Limit must be between 1 and 100")
        .toInt(),

    query("status")
        .optional()
        .isString()
        .bail()
        .isIn(PAYMENT_STATUSES)
        .withMessage("Invalid payment status"),

    query("paymentMethod")
        .optional()
        .isString()
        .bail()
        .isIn(PAYMENT_METHODS)
        .withMessage("Invalid payment method"),

    query("search")
        .optional()
        .isString()
        .bail()
        .trim()
        .isLength({ max: 100 })
        .withMessage(
            "Search cannot exceed 100 characters"
        ),

];
// Validate PostgreSQL BIGINT ID
const validateId = (value) => {

    if (
        typeof value !== "string" ||
        !/^[1-9]\d{0,18}$/.test(value)
    ) {
        return false;
    }

    return BigInt(value) <= 9223372036854775807n;

};


// Validate payment ID
export const paymentIdValidator = [

    param("id")
        .custom(validateId)
        .withMessage("Invalid payment ID"),

];


// Validate order ID
export const orderIdValidator = [

    param("orderId")
        .custom(validateId)
        .withMessage("Invalid order ID"),

];