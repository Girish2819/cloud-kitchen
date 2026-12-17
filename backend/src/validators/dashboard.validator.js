import { query } from "express-validator";


// Validate result limit
export const limitValidator = [

    query("limit")
        .optional()
        .isString()
        .bail()
        .isInt({
            min: 1,
            max: 100,
        })
        .withMessage(
            "Limit must be between 1 and 100"
        )
        .toInt(),

];


// Validate daily sales date range
export const daysValidator = [

    query("days")
        .optional()
        .isString()
        .bail()
        .isInt({
            min: 1,
            max: 365,
        })
        .withMessage(
            "Days must be between 1 and 365"
        )
        .toInt(),

];