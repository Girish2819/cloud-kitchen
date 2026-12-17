import { rateLimit } from "express-rate-limit";


// ===============================
// GENERAL API RATE LIMITER
// ===============================

export const apiLimiter = rateLimit({

    windowMs: 60 * 1000,

    limit: 300,

    standardHeaders: "draft-7",

    legacyHeaders: false,

    message: {
        success: false,
        message: "Too many requests. Please try again later.",
    },

});


// ===============================
// LOGIN RATE LIMITER
// ===============================

export const loginLimiter = rateLimit({

    windowMs: 15 * 60 * 1000,

    limit: 10,

    standardHeaders: "draft-7",

    legacyHeaders: false,

    skipSuccessfulRequests: true,

    message: {
        success: false,
        message: "Too many login attempts. Please try again after 15 minutes.",
    },

});


// ===============================
// REGISTRATION RATE LIMITER
// ===============================

export const registerLimiter = rateLimit({

    windowMs: 60 * 60 * 1000,

    limit: 5,

    standardHeaders: "draft-7",

    legacyHeaders: false,

    message: {
        success: false,
        message: "Too many registration attempts. Please try again after one hour.",
    },

});