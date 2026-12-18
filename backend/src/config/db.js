import pg from "pg";
import env from "./env.js";

const { Pool } = pg;


// PostgreSQL connection pool
const pool = new Pool({

    host: env.DB_HOST,
    port: env.DB_PORT,
    database: env.DB_NAME,
    user: env.DB_USER,
    password: env.DB_PASSWORD,

    // Connection pool configuration
    max: env.DB_POOL_MAX,

    idleTimeoutMillis:
        env.DB_IDLE_TIMEOUT_MS,

    connectionTimeoutMillis:
        env.DB_CONNECTION_TIMEOUT_MS,

    // PostgreSQL session configuration
    statement_timeout:
        env.DB_STATEMENT_TIMEOUT_MS,

    lock_timeout:
        env.DB_LOCK_TIMEOUT_MS,

    idle_in_transaction_session_timeout:
        env.DB_IDLE_TRANSACTION_TIMEOUT_MS,

    application_name:
        env.DB_APPLICATION_NAME,

    keepAlive: true,

});


// Structured database logging
const logDatabaseEvent = (
    level,
    event,
    details = {}
) => {

    const entry = JSON.stringify({
        timestamp: new Date().toISOString(),
        level,
        event,
        ...details,
    });

    if (level === "error") {
        console.error(entry);
    } else if (level === "warn") {
        console.warn(entry);
    } else {
        console.log(entry);
    }

};


// Connection pool statistics
export const getPoolStats = () => {

    return {
        totalConnections: pool.totalCount,

        idleConnections: pool.idleCount,

        busyConnections:
            pool.totalCount - pool.idleCount,

        waitingRequests: pool.waitingCount,

        maxConnections: env.DB_POOL_MAX,
    };

};


// New database connection
pool.on("connect", () => {

    if (env.IS_DEVELOPMENT) {
        logDatabaseEvent(
            "info",
            "database_connection_created",
            getPoolStats()
        );
    }

});


// Database connection removed
pool.on("remove", () => {

    if (env.IS_DEVELOPMENT) {
        logDatabaseEvent(
            "info",
            "database_connection_removed",
            getPoolStats()
        );
    }

});


// Unexpected idle connection errors
pool.on("error", (error) => {

    logDatabaseEvent(
        "error",
        "database_pool_error",
        {
            errorName: error.name,
            errorCode: error.code ?? null,
            ...getPoolStats(),
        }
    );

});


export default pool;