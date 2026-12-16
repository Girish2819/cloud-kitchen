import { body } from "express-validator";

export const registerValidator = [
    body("name")
        .isString()
        .bail()
        .trim()
        .notEmpty()
        .withMessage("Name is required")
        .isLength({ min: 2, max: 100 })
        .withMessage("Name must be 2-100 characters"),

    body("email")
        .isString()
        .bail()
        .trim()
        .isEmail()
        .withMessage("Enter a valid email address")
        .isLength({ max: 255 })
        .customSanitizer((value) => value.toLowerCase()),

    body("phone")
        .optional({ values: "falsy" })
        .isString()
        .bail()
        .trim()
        .matches(/^[6-9]\d{9}$/)
        .withMessage("Enter a valid Indian mobile number"),

    body("password")
        .isString()
        .bail()
        .isLength({ min: 8, max: 72 })
        .withMessage("Password must be 8-72 characters")
        .custom((value) => {
            if (Buffer.byteLength(value, "utf8") > 72) {
                throw new Error("Password exceeds 72 bytes");
            }
            return true;
        })
        .matches(/[A-Z]/)
        .withMessage("Password must contain an uppercase letter")
        .matches(/[a-z]/)
        .withMessage("Password must contain a lowercase letter")
        .matches(/[0-9]/)
        .withMessage("Password must contain a number"),
];


export const loginValidator = [
    body("email")
        .isString()
        .bail()
        .trim()
        .isEmail()
        .withMessage("Enter a valid email address")
        .customSanitizer((value) => value.toLowerCase()),

    body("password")
        .isString()
        .bail()
        .notEmpty()
        .withMessage("Password is required")
        .custom((value) => {
            if (Buffer.byteLength(value, "utf8") > 72) {
                throw new Error("Invalid password length");
            }
            return true;
        }),
];