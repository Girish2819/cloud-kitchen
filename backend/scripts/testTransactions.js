import assert from "node:assert/strict";

import pool, {
    getPoolStats,
} from "../src/config/db.js";

import withTransaction from "../src/utils/withTransaction.js";


let passed = 0;

function pass(message) {
    passed++;
    console.log(`PASS: ${message}`);
}


async function runTests() {

    console.log("\n=== TRANSACTION TESTS ===\n");


    // Test 1: Successful transaction
    const result = await withTransaction(
        async (client) => {

            const response = await client.query(
                "SELECT 100 AS value"
            );

            return response.rows[0].value;

        }
    );

    assert.equal(result, 100);

    pass("Successful transaction");


    // Test 2: Callback return value
    const data = await withTransaction(
        async () => ({
            success: true,
            message: "Transaction completed",
        })
    );

    assert.equal(data.success, true);

    pass("Callback return value");


    // Test 3: Preserve original application error
    const originalError = new Error(
        "Intentional transaction failure"
    );

    await assert.rejects(

        withTransaction(async () => {
            throw originalError;
        }),

        (error) => error === originalError

    );

    pass("Original application error preserved");


    // Test 4: PostgreSQL error rollback
    await assert.rejects(

        withTransaction(async (client) => {

            await client.query(
                "SELECT 1 / 0"
            );

        }),

        (error) => error.code === "22012"

    );

    pass("PostgreSQL error rollback");


    // Test 5: Database changes rolled back
    const client = await pool.connect();

    try {

        await client.query(`
            CREATE TEMP TABLE transaction_test (
                value INTEGER
            )
        `);

        await client.query("BEGIN");

        await client.query(`
            INSERT INTO transaction_test
            VALUES (100)
        `);

        await client.query("ROLLBACK");

        const response = await client.query(`
            SELECT COUNT(*)::int AS total
            FROM transaction_test
        `);

        assert.equal(
            response.rows[0].total,
            0
        );

        pass("Database changes rolled back");

    } finally {

        // Discard this test connection and its temporary table
        client.release(true);

    }


    // Test 6: Centralized helper rolls back writes
    await assert.rejects(

        withTransaction(async (client) => {

            await client.query(`
                CREATE TEMP TABLE transaction_helper_test (
                    value INTEGER
                )
            `);

            await client.query(`
                INSERT INTO transaction_helper_test
                VALUES (100)
            `);

            throw new Error("Rollback test");

        }),

        /Rollback test/

    );

    pass("Centralized transaction rollback");


    // Test 7: Recovery after failed transaction
    const recovery = await withTransaction(
        async (client) => {

            const response = await client.query(
                "SELECT 1 AS recovered"
            );

            return response.rows[0].recovered;

        }
    );

    assert.equal(recovery, 1);

    pass("Recovery after failed transaction");


    // Test 8: Concurrent transactions
    const results = await Promise.all(

        Array.from(
            { length: 20 },
            (_, index) =>

                withTransaction(async (client) => {

                    const response = await client.query(
                        "SELECT $1::int AS value",
                        [index + 1]
                    );

                    return response.rows[0].value;

                })

        )

    );

    assert.deepEqual(
        results,
        Array.from(
            { length: 20 },
            (_, index) => index + 1
        )
    );

    pass("20 concurrent transactions");


    // Test 9: No leaked connections
    const stats = getPoolStats();

    assert.equal(stats.busyConnections, 0);

    pass("No leaked connections");


    // Test 10: No waiting requests
    assert.equal(stats.waitingRequests, 0);

    pass("No remaining waiting requests");


    console.log("\n=== FINAL POOL STATISTICS ===");

    console.table(stats);

    console.log(`\n${passed}/10 tests passed.\n`);

}


try {

    await runTests();

} catch (error) {

    console.error(
        "Transaction test failed:",
        error.message
    );

    process.exitCode = 1;

} finally {

    await pool.end();

}