import assert from "node:assert/strict";


// Require explicit test mode before loading the application
assert.equal(
    process.env.NODE_ENV,
    "test",
    "Automated tests require NODE_ENV=test"
);


// Load validated environment configuration
const { default: env } = await import(
    "../../src/config/env.js"
);


// Verify test environment
assert.equal(
    env.NODE_ENV,
    "test",
    "Invalid test environment"
);


// Verify database name
assert.equal(
    env.DB_NAME,
    "cloud_kitchen_test",
    "Unsafe database configuration"
);


// Verify database user
assert.equal(
    env.DB_USER,
    "cloud_kitchen_test_user",
    "Unsafe database user"
);


// Verify database host
assert.ok(
    ["localhost", "127.0.0.1", "::1"].includes(
        env.DB_HOST
    ),
    "Test database must be local"
);


assert.equal(
    env.DB_PORT,
    5432,
    "Invalid test database port"
);


console.log("[TEST SETUP] Environment safety checks passed");