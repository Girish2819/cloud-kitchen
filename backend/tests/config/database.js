import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";

import "./setup.js";

import pool from "../../src/config/db.js";


// Verify actual PostgreSQL database identity
export async function assertTestDatabase(
    executor = pool
) {

    const result = await executor.query(`
        SELECT
            current_database() AS database_name,
            current_user AS database_user
    `);

    const database = result.rows[0];

    assert.equal(
        database.database_name,
        "cloud_kitchen_test",
        "Unsafe operation: incorrect database"
    );

    assert.equal(
        database.database_user,
        "cloud_kitchen_test_user",
        "Unsafe operation: incorrect database user"
    );

    return database;

}


// Verify database connectivity
export async function connectTestDatabase() {

    await assertTestDatabase();

    await pool.query("SELECT 1");

    console.log(
        "[TEST DATABASE] Connection verified"
    );

}


// Reset test database and restore seed data
export async function resetTestDatabase() {

    const seedSql = await readFile(
        new URL(
            "../../src/database/seeds/001_menu_seed.sql",
            import.meta.url
        ),
        "utf8"
    );

    const client = await pool.connect();

    let transactionStarted = false;
    let discardError;

    try {

        // Verify identity on the same connection
        // that will perform destructive operations
        await assertTestDatabase(client);

        await client.query("BEGIN");

        transactionStarted = true;

        await client.query(`
            TRUNCATE TABLE
                order_status_history,
                payments,
                order_items,
                orders,
                cart_items,
                carts,
                addresses,
                menu_items,
                categories,
                users
            RESTART IDENTITY
        `);

        // Restore initial menu and category records
        await client.query(seedSql);

        const result = await client.query("COMMIT");

        if (result.command !== "COMMIT") {

            throw new Error(
                "Test database reset was not committed"
            );

        }

        transactionStarted = false;

        console.log(
            "[TEST DATABASE] Reset completed"
        );

    } catch (error) {

        if (transactionStarted) {

            try {

                await client.query("ROLLBACK");

            } catch (rollbackError) {

                discardError = rollbackError;

            }

        }

        throw error;

    } finally {

        client.release(discardError);

    }

}


// Close all database connections
export async function closeTestDatabase() {

    await pool.end();

    console.log(
        "[TEST DATABASE] Connection pool closed"
    );

}


export { pool };