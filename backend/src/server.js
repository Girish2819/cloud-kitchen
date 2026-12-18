import env from "./config/env.js";
import app from "./app.js";
import pool from "./config/db.js";
import { createServer } from "node:http";

let server = null;
let isShuttingDown = false;

const SHUTDOWN_TIMEOUT = 15000;


// Structured system logging
const log = (level, event, details = {}) => {

    const output = JSON.stringify({

        timestamp: new Date().toISOString(),

        level,

        event,

        ...details,

    });

    if (level === "error") {
        console.error(output);
    } else if (level === "warn") {
        console.warn(output);
    } else {
        console.log(output);
    }

};


// Graceful shutdown
const shutdown = async (signal, exitCode = 0) => {

    if (isShuttingDown) {
        return;
    }

    isShuttingDown = true;

    log("info", "shutdown_started", {
        signal,
    });

    // Prevent indefinite shutdown
    const forceShutdownTimer = setTimeout(() => {

        log("error", "shutdown_timeout", {
            timeoutMs: SHUTDOWN_TIMEOUT,
        });

        process.exit(1);

    }, SHUTDOWN_TIMEOUT);

    try {

        // Stop accepting new HTTP connections
        if (server?.listening) {

            await new Promise((resolve, reject) => {

                server.close((error) => {

                    if (error) {
                        reject(error);
                    } else {
                        resolve();
                    }

                });

            });

            log("info", "http_server_closed");

        }

        // Close PostgreSQL connections
        await pool.end();

        log("info", "database_pool_closed");

        clearTimeout(forceShutdownTimer);

        log("info", "shutdown_completed", {
            exitCode,
        });

        process.exit(exitCode);

    } catch (error) {

        clearTimeout(forceShutdownTimer);

        log("error", "shutdown_failed", {
            errorName: error.name,
            errorCode: error.code ?? null,
        });

        process.exit(1);

    }

};


// Start HTTP server
// Start HTTP server
const startServer = async () => {

    try {

        await pool.query("SELECT 1");

        if (isShuttingDown) {
            return;
        }

        log("info", "database_connected");


        // Create native HTTP server
        server = createServer(app);


        // Handle server errors
        server.on("error", (error) => {

            log("error", "http_server_error", {
                errorName: error.name,
                errorCode: error.code ?? null,
            });

            void shutdown("HTTP_SERVER_ERROR", 1);

        });


        // Log only after successful startup
        server.once("listening", () => {

            if (isShuttingDown) {
                return;
            }

            log("info", "server_started", {

                port: env.PORT,

                environment: env.NODE_ENV,

                url: `http://localhost:${env.PORT}`,

            });

        });


        // Start accepting connections
        server.listen(env.PORT);

    } catch (error) {

        log("error", "server_startup_failed", {

            errorName: error.name,

            errorCode: error.code ?? null,

        });

        await shutdown("STARTUP_FAILURE", 1);

    }

};

// Operating system signals
process.on("SIGTERM", () => {

    void shutdown("SIGTERM");

});

process.on("SIGINT", () => {

    void shutdown("SIGINT");

});


// Unexpected synchronous errors
process.on("uncaughtException", (error) => {

    log("error", "uncaught_exception", {
        errorName: error.name,
        errorCode: error.code ?? null,
    });

    void shutdown("UNCAUGHT_EXCEPTION", 1);

});


// Unhandled asynchronous errors
process.on("unhandledRejection", (reason) => {

    log("error", "unhandled_rejection", {
        errorName: reason?.name ?? "UnknownError",
        errorCode: reason?.code ?? null,
    });

    void shutdown("UNHANDLED_REJECTION", 1);

});


startServer();