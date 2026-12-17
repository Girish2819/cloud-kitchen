import { param } from "express-validator";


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