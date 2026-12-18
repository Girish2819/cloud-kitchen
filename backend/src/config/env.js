import dotenv from "dotenv";
import { fileURLToPath } from "node:url";


// Determine environment mode
const isTestMode = process.env.NODE_ENV === "test";


// Select the correct environment file
const envFile = fileURLToPath(
    new URL(
        isTestMode ? "../../.env.test" : "../../.env",
        import.meta.url
    )
);


// Load environment variables
const envResult = dotenv.config({
    path: envFile,
    override: isTestMode,
    quiet: true,
});


// Validate test environment configuration
if (isTestMode) {

    if (envResult.error) {
        throw new Error(
            "Unable to load .env.test"
        );
    }

    if (envResult.parsed?.NODE_ENV !== "test") {
        throw new Error(
            ".env.test must define NODE_ENV=test"
        );
    }

    const requiredTestVariables = [
        "NODE_ENV",
        "PORT",
        "DB_HOST",
        "DB_PORT",
        "DB_NAME",
        "DB_USER",
        "DB_PASSWORD",
        "JWT_SECRET",
        "CLIENT_URL",
    ];

    for (const name of requiredTestVariables) {

        if (!envResult.parsed?.[name]?.trim()) {
            throw new Error(
                `${name} must be defined in .env.test`
            );
        }

    }

}

const errors = [];


// Required string validation
function requiredString(name) {
    const value = process.env[name];

    if (typeof value !== "string" || !value.trim()) {
        errors.push(`${name} is required`);
        return "";
    }

    return value;
}


// Port validation
function parsePort(name, defaultValue) {
    const rawValue = process.env[name] ?? defaultValue;
    const value = Number(rawValue);

    if (
        !/^\d+$/.test(String(rawValue)) ||
        !Number.isInteger(value) ||
        value < 1 ||
        value > 65535
    ) {
        errors.push(
            `${name} must be a valid port between 1 and 65535`
        );
    }

    return value;
}
// Integer configuration validation
function parseInteger(name, defaultValue, min, max) {
    const rawValue = process.env[name] ?? defaultValue;
    const value = Number(rawValue);

    if (
        !/^\d+$/.test(String(rawValue)) ||
        !Number.isSafeInteger(value) ||
        value < min ||
        value > max
    ) {
        errors.push(
            `${name} must be an integer between ${min} and ${max}`
        );
    }

    return value;
}

// Application environment
const nodeEnv = process.env.NODE_ENV || "development";

if (!["development", "production", "test"].includes(nodeEnv)) {
    errors.push(
        "NODE_ENV must be development, production or test"
    );
}


// Server configuration
const port = parsePort("PORT", 5000);
const trustProxyHops = parseInteger("TRUST_PROXY_HOPS", 0, 0, 1);


// Database configuration
const dbHost = requiredString("DB_HOST");
const dbPort = parsePort("DB_PORT", 5432);
const dbName = requiredString("DB_NAME");
const dbUser = requiredString("DB_USER");
const dbPassword = requiredString("DB_PASSWORD");
// Test database safety guards
if (isTestMode || nodeEnv === "test") {

    if (!isTestMode || nodeEnv !== "test") {
        errors.push(
            "Test mode must be explicitly enabled"
        );
    }

    if (dbName !== "cloud_kitchen_test") {
        errors.push(
            "Test mode must use cloud_kitchen_test"
        );
    }

    if (dbUser !== "cloud_kitchen_test_user") {
        errors.push(
            "Test mode must use cloud_kitchen_test_user"
        );
    }

    if (!["localhost", "127.0.0.1", "::1"].includes(dbHost)) {
        errors.push(
            "Test database must be hosted locally"
        );
    }

    if (dbPort !== 5432) {
        errors.push(
            "Test database must use PostgreSQL port 5432"
        );
    }

} else {

    if (
        dbName === "cloud_kitchen_test" ||
        dbUser === "cloud_kitchen_test_user"
    ) {
        errors.push(
            "Test database cannot be used outside test mode"
        );
    }

}


// Database connection pool configuration
const dbPoolMax = parseInteger(
    "DB_POOL_MAX", 10, 1, 100
);

const dbIdleTimeoutMs = parseInteger(
    "DB_IDLE_TIMEOUT_MS", 30000, 1000, 600000
);

const dbConnectionTimeoutMs = parseInteger(
    "DB_CONNECTION_TIMEOUT_MS", 5000, 100, 60000
);

const dbStatementTimeoutMs = parseInteger(
    "DB_STATEMENT_TIMEOUT_MS", 15000, 1000, 300000
);

const dbLockTimeoutMs = parseInteger(
    "DB_LOCK_TIMEOUT_MS", 5000, 100, 60000
);

const dbIdleTransactionTimeoutMs = parseInteger(
    "DB_IDLE_TRANSACTION_TIMEOUT_MS",
    30000,
    1000,
    600000
);

const dbApplicationName =
    process.env.DB_APPLICATION_NAME ?? "cloud-kitchen-api";

if (!/^[a-zA-Z0-9_-]{1,63}$/.test(dbApplicationName)) {
    errors.push(
        "DB_APPLICATION_NAME must contain 1-63 letters, numbers, underscores or hyphens"
    );
}

if (dbLockTimeoutMs >= dbStatementTimeoutMs) {
    errors.push(
        "DB_LOCK_TIMEOUT_MS must be less than DB_STATEMENT_TIMEOUT_MS"
    );
}

// Frontend URL validation
const clientUrl = requiredString("CLIENT_URL");

try {
    const url = new URL(clientUrl);

    if (!["http:", "https:"].includes(url.protocol)) {
        throw new Error();
    }

    if (clientUrl !== url.origin) {
        throw new Error();
    }

    if (nodeEnv === "production" && url.protocol !== "https:") {
        errors.push("CLIENT_URL must use HTTPS in production");
    }

} catch {
    errors.push(
        "CLIENT_URL must be a valid HTTP or HTTPS origin"
    );
}


// JWT configuration
const jwtSecret = requiredString("JWT_SECRET");

if (jwtSecret && Buffer.byteLength(jwtSecret) < 32) {
    errors.push("JWT_SECRET must contain at least 32 bytes");
}

const jwtExpiresIn = process.env.JWT_EXPIRES_IN || "1h";

const expiryMatch = jwtExpiresIn.match(/^([1-9]\d*)(s|m|h|d)$/);

if (!expiryMatch) {
    errors.push(
        "JWT_EXPIRES_IN must use a duration such as 30m, 1h or 7d"
    );
} else {
    const units = {
        s: 1,
        m: 60,
        h: 3600,
        d: 86400,
    };

    const seconds =
        Number(expiryMatch[1]) * units[expiryMatch[2]];

    if (!Number.isSafeInteger(seconds) || seconds > 604800) {
        errors.push(
            "JWT_EXPIRES_IN must not exceed 7 days"
        );
    }
}


// Stop startup if configuration is invalid
if (errors.length > 0) {
    throw new Error(
        `Invalid environment configuration:\n- ${errors.join("\n- ")}`
    );
}


// Centralized configuration
const env = Object.freeze({

    NODE_ENV: nodeEnv,

    PORT: port,
    TRUST_PROXY_HOPS: trustProxyHops,

    DB_HOST: dbHost,
    DB_PORT: dbPort,
    DB_NAME: dbName,
    DB_USER: dbUser,
    DB_PASSWORD: dbPassword,
    DB_POOL_MAX: dbPoolMax,
DB_IDLE_TIMEOUT_MS: dbIdleTimeoutMs,
DB_CONNECTION_TIMEOUT_MS: dbConnectionTimeoutMs,
DB_STATEMENT_TIMEOUT_MS: dbStatementTimeoutMs,
DB_LOCK_TIMEOUT_MS: dbLockTimeoutMs,
DB_IDLE_TRANSACTION_TIMEOUT_MS: dbIdleTransactionTimeoutMs,
DB_APPLICATION_NAME: dbApplicationName,

    CLIENT_URL: clientUrl,

    JWT_SECRET: jwtSecret,
    JWT_EXPIRES_IN: jwtExpiresIn,

    IS_DEVELOPMENT: nodeEnv === "development",
    IS_PRODUCTION: nodeEnv === "production",
    IS_TEST: nodeEnv === "test",

});

export default env;
