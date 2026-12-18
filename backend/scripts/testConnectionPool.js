import assert from "node:assert/strict";

import pool, {
    getPoolStats,
} from "../src/config/db.js";

import env from "../src/config/env.js";


let passed = 0;


const pass = (message) => {
    passed++;
    console.log(`PASS: ${message}`);
};


async function runTests() {

    console.log("\n=== DATABASE POOL TESTS ===\n");


    // Test 1: Database connection
    const connectionResult = await pool.query(
        "SELECT 1 AS connected"
    );

    assert.equal(
        connectionResult.rows[0].connected,
        1
    );

    pass("Database connection");


    // Test 2: Session configuration
    const settings = await pool.query(`
        SELECT
            current_setting('application_name')
                AS application_name,

            current_setting('statement_timeout')
                AS statement_timeout,

            current_setting('lock_timeout')
                AS lock_timeout,

            current_setting(
                'idle_in_transaction_session_timeout'
            ) AS idle_transaction_timeout
    `);

    console.table(settings.rows);

    assert.equal(
        settings.rows[0].application_name,
        env.DB_APPLICATION_NAME
    );

    pass("Database application name");


    // Test 3: Pool configuration
    const initialStats = getPoolStats();

    assert.equal(
        initialStats.maxConnections,
        env.DB_POOL_MAX
    );

    pass("Pool maximum configuration");


    // Test 4: Concurrent database queries
    const startTime = performance.now();

    const results = await Promise.all(
        Array.from(
            { length: 30 },
            (_, index) =>
                pool.query(
                    "SELECT $1::int AS value",
                    [index + 1]
                )
        )
    );

    assert.equal(results.length, 30);

    results.forEach((result, index) => {

        assert.equal(
            result.rows[0].value,
            index + 1
        );

    });

    const duration = performance.now() - startTime;

    pass("30 concurrent database queries");

    console.log(
        `Concurrent query duration: ${duration.toFixed(2)} ms`
    );


    // Test 5: Connection limit
    const stats = getPoolStats();

    assert.ok(
        stats.totalConnections <= env.DB_POOL_MAX
    );

    pass("Pool connection limit");


    // Test 6: No waiting requests
    assert.equal(
        stats.waitingRequests,
        0
    );

    pass("No remaining waiting requests");


    // Test 7: All connections returned
    assert.equal(
        stats.busyConnections,
        0
    );

    pass("All connections returned to pool");


    // Test 8: Statement timeout enforcement
    const client = await pool.connect();

    let discardError;

    try {

        await client.query("BEGIN");

        await client.query(
            "SET LOCAL statement_timeout = '100ms'"
        );

        await assert.rejects(
            client.query("SELECT pg_sleep(0.5)"),
            (error) => error.code === "57014"
        );

        pass("Statement timeout enforcement");

    } finally {

        try {
            await client.query("ROLLBACK");
        } catch (error) {
            discardError = error;
            throw error;
        } finally {
            client.release(discardError);
        }

    }


    // Test 9: Pool recovery after timeout
    const recovery = await pool.query(
        "SELECT 1 AS recovered"
    );

    assert.equal(
        recovery.rows[0].recovered,
        1
    );

    pass("Pool recovery after query timeout");


    // Test 10: Final connection state
    const finalStats = getPoolStats();

    assert.equal(
        finalStats.busyConnections,
        0
    );

    assert.equal(
        finalStats.waitingRequests,
        0
    );

    pass("Final connection state");


    console.log("\n=== FINAL POOL STATISTICS ===");

    console.table(finalStats);

    console.log(`\n${passed}/10 tests passed.\n`);

}


try {

    await runTests();

} catch (error) {

    console.error("Pool test failed:", error.message);

    process.exitCode = 1;

} finally {

    await pool.end();

}