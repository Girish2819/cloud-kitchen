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

import {
    customerFixture,
    adminFixture,
} from "../fixtures/users.fixture.js";

import {
    createTestUser,
    loginTestUser,
} from "../helpers/auth.helper.js";

import {
    api,
    authenticatedApi,
} from "../helpers/request.helper.js";


describe("SQL Input Security", () => {

    let customerToken;
    let adminToken;
    let originalMenu;
    let originalUsers;
    let originalSchema;

    const specialInputs = [
        "O'Reilly",
        'Double "quote"',
        "Food; test",
        "Food -- test",
        "Food /* test */",
        "Food (test)",
    ];

    const getMenuSnapshot = async () => {

        const result = await pool.query(`
            SELECT *
            FROM menu_items
            ORDER BY id
        `);

        return result.rows;

    };

    const getUserSnapshot = async () => {

        const result = await pool.query(`
            SELECT id, name, email, role, is_active
            FROM users
            ORDER BY id
        `);

        return result.rows;

    };

    const getSchemaSnapshot = async () => {
        const { rows } = await pool.query(`
            SELECT tables.table_name, columns.column_name, columns.data_type,
                   columns.is_nullable, columns.column_default
            FROM information_schema.tables AS tables
            JOIN information_schema.columns AS columns USING (table_schema, table_name)
            WHERE tables.table_schema = 'public' AND tables.table_type = 'BASE TABLE'
            ORDER BY tables.table_name, columns.ordinal_position
        `);
        return rows;
    };

    before(async () => {

        await connectTestDatabase();
        await resetTestDatabase();

        await createTestUser(customerFixture);

        await createTestUser(
            adminFixture,
            "admin"
        );

        customerToken = await loginTestUser(
            customerFixture
        );

        adminToken = await loginTestUser(
            adminFixture
        );

        originalMenu = await getMenuSnapshot();
        originalUsers = await getUserSnapshot();
        originalSchema = await getSchemaSnapshot();

        const tables = new Set(originalSchema.map(({ table_name }) => table_name));
        for (const table of [
            "addresses", "cart_items", "carts", "categories", "menu_items",
            "order_items", "order_status_history", "orders", "payments", "users",
        ]) {
            assert.ok(tables.has(table), `Missing required table ${table}`);
        }

    });

    after(async () => {

        await closeTestDatabase();

    });


    // ========================================
    // PUBLIC MENU SEARCH
    // ========================================

    for (const input of specialInputs) {

        it(`should safely handle menu search: ${input}`, async () => {

            const response = await api()
                .get("/api/menu")
                .query({ search: input })
                .expect(200);

            assert.equal(
                response.body.success,
                true
            );

            assert.deepEqual(
                response.body.data,
                []
            );

        });

    }


    // ========================================
    // ADMIN ORDER SEARCH
    // ========================================

    for (const input of specialInputs) {

        it(`should safely handle order search: ${input}`, async () => {

            const response =
                await authenticatedApi(adminToken)
                    .get("/api/orders/admin")
                    .query({ search: input })
                    .expect(200);

            assert.deepEqual(
                response.body.data,
                []
            );

        });

    }


    // ========================================
    // ADMIN PAYMENT SEARCH
    // ========================================

    for (const input of specialInputs) {

        it(`should safely handle payment search: ${input}`, async () => {

            const response =
                await authenticatedApi(adminToken)
                    .get("/api/payments/admin")
                    .query({ search: input })
                    .expect(200);

            assert.deepEqual(
                response.body.data,
                []
            );

        });

    }


    // ========================================
    // INVALID IDENTIFIERS
    // ========================================

    const invalidIds = [
        "abc",
        "1.5",
        "-1",
        "1;2",
        "1'2",
    ];

    for (const id of invalidIds) {

        it(`should reject invalid menu ID: ${id}`, async () => {

            await api()
                .get(
                    `/api/menu/${encodeURIComponent(id)}`
                )
                .expect(400);

        });

    }


    // ========================================
    // INVALID QUERY PARAMETERS
    // ========================================

    it("should reject invalid sorting expressions", async () => {

        await api()
            .get("/api/menu")
            .query({
                sort: "invalid sort expression",
            })
            .expect(400);

    });

    it("should reject invalid pagination values", async () => {

        await api()
            .get("/api/menu")
            .query({
                page: "1;2",
            })
            .expect(400);

    });

    it("should reject invalid category identifiers", async () => {

        await api()
            .get("/api/menu")
            .query({
                categoryId: "1'2",
            })
            .expect(400);

    });

    it("should reject invalid order status values", async () => {

        await authenticatedApi(adminToken)
            .get("/api/orders/admin")
            .query({
                status: "invalid status",
            })
            .expect(400);

    });

    it("should reject invalid payment status values", async () => {

        await authenticatedApi(adminToken)
            .get("/api/payments/admin")
            .query({
                status: "invalid status",
            })
            .expect(400);

    });


    // ========================================
    // AUTHENTICATION INPUT VALIDATION
    // ========================================

    it("should reject malformed email input", async () => {

        await api()
            .post("/api/auth/login")
            .send({
                email: "invalid'email",
                password: customerFixture.password,
            })
            .expect(400);

    });

    it("should reject an incorrect password containing special characters", async () => {

        await api()
            .post("/api/auth/login")
            .send({
                email: customerFixture.email,
                password: "Wrong'Password;123!",
            })
            .expect(401);

    });


    // ========================================
    // DATABASE INTEGRITY
    // ========================================

    it("should preserve all original menu records", async () => {

        const currentMenu =
            await getMenuSnapshot();

        assert.deepEqual(
            currentMenu,
            originalMenu
        );

    });

    it("should preserve all original user records", async () => {

        const currentUsers =
            await getUserSnapshot();

        assert.deepEqual(
            currentUsers,
            originalUsers
        );

    });

    it("should preserve the database schema", async () => {
        assert.deepEqual(await getSchemaSnapshot(), originalSchema);
    });

    it("should allow normal menu search after invalid inputs", async () => {

        const response = await api()
            .get("/api/menu")
            .query({
                search: "biryani",
            })
            .expect(200);

        assert.equal(
            response.body.data.length,
            1
        );

        assert.equal(
            response.body.data[0].slug,
            "chicken-biryani"
        );

    });

    it("should preserve valid customer authentication", async () => {

        await authenticatedApi(customerToken)
            .get("/api/auth/me")
            .expect(200);

    });

    it("should maintain a healthy database connection pool", async () => {

        const result = await pool.query(
            "SELECT 1 AS healthy"
        );

        assert.equal(
            result.rows[0].healthy,
            1
        );

        assert.equal(
            pool.waitingCount,
            0
        );

        assert.equal(
            pool.totalCount,
            pool.idleCount
        );

    });

});
