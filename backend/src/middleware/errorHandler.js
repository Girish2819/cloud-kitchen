// ===============================
// GLOBAL ERROR HANDLER
// ===============================

export default function errorHandler(
    err,
    req,
    res,
    next
) {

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

    const isDevelopment =
        process.env.NODE_ENV === "development";


    // ===============================
    // MALFORMED JSON
    // ===============================

    if (err.type === "entity.parse.failed") {

        statusCode = 400;
        message = "Invalid JSON request body";

    }


    // ===============================
    // PAYLOAD TOO LARGE
    // ===============================

    else if (err.type === "entity.too.large") {

        statusCode = 413;
        message = "Request payload is too large";

    }


    // ===============================
    // POSTGRESQL ERRORS
    // ===============================

    else if (err.code === "23505") {

        statusCode = 409;
        message = "A record with these details already exists";

    }

    else if (err.code === "23503") {

        statusCode = 409;
        message = "Operation conflicts with related records";

    }

    else if (err.code === "23514") {

        statusCode = 400;
        message = "Provided data violates a database constraint";

    }


    // ===============================
    // SERVER ERROR SANITIZATION
    // ===============================

    if (statusCode >= 500) {

        message = "Internal server error";

    }


    // ===============================
    // ERROR LOGGING
    // ===============================

    if (isDevelopment) {

        console.error({
            method: req.method,
            path: req.path,
            statusCode,
            error: err.message,
            code: err.code,
            stack: err.stack,
        });

    } else if (statusCode >= 500) {

        console.error({
            method: req.method,
            path: req.path,
            statusCode,
            errorName: err.name,
            errorCode: err.code,
            timestamp: new Date().toISOString(),
        });

    }


    // ===============================
    // ERROR RESPONSE
    // ===============================

    return res.status(statusCode).json({

        success: false,

        message,

    });

}