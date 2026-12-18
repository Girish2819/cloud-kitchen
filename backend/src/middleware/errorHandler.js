import env from "../config/env.js";

export default function errorHandler(err, req, res, next) {

    if (res.headersSent) {
        return next(err);
    }

    let statusCode = Number(
        err.statusCode || err.status || 500
    );

    if (
        !Number.isInteger(statusCode) ||
        statusCode < 400 ||
        statusCode > 599
    ) {
        statusCode = 500;
    }

    let message = err.message || "Request failed";

    // Invalid JSON
    if (err.type === "entity.parse.failed") {
        statusCode = 400;
        message = "Invalid JSON request body";
    }

    // Oversized request
    if (err.type === "entity.too.large") {
        statusCode = 413;
        message = "Request payload is too large";
    }

    // PostgreSQL unique constraint violation
    if (err.code === "23505") {
        statusCode = 409;
        message = "A record with these details already exists";
    }

    // PostgreSQL foreign key violation
    if (err.code === "23503") {
        statusCode = 409;
        message = "Operation conflicts with related records";
    }

    // PostgreSQL check constraint violation
    if (err.code === "23514") {
        statusCode = 400;
        message = "Invalid data provided";
    }

    // Hide internal server details
    if (statusCode >= 500) {
        message = "Internal server error";
    }

    // Structured error logging
    if (env.IS_DEVELOPMENT || statusCode >= 500) {

        const log = {

            timestamp: new Date().toISOString(),

            level: statusCode >= 500 ? "error" : "warn",

            event: "http_error",

            requestId: req.requestId,

            method: req.method,

            path: req.originalUrl.split("?")[0],

            statusCode,

            errorName: err.name,

            errorCode: err.code ?? null,

        };

        console.error(JSON.stringify(log));

    }

    return res.status(statusCode).json({

        success: false,

        message,

        requestId: req.requestId,

    });

}