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
    secondCustomerFixture,
    adminFixture,
} from "../fixtures/users.fixture.js";

import {
    homeAddressFixture,
    officeAddressFixture,
} from "../fixtures/addresses.fixture.js";

import {
    orderFixture,
    cancellationFixture,
} from "../fixtures/orders.fixture.js";

import {
    deliveryStatuses,
} from "../fixtures/payments.fixture.js";

import {
    createTestUser,
    loginTestUser,
} from "../helpers/auth.helper.js";

import {
    authenticatedApi,
} from "../helpers/request.helper.js";


describe("Concurrency and Race Condition Tests", () => {

    let customerToken;
    let secondCustomerToken;
    let adminToken;

    let customerId;
    let secondCustomerId;

    let addressId;
    let officeAddressId;

    let biryaniId;
    let pizzaId;

    let deliveredOrderId;
    let cancelledOrderId;

    const customerApi = () =>
        authenticatedApi(customerToken);

    const secondCustomerApi = () =>
        authenticatedApi(secondCustomerToken);

    const adminApi = () =>
        authenticatedApi(adminToken);


    const runConcurrent = async (count, operation) => {

        const results = await Promise.allSettled(
            Array.from(
                { length: count },
                (_, index) => Promise.resolve().then(
                    () => operation(index)
                )
            )
        );

        const failures = results.filter(
            result => result.status === "rejected"
        );

        assert.equal(
            failures.length,
            0,
            failures.map(
                result => String(result.reason)
            ).join("\n")
        );

        return results.map(
            result => result.value
        );

    };


    const getCart = async () => {

        const response = await customerApi()
            .get("/api/cart")
            .expect(200);

        return response.body.data;

    };


    const addItem = async (menuItemId, quantity) => {

        return customerApi()
            .post("/api/cart/items")
            .send({
                menuItemId,
                quantity,
            });

    };


    const checkout = async () => {

        return customerApi()
            .post("/api/orders")
            .send({
                ...orderFixture,
                addressId,
            });

    };


    const updateStatus = async (orderId, status) => {

        return adminApi()
            .patch(`/api/orders/admin/${orderId}/status`)
            .send({
                status,
                note: `Concurrency test: ${status}`,
            });

    };


    const getOrderPayments = async (orderId) => {

        const result = await pool.query(
            `
            SELECT *
            FROM payments
            WHERE order_id = $1
            `,
            [orderId]
        );

        return result.rows;

    };


    before(async () => {

        await connectTestDatabase();
        await resetTestDatabase();

        const customer = await createTestUser(
            customerFixture
        );

        customerId = customer.id;

        const secondCustomer = await createTestUser(
            secondCustomerFixture
        );

        secondCustomerId = secondCustomer.id;

        await createTestUser(
            adminFixture,
            "admin"
        );

        customerToken = await loginTestUser(
            customerFixture
        );

        secondCustomerToken = await loginTestUser(
            secondCustomerFixture
        );

        adminToken = await loginTestUser(
            adminFixture
        );

        const home = await customerApi()
            .post("/api/addresses")
            .send(homeAddressFixture)
            .expect(201);

        addressId = home.body.data.id;

        const office = await customerApi()
            .post("/api/addresses")
            .send(officeAddressFixture)
            .expect(201);

        officeAddressId = office.body.data.id;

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

    });


    after(async () => {

        await closeTestDatabase();

    });


    // ========================================
    // CONCURRENT CART OPERATIONS
    // ========================================

    it("should handle 10 simultaneous cart additions", async () => {

        const responses = await runConcurrent(
            10,
            () => addItem(biryaniId, 1)
        );

        for (const response of responses) {

            assert.equal(response.status, 200);

            assert.equal(
                response.body.success,
                true
            );

        }

    });


    it("should preserve all quantities without lost updates", async () => {

        const cart = await getCart();

        assert.equal(cart.items.length, 1);

        assert.equal(
            Number(cart.items[0].quantity),
            10
        );

        assert.equal(
            Number(cart.totals.subtotal),
            1990
        );

    });


    it("should create only one cart during concurrent additions", async () => {

        const result = await pool.query(
            `
            SELECT id
            FROM carts
            WHERE user_id = $1
            `,
            [customerId]
        );

        assert.equal(result.rowCount, 1);

    });


    it("should not create duplicate cart item records", async () => {

        const result = await pool.query(
            `
            SELECT ci.id, ci.quantity
            FROM cart_items ci
            JOIN carts c ON c.id = ci.cart_id
            WHERE c.user_id = $1
            AND ci.menu_item_id = $2
            `,
            [customerId, biryaniId]
        );

        assert.equal(result.rowCount, 1);

        assert.equal(
            Number(result.rows[0].quantity),
            10
        );

    });


    it("should handle simultaneous additions of different items", async () => {

        const responses = await runConcurrent(
            10,
            index => addItem(
                index % 2 === 0
                    ? biryaniId
                    : pizzaId,
                1
            )
        );

        for (const response of responses) {

            assert.equal(response.status, 200);

        }

        const cart = await getCart();

        const biryani = cart.items.find(
            item => String(item.menu_item_id) ===
                String(biryaniId)
        );

        const pizza = cart.items.find(
            item => String(item.menu_item_id) ===
                String(pizzaId)
        );

        assert.equal(cart.items.length, 2);
        assert.equal(Number(biryani.quantity), 15);
        assert.equal(Number(pizza.quantity), 5);

        assert.equal(
            Number(cart.totals.subtotal),
            4230
        );

    });


    it("should enforce maximum cart quantity under concurrent requests", async () => {

        await customerApi()
            .delete("/api/cart")
            .expect(200);

        const initial = await addItem(
            biryaniId,
            95
        );

        assert.equal(initial.status, 200);

        const responses = await runConcurrent(
            10,
            () => addItem(biryaniId, 1)
        );

        const successful = responses.filter(
            response => response.status === 200
        );

        const rejected = responses.filter(
            response =>
                [400, 409].includes(response.status)
        );

        assert.equal(successful.length, 4);
        assert.equal(rejected.length, 6);

        const cart = await getCart();

        assert.equal(
            Number(cart.items[0].quantity),
            99
        );

    });


    it("should isolate concurrent carts belonging to different customers", async () => {

        await customerApi()
            .delete("/api/cart")
            .expect(200);

        const responses = await runConcurrent(
            10,
            index => {

                const client = index % 2 === 0
                    ? customerApi()
                    : secondCustomerApi();

                return client
                    .post("/api/cart/items")
                    .send({
                        menuItemId: biryaniId,
                        quantity: 1,
                    });

            }
        );

        for (const response of responses) {

            assert.equal(response.status, 200);

        }

        const result = await pool.query(
            `
            SELECT c.user_id, ci.quantity
            FROM carts c
            JOIN cart_items ci ON ci.cart_id = c.id
            WHERE c.user_id IN ($1, $2)
            `,
            [customerId, secondCustomerId]
        );

        assert.equal(result.rowCount, 2);

        for (const row of result.rows) {

            assert.equal(Number(row.quantity), 5);

        }

    });


    // ========================================
    // CONCURRENT CHECKOUT
    // ========================================

    it("should prepare a cart for simultaneous checkout", async () => {

        await customerApi()
            .delete("/api/cart")
            .expect(200);

        await secondCustomerApi()
            .delete("/api/cart")
            .expect(200);

        const biryani = await addItem(
            biryaniId,
            2
        );

        const pizza = await addItem(
            pizzaId,
            1
        );

        assert.equal(biryani.status, 200);
        assert.equal(pizza.status, 200);

        const cart = await getCart();

        assert.equal(
            Number(cart.totals.subtotal),
            647
        );

    });


    it("should allow only one of five simultaneous checkout requests", async () => {

        const responses = await runConcurrent(
            5,
            () => checkout()
        );

        const successful = responses.filter(
            response => response.status === 201
        );

        const rejected = responses.filter(
            response => response.status === 400
        );

        assert.equal(successful.length, 1);
        assert.equal(rejected.length, 4);

        deliveredOrderId =
            successful[0].body.data.id;

        assert.ok(deliveredOrderId);

    });


    it("should create exactly one order and one payment", async () => {

        const result = await pool.query(`
            SELECT
                (SELECT COUNT(*) FROM orders)
                    AS orders,

                (SELECT COUNT(*) FROM payments)
                    AS payments,

                (SELECT COUNT(*) FROM order_items)
                    AS order_items,

                (SELECT COUNT(*) FROM order_status_history)
                    AS history
        `);

        const row = result.rows[0];

        assert.equal(Number(row.orders), 1);
        assert.equal(Number(row.payments), 1);
        assert.equal(Number(row.order_items), 2);
        assert.equal(Number(row.history), 1);

    });


    it("should preserve correct order totals after concurrent checkout", async () => {

        const response = await customerApi()
            .get(`/api/orders/${deliveredOrderId}`)
            .expect(200);

        const order = response.body.data;

        assert.equal(
            Number(order.total_amount),
            679.35
        );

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

    });


    it("should clear the cart after concurrent checkout", async () => {

        const cart = await getCart();

        assert.deepEqual(cart.items, []);

        assert.equal(
            Number(cart.totals.subtotal),
            0
        );

        assert.equal(cart.can_checkout, false);

    });


    // ========================================
    // CONCURRENT ORDER STATUS UPDATES
    // ========================================

    it("should allow only one simultaneous confirmation transition", async () => {

        const responses = await runConcurrent(
            5,
            () => updateStatus(
                deliveredOrderId,
                "confirmed"
            )
        );

        assert.equal(
            responses.filter(
                response => response.status === 200
            ).length,
            1
        );

        assert.equal(
            responses.filter(
                response => response.status === 409
            ).length,
            4
        );

    });


    it("should not duplicate order status history", async () => {

        const result = await pool.query(
            `
            SELECT old_status, new_status
            FROM order_status_history
            WHERE order_id = $1
            ORDER BY id
            `,
            [deliveredOrderId]
        );

        assert.equal(result.rowCount, 2);

        assert.deepEqual(
            result.rows.map(row => row.new_status),
            ["pending", "confirmed"]
        );

    });


    it("should complete delivery after concurrent confirmation", async () => {

        for (const status of deliveryStatuses.slice(1)) {

            const response = await updateStatus(
                deliveredOrderId,
                status
            );

            assert.equal(response.status, 200);

        }

        const payments = await getOrderPayments(
            deliveredOrderId
        );

        assert.equal(payments.length, 1);

        assert.equal(
            payments[0].payment_status,
            "pending"
        );

    });


    // ========================================
    // CONCURRENT COD PAYMENT CONFIRMATION
    // ========================================

    it("should handle 10 simultaneous COD confirmations idempotently", async () => {

        const responses = await runConcurrent(
            10,
            () => adminApi().patch(
                `/api/payments/admin/order/${deliveredOrderId}/confirm`
            )
        );

        for (const response of responses) {

            assert.equal(response.status, 200);

            assert.equal(
                response.body.success,
                true
            );

        }

    });


    it("should preserve exactly one paid payment record", async () => {

        const payments = await getOrderPayments(
            deliveredOrderId
        );

        assert.equal(payments.length, 1);

        assert.equal(
            payments[0].payment_status,
            "paid"
        );

        assert.equal(
            Number(payments[0].amount),
            679.35
        );

        assert.ok(payments[0].paid_at);

    });


    it("should not inflate revenue after concurrent COD confirmations", async () => {

        const response = await adminApi()
            .get("/api/dashboard/revenue")
            .expect(200);

        assert.equal(
            Number(response.body.data.total_revenue),
            679.35
        );

        assert.equal(
            Number(response.body.data.paid_payments),
            1
        );

    });


    // ========================================
    // CONCURRENT ORDER CANCELLATION
    // ========================================

    it("should create another order for cancellation testing", async () => {

        const item = await addItem(
            biryaniId,
            1
        );

        assert.equal(item.status, 200);

        const response = await checkout();

        assert.equal(response.status, 201);

        cancelledOrderId = response.body.data.id;

        assert.ok(cancelledOrderId);

    });


    it("should allow only one simultaneous cancellation", async () => {

        const responses = await runConcurrent(
            5,
            () => customerApi()
                .patch(
                    `/api/orders/${cancelledOrderId}/cancel`
                )
                .send(cancellationFixture)
        );

        assert.equal(
            responses.filter(
                response => response.status === 200
            ).length,
            1
        );

        assert.equal(
            responses.filter(
                response => response.status === 409
            ).length,
            4
        );

    });


    it("should preserve consistent payment and cancellation history", async () => {

        const payments = await getOrderPayments(
            cancelledOrderId
        );

        assert.equal(payments.length, 1);

        assert.equal(
            payments[0].payment_status,
            "failed"
        );

        assert.equal(payments[0].paid_at, null);

        const history = await pool.query(
            `
            SELECT new_status
            FROM order_status_history
            WHERE order_id = $1
            ORDER BY id
            `,
            [cancelledOrderId]
        );

        assert.deepEqual(
            history.rows.map(row => row.new_status),
            ["pending", "cancelled"]
        );

    });


    // ========================================
    // CONCURRENT ADDRESS OPERATIONS
    // ========================================

    it("should handle simultaneous default address updates", async () => {

        const responses = await runConcurrent(
            10,
            index => customerApi().patch(
                `/api/addresses/${
                    index % 2 === 0
                        ? addressId
                        : officeAddressId
                }/default`
            )
        );

        for (const response of responses) {

            assert.equal(response.status, 200);

        }

    });


    it("should preserve exactly one default address", async () => {

        const result = await pool.query(
            `
            SELECT id, is_default
            FROM addresses
            WHERE user_id = $1
            `,
            [customerId]
        );

        assert.equal(result.rowCount, 2);

        const defaults = result.rows.filter(
            row => row.is_default === true
        );

        assert.equal(defaults.length, 1);

    });


    // ========================================
    // FINAL DATABASE INTEGRITY
    // ========================================

    it("should preserve consistent order and payment counts", async () => {

        const result = await pool.query(`
            SELECT
                (SELECT COUNT(*) FROM orders)
                    AS orders,

                (SELECT COUNT(*) FROM payments)
                    AS payments,

                (SELECT COUNT(*) FROM payments
                    WHERE payment_status = 'paid')
                    AS paid,

                (SELECT COUNT(*) FROM payments
                    WHERE payment_status = 'failed')
                    AS failed,

                (SELECT COUNT(*) FROM cart_items)
                    AS cart_items
        `);

        const row = result.rows[0];

        assert.equal(Number(row.orders), 2);
        assert.equal(Number(row.payments), 2);
        assert.equal(Number(row.paid), 1);
        assert.equal(Number(row.failed), 1);
        assert.equal(Number(row.cart_items), 0);

    });


    it("should leave the database connection pool healthy", async () => {

        const result = await pool.query(
            "SELECT 1 AS healthy"
        );

        assert.equal(result.rows[0].healthy, 1);

        assert.equal(pool.waitingCount, 0);

        assert.equal(
            pool.totalCount,
            pool.idleCount
        );

    });

});