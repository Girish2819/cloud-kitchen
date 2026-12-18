import {
    describe,
    it,
    before,
    after,
} from "node:test";

import assert from "node:assert/strict";

import {
    connectTestDatabase,
    resetTestDatabase,
    closeTestDatabase,
    pool,
} from "../config/database.js";

import withTransaction from "../../src/utils/withTransaction.js";


describe("ACID Transactions and Database Recovery", () => {

    let menuItemId;
    let originalPrice;

    const getPrice = async () => {

        const result = await pool.query(
            `
            SELECT price
            FROM menu_items
            WHERE id = $1
            `,
            [menuItemId]
        );

        return result.rows[0].price;

    };


    before(async () => {

        await connectTestDatabase();
        await resetTestDatabase();

        const result = await pool.query(`
            SELECT id, price
            FROM menu_items
            WHERE slug = 'chicken-biryani'
        `);

        assert.equal(result.rowCount, 1);

        menuItemId = result.rows[0].id;
        originalPrice = result.rows[0].price;

    });


    after(async () => {

        await closeTestDatabase();

    });


    // ========================================
    // SUCCESSFUL TRANSACTIONS
    // ========================================

    it("should execute a successful transaction", async () => {

        const result = await withTransaction(
            async client => {

                return client.query(
                    "SELECT 100 AS value"
                );

            }
        );

        assert.equal(result.rows[0].value, 100);

    });


    it("should return the transaction callback result", async () => {

        const result = await withTransaction(
            async () => ({
                success: true,
                message: "Transaction completed",
            })
        );

        assert.deepEqual(result, {
            success: true,
            message: "Transaction completed",
        });

    });


    it("should persist committed database changes", async () => {

        try {

            await withTransaction(async client => {

                await client.query(
                    `
                    UPDATE menu_items
                    SET price = price + 10
                    WHERE id = $1
                    `,
                    [menuItemId]
                );

            });

            assert.equal(
                Number(await getPrice()),
                Number(originalPrice) + 10
            );

        } finally {

            await pool.query(
                `
                UPDATE menu_items
                SET price = $1
                WHERE id = $2
                `,
                [originalPrice, menuItemId]
            );

        }

    });


    // ========================================
    // TRANSACTION ROLLBACK
    // ========================================

    it("should roll back changes after application errors", async () => {

        await assert.rejects(

            withTransaction(async client => {

                await client.query(
                    `
                    UPDATE menu_items
                    SET price = price + 100
                    WHERE id = $1
                    `,
                    [menuItemId]
                );

                throw new Error(
                    "Intentional rollback test"
                );

            }),

            /Intentional rollback test/

        );

        assert.equal(
            await getPrice(),
            originalPrice
        );

    });


    it("should roll back multiple successful writes after a later SQL failure", async () => {

        const before = await pool.query(`
            SELECT id, price
            FROM menu_items
            ORDER BY id
        `);

        await assert.rejects(

            withTransaction(async client => {

                await client.query(`
                    UPDATE menu_items
                    SET price = price + 100
                `);

                await client.query(`
                    UPDATE menu_items
                    SET price = price + 50
                `);

                await client.query(
                    "SELECT 1 / 0"
                );

            }),

            error => error.code === "22012"

        );

        const after = await pool.query(`
            SELECT id, price
            FROM menu_items
            ORDER BY id
        `);

        assert.deepEqual(
            after.rows,
            before.rows
        );

    });


    it("should roll back inserted records after failure", async () => {

        await assert.rejects(

            withTransaction(async client => {

                await client.query(`
                    INSERT INTO categories (
                        name,
                        slug
                    )
                    VALUES (
                        'Rollback Test Category',
                        'rollback-test-category'
                    )
                `);

                throw new Error(
                    "Rollback inserted category"
                );

            }),

            /Rollback inserted category/

        );

        const result = await pool.query(`
            SELECT id
            FROM categories
            WHERE slug = 'rollback-test-category'
        `);

        assert.equal(result.rowCount, 0);

    });


    it("should roll back deleted records after failure", async () => {

        const before = await pool.query(`
            SELECT *
            FROM menu_items
            ORDER BY id
        `);

        await assert.rejects(

            withTransaction(async client => {

                await client.query(
                    `
                    DELETE FROM menu_items
                    WHERE id = $1
                    `,
                    [menuItemId]
                );

                throw new Error(
                    "Rollback deleted item"
                );

            }),

            /Rollback deleted item/

        );

        const after = await pool.query(`
            SELECT *
            FROM menu_items
            ORDER BY id
        `);

        assert.deepEqual(
            after.rows,
            before.rows
        );

    });


    // ========================================
    // DATABASE CONSTRAINTS
    // ========================================

    it("should reject invalid prices and roll back earlier changes", async () => {

        await assert.rejects(

            withTransaction(async client => {

                await client.query(
                    `
                    UPDATE menu_items
                    SET price = price + 100
                    WHERE id = $1
                    `,
                    [menuItemId]
                );

                await client.query(
                    `
                    UPDATE menu_items
                    SET price = -100
                    WHERE id = $1
                    `,
                    [menuItemId]
                );

            }),

            error => error.code === "23514"

        );

        assert.equal(
            await getPrice(),
            originalPrice
        );

    });


    it("should reject duplicate unique values", async () => {

        await assert.rejects(

            withTransaction(async client => {

                await client.query(`
                    INSERT INTO categories (
                        name,
                        slug
                    )
                    VALUES (
                        'Biryani',
                        'biryani'
                    )
                `);

            }),

            error => error.code === "23505"

        );

        const result = await pool.query(`
            SELECT id
            FROM categories
            WHERE slug = 'biryani'
        `);

        assert.equal(result.rowCount, 1);

    });


    it("should preserve foreign key constraints", async () => {

        await assert.rejects(

            withTransaction(async client => {

                await client.query(
                    `
                    UPDATE menu_items
                    SET category_id = 999999999
                    WHERE id = $1
                    `,
                    [menuItemId]
                );

            }),

            error => error.code === "23503"

        );

    });


    // ========================================
    // ERROR PROPAGATION
    // ========================================

    it("should preserve the original application error", async () => {

        const originalError = new Error(
            "Original transaction error"
        );

        await assert.rejects(

            withTransaction(async () => {

                throw originalError;

            }),

            error => error === originalError

        );

    });


    it("should reject transactions with swallowed SQL errors", async () => {

        await assert.rejects(

            withTransaction(async client => {

                await client.query(
                    `
                    UPDATE menu_items
                    SET price = price + 100
                    WHERE id = $1
                    `,
                    [menuItemId]
                );

                try {

                    await client.query(
                        "SELECT 1 / 0"
                    );

                } catch {

                    // Deliberately swallow SQL error.
                    // PostgreSQL transaction is aborted.

                }

                return {
                    success: true,
                };

            })

        );

        assert.equal(
            await getPrice(),
            originalPrice
        );

    });


    // ========================================
    // TRANSACTION ISOLATION
    // ========================================

    it("should prevent dirty reads of uncommitted changes", async () => {

        const writer = await pool.connect();

        try {

            await writer.query("BEGIN");

            await writer.query(
                `
                UPDATE menu_items
                SET price = price + 500
                WHERE id = $1
                `,
                [menuItemId]
            );

            const reader = await pool.query(
                `
                SELECT price
                FROM menu_items
                WHERE id = $1
                `,
                [menuItemId]
            );

            assert.equal(
                reader.rows[0].price,
                originalPrice
            );

        } finally {

            try {

                await writer.query("ROLLBACK");

            } finally {

                writer.release();

            }

        }

        assert.equal(
            await getPrice(),
            originalPrice
        );

    });


    it("should preserve concurrent transactional increments", async () => {

        try {

            const results = await Promise.allSettled(

                Array.from(
                    { length: 20 },
                    () => withTransaction(
                        async client => {

                            await client.query(
                                `
                                UPDATE menu_items
                                SET price = price + 1
                                WHERE id = $1
                                `,
                                [menuItemId]
                            );

                        }
                    )
                )

            );

            assert.equal(
                results.filter(
                    result =>
                        result.status === "fulfilled"
                ).length,
                20
            );

            assert.equal(
                Number(await getPrice()),
                Number(originalPrice) + 20
            );

        } finally {

            await pool.query(
                `
                UPDATE menu_items
                SET price = $1
                WHERE id = $2
                `,
                [originalPrice, menuItemId]
            );

        }

    });


    // ========================================
    // DATABASE LOCK TIMEOUT
    // ========================================

    it("should handle database lock timeout safely", async () => {

        const blocker = await pool.connect();

        try {

            await blocker.query("BEGIN");

            await blocker.query(
                `
                SELECT id
                FROM menu_items
                WHERE id = $1
                FOR UPDATE
                `,
                [menuItemId]
            );

            await assert.rejects(

                withTransaction(async client => {

                    await client.query(`
                        SET LOCAL lock_timeout = '100ms'
                    `);

                    await client.query(
                        `
                        UPDATE menu_items
                        SET price = price + 100
                        WHERE id = $1
                        `,
                        [menuItemId]
                    );

                }),

                error => error.code === "55P03"

            );

        } finally {

            try {

                await blocker.query("ROLLBACK");

            } finally {

                blocker.release();

            }

        }

        assert.equal(
            await getPrice(),
            originalPrice
        );

    });


    // ========================================
    // STATEMENT TIMEOUT
    // ========================================

    it("should roll back changes after statement timeout", async () => {

        await assert.rejects(

            withTransaction(async client => {

                await client.query(
                    `
                    UPDATE menu_items
                    SET price = price + 100
                    WHERE id = $1
                    `,
                    [menuItemId]
                );

                await client.query(`
                    SET LOCAL statement_timeout = '100ms'
                `);

                await client.query(
                    "SELECT pg_sleep(0.5)"
                );

            }),

            error => error.code === "57014"

        );

        assert.equal(
            await getPrice(),
            originalPrice
        );

    });


    // ========================================
    // CONNECTION RECOVERY
    // ========================================

    it("should recover after failed transactions", async () => {

        const result = await withTransaction(
            async client => {

                return client.query(
                    "SELECT 1 AS healthy"
                );

            }
        );

        assert.equal(
            result.rows[0].healthy,
            1
        );

    });


    it("should preserve the original database records", async () => {

        const result = await pool.query(`
            SELECT
                (SELECT COUNT(*) FROM categories)
                    AS categories,

                (SELECT COUNT(*) FROM menu_items)
                    AS menu_items,

                (SELECT COUNT(*) FROM orders)
                    AS orders,

                (SELECT COUNT(*) FROM payments)
                    AS payments
        `);

        const row = result.rows[0];

        assert.equal(Number(row.categories), 5);
        assert.equal(Number(row.menu_items), 5);
        assert.equal(Number(row.orders), 0);
        assert.equal(Number(row.payments), 0);

        assert.equal(
            await getPrice(),
            originalPrice
        );

    });


    it("should release all transaction connections", async () => {

        assert.equal(pool.waitingCount, 0);

        assert.equal(
            pool.totalCount,
            pool.idleCount
        );

    });

});