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
    assertTestDatabase,
    pool,
} from "../config/database.js";

import {
    customerFixture,
} from "../fixtures/users.fixture.js";

import {
    homeAddressFixture,
} from "../fixtures/addresses.fixture.js";

import {
    orderFixture,
} from "../fixtures/orders.fixture.js";

import {
    createTestUser,
    loginTestUser,
} from "../helpers/auth.helper.js";

import {
    authenticatedApi,
} from "../helpers/request.helper.js";


describe("Checkout Transaction Rollback", () => {

    let customerToken;
    let customerId;
    let addressId;
    let biryaniId;
    let pizzaId;
    let cartBeforeFailure;
    let successfulOrderId;

    const customerApi = () =>
        authenticatedApi(customerToken);


    const checkout = () => {

        return customerApi()
            .post("/api/orders")
            .send({
                ...orderFixture,
                addressId,
            });

    };


    const getCart = async () => {

        const response = await customerApi()
            .get("/api/cart")
            .expect(200);

        return response.body.data;

    };


    const getDatabaseCounts = async () => {

        const result = await pool.query(`
            SELECT
                (SELECT COUNT(*) FROM orders)
                    AS orders,

                (SELECT COUNT(*) FROM order_items)
                    AS order_items,

                (SELECT COUNT(*) FROM payments)
                    AS payments,

                (SELECT COUNT(*) FROM order_status_history)
                    AS history,

                (SELECT COUNT(*) FROM cart_items)
                    AS cart_items
        `);

        return Object.fromEntries(
            Object.entries(result.rows[0]).map(
                ([key, value]) => [
                    key,
                    Number(value),
                ]
            )
        );

    };


    const removeFailureTrigger = async () => {

        const client = await pool.connect();

        try {

            await assertTestDatabase(client);

            await client.query(`
                DROP TRIGGER IF EXISTS
                    test_checkout_payment_failure
                ON payments
            `);

            await client.query(`
                DROP FUNCTION IF EXISTS
                    test_fail_payment_insert()
            `);

        } finally {

            client.release();

        }

    };


    const installFailureTrigger = async () => {

        const client = await pool.connect();

        try {

            await assertTestDatabase(client);

            await client.query(`
                CREATE OR REPLACE FUNCTION
                    test_fail_payment_insert()
                RETURNS TRIGGER
                LANGUAGE plpgsql
                AS $$
                BEGIN

                    RAISE EXCEPTION
                        'Intentional checkout payment failure'
                    USING ERRCODE = 'P0001';

                END;
                $$
            `);

            await client.query(`
                CREATE TRIGGER
                    test_checkout_payment_failure

                BEFORE INSERT ON payments

                FOR EACH ROW

                EXECUTE FUNCTION
                    test_fail_payment_insert()
            `);

        } finally {

            client.release();

        }

    };


    before(async () => {

        await connectTestDatabase();

        await removeFailureTrigger();

        await resetTestDatabase();

        const customer = await createTestUser(
            customerFixture
        );

        customerId = customer.id;

        customerToken = await loginTestUser(
            customerFixture
        );

        const address = await customerApi()
            .post("/api/addresses")
            .send(homeAddressFixture)
            .expect(201);

        addressId = address.body.data.id;

        const menu = await pool.query(`
            SELECT id, slug
            FROM menu_items
            WHERE slug IN (
                'chicken-biryani',
                'margherita-pizza'
            )
        `);

        assert.equal(menu.rowCount, 2);

        biryaniId = menu.rows.find(
            item => item.slug === "chicken-biryani"
        ).id;

        pizzaId = menu.rows.find(
            item => item.slug === "margherita-pizza"
        ).id;

        await customerApi()
            .post("/api/cart/items")
            .send({
                menuItemId: biryaniId,
                quantity: 2,
            })
            .expect(200);

        await customerApi()
            .post("/api/cart/items")
            .send({
                menuItemId: pizzaId,
                quantity: 1,
            })
            .expect(200);

        cartBeforeFailure = await getCart();

    });


    after(async () => {

        try {

            await removeFailureTrigger();

        } finally {

            await closeTestDatabase();

        }

    });


    // ========================================
    // INITIAL DATABASE STATE
    // ========================================

    it("should prepare a valid cart before failure testing", async () => {

        assert.equal(
            cartBeforeFailure.items.length,
            2
        );

        assert.equal(
            Number(cartBeforeFailure.totals.subtotal),
            647
        );

        assert.equal(
            cartBeforeFailure.can_checkout,
            true
        );

    });


    it("should start without existing orders or payments", async () => {

        const counts = await getDatabaseCounts();

        assert.deepEqual(counts, {
            orders: 0,
            order_items: 0,
            payments: 0,
            history: 0,
            cart_items: 2,
        });

    });


    // ========================================
    // FORCED CHECKOUT FAILURE
    // ========================================

    it("should return a safe error when payment insertion fails", async () => {

        try {

            await installFailureTrigger();

            const response = await checkout()
                .expect(500);

            assert.equal(
                response.body.success,
                false
            );

            assert.equal(
                response.body.message,
                "Internal server error"
            );

            assert.ok(
                response.headers["x-request-id"]
            );

            assert.equal(
                JSON.stringify(response.body).includes(
                    "Intentional checkout payment failure"
                ),
                false
            );

        } finally {

            await removeFailureTrigger();

        }

    });


    it("should roll back the inserted order", async () => {

        const counts = await getDatabaseCounts();

        assert.equal(counts.orders, 0);

    });


    it("should roll back all inserted order items", async () => {

        const counts = await getDatabaseCounts();

        assert.equal(counts.order_items, 0);

    });


    it("should not leave partial payment records", async () => {

        const counts = await getDatabaseCounts();

        assert.equal(counts.payments, 0);

    });


    it("should not leave partial order status history", async () => {

        const counts = await getDatabaseCounts();

        assert.equal(counts.history, 0);

    });


    it("should preserve the original cart after checkout failure", async () => {

        const cart = await getCart();

        assert.deepEqual(
            cart.items,
            cartBeforeFailure.items
        );

        assert.deepEqual(
            cart.totals,
            cartBeforeFailure.totals
        );

        assert.equal(
            cart.can_checkout,
            true
        );

    });


    it("should not expose failed checkout in customer order history", async () => {

        const response = await customerApi()
            .get("/api/orders")
            .expect(200);

        assert.deepEqual(
            response.body.data,
            []
        );

    });


    it("should recover the database connection after checkout failure", async () => {

        const result = await pool.query(
            "SELECT 1 AS healthy"
        );

        assert.equal(
            result.rows[0].healthy,
            1
        );

        assert.equal(pool.waitingCount, 0);

        assert.equal(
            pool.totalCount,
            pool.idleCount
        );

    });


    // ========================================
    // SUCCESSFUL CHECKOUT RETRY
    // ========================================

    it("should allow successful checkout after removing the failure", async () => {

        const response = await checkout()
            .expect(201);

        assert.equal(
            response.body.success,
            true
        );

        successfulOrderId = response.body.data.id;

        assert.ok(successfulOrderId);

    });


    it("should create exactly one complete order after retry", async () => {

        const counts = await getDatabaseCounts();

        assert.deepEqual(counts, {
            orders: 1,
            order_items: 2,
            payments: 1,
            history: 1,
            cart_items: 0,
        });

    });


    it("should preserve correct order totals after retry", async () => {

        const response = await customerApi()
            .get(`/api/orders/${successfulOrderId}`)
            .expect(200);

        const order = response.body.data;

        assert.equal(
            Number(order.subtotal),
            797
        );

        assert.equal(
            Number(order.discount_amount),
            150
        );

        assert.equal(
            Number(order.tax_amount),
            32.35
        );

        assert.equal(
            Number(order.total_amount),
            679.35
        );

        assert.equal(order.status, "pending");

        assert.equal(
            String(order.user_id),
            String(customerId)
        );

    });


    it("should create a valid pending COD payment after retry", async () => {

        const result = await pool.query(
            `
            SELECT *
            FROM payments
            WHERE order_id = $1
            `,
            [successfulOrderId]
        );

        assert.equal(result.rowCount, 1);

        const payment = result.rows[0];

        assert.equal(
            payment.payment_method,
            "cod"
        );

        assert.equal(
            payment.payment_status,
            "pending"
        );

        assert.equal(
            Number(payment.amount),
            679.35
        );

        assert.equal(payment.currency, "INR");

    });


    it("should clear the cart only after successful checkout", async () => {

        const cart = await getCart();

        assert.deepEqual(cart.items, []);

        assert.equal(
            Number(cart.totals.subtotal),
            0
        );

        assert.equal(
            cart.can_checkout,
            false
        );

    });


    it("should remove the test failure trigger", async () => {

        const result = await pool.query(`
            SELECT tgname
            FROM pg_trigger
            WHERE tgname =
                'test_checkout_payment_failure'
        `);

        assert.equal(result.rowCount, 0);

    });

});