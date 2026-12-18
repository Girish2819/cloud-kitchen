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
} from "../fixtures/addresses.fixture.js";

import {
    orderFixture,
    expectedOrderTotals,
    cancellationFixture,
} from "../fixtures/orders.fixture.js";

import {
    createTestUser,
    loginTestUser,
} from "../helpers/auth.helper.js";

import {
    api,
    authenticatedApi,
} from "../helpers/request.helper.js";


describe("Order API", () => {

    let customerToken;
    let secondCustomerToken;
    let adminToken;

    let customerId;
    let addressId;
    let secondAddressId;
    let biryaniId;
    let pizzaId;
    let orderId;
    let orderNumber;

    const customerApi = () =>
        authenticatedApi(customerToken);

    const secondCustomerApi = () =>
        authenticatedApi(secondCustomerToken);

    const adminApi = () =>
        authenticatedApi(adminToken);

    const orderPayload = () => ({
        ...orderFixture,
        addressId,
    });


    before(async () => {

        await connectTestDatabase();
        await resetTestDatabase();

        const customer = await createTestUser(
            customerFixture
        );

        customerId = customer.id;

        await createTestUser(secondCustomerFixture);
        await createTestUser(adminFixture, "admin");

        customerToken = await loginTestUser(
            customerFixture
        );

        secondCustomerToken = await loginTestUser(
            secondCustomerFixture
        );

        adminToken = await loginTestUser(
            adminFixture
        );

        const customerAddress = await customerApi()
            .post("/api/addresses")
            .send(homeAddressFixture)
            .expect(201);

        addressId = customerAddress.body.data.id;

        const secondAddress = await secondCustomerApi()
            .post("/api/addresses")
            .send({
                ...homeAddressFixture,
                fullName: secondCustomerFixture.name,
                phone: secondCustomerFixture.phone,
            })
            .expect(201);

        secondAddressId = secondAddress.body.data.id;

        const result = await pool.query(`
            SELECT id, slug
            FROM menu_items
            WHERE slug IN (
                'chicken-biryani',
                'margherita-pizza'
            )
        `);

        assert.equal(result.rowCount, 2);

        biryaniId = result.rows.find(
            item => item.slug === "chicken-biryani"
        ).id;

        pizzaId = result.rows.find(
            item => item.slug === "margherita-pizza"
        ).id;

    });


    after(async () => {

        await closeTestDatabase();

    });


    // ========================================
    // AUTHENTICATION AND AUTHORIZATION
    // ========================================

    it("should reject unauthenticated order access", async () => {

        await api()
            .get("/api/orders")
            .expect(401);

    });


    it("should reject unauthenticated order placement", async () => {

        await api()
            .post("/api/orders")
            .send(orderPayload())
            .expect(401);

    });


    it("should prevent admin from placing customer orders", async () => {

        await adminApi()
            .post("/api/orders")
            .send(orderPayload())
            .expect(403);

    });


    it("should prevent customers from accessing admin orders", async () => {

        await customerApi()
            .get("/api/orders/admin")
            .expect(403);

    });


    // ========================================
    // EMPTY ORDERS AND VALIDATION
    // ========================================

    it("should return an empty order history", async () => {

        const response = await customerApi()
            .get("/api/orders")
            .expect(200);

        assert.deepEqual(response.body.data, []);

    });


    it("should reject placing an order with an empty cart", async () => {

        await customerApi()
            .post("/api/orders")
            .send(orderPayload())
            .expect(400);

    });


    it("should reject invalid address IDs", async () => {

        await customerApi()
            .post("/api/orders")
            .send({
                ...orderPayload(),
                addressId: "invalid-id",
            })
            .expect(400);

    });


    it("should reject unsupported payment methods", async () => {

        await customerApi()
            .post("/api/orders")
            .send({
                ...orderPayload(),
                paymentMethod: "card",
            })
            .expect(400);

    });


    it("should reject missing delivery address", async () => {

        await customerApi()
            .post("/api/orders")
            .send({
                paymentMethod: "cod",
            })
            .expect(400);

    });


    // ========================================
    // PREPARE CUSTOMER CART
    // ========================================

    it("should prepare cart for checkout", async () => {

        const biryani = await customerApi()
            .post("/api/cart/items")
            .send({
                menuItemId: biryaniId,
                quantity: 2,
            });

        assert.ok([200, 201].includes(biryani.status));

        const pizza = await customerApi()
            .post("/api/cart/items")
            .send({
                menuItemId: pizzaId,
                quantity: 1,
            });

        assert.ok([200, 201].includes(pizza.status));

        const response = await customerApi()
            .get("/api/cart")
            .expect(200);

        assert.equal(response.body.data.items.length, 2);

        assert.equal(
            Number(response.body.data.totals.subtotal),
            647
        );

        assert.equal(
            response.body.data.can_checkout,
            true
        );

    });


    it("should reject another customer's delivery address", async () => {

        await customerApi()
            .post("/api/orders")
            .send({
                ...orderPayload(),
                addressId: secondAddressId,
            })
            .expect(404);

    });


    it("should reject a nonexistent delivery address", async () => {

        await customerApi()
            .post("/api/orders")
            .send({
                ...orderPayload(),
                addressId: "999999999",
            })
            .expect(404);

    });


    // ========================================
    // UNAVAILABLE MENU ITEMS
    // ========================================

    it("should reject checkout with unavailable menu items", async () => {

        await adminApi()
            .patch(`/api/menu/${biryaniId}/availability`)
            .send({
                isAvailable: false,
            })
            .expect(200);

        try {

            await customerApi()
                .post("/api/orders")
                .send(orderPayload())
                .expect(409);

        } finally {

            await adminApi()
                .patch(`/api/menu/${biryaniId}/availability`)
                .send({
                    isAvailable: true,
                })
                .expect(200);

        }

    });


    it("should preserve cart after unsuccessful checkout", async () => {

        const response = await customerApi()
            .get("/api/cart")
            .expect(200);

        assert.equal(response.body.data.items.length, 2);

        assert.equal(
            Number(response.body.data.totals.subtotal),
            647
        );

    });


    it("should not create partial orders after rejected checkout", async () => {

        for (const table of [
            "orders",
            "order_items",
            "payments",
            "order_status_history",
        ]) {

            const result = await pool.query(
                `SELECT COUNT(*) AS count FROM ${table}`
            );

            assert.equal(
                Number(result.rows[0].count),
                0,
                `Unexpected records in ${table}`
            );

        }

    });


    // ========================================
    // SUCCESSFUL ORDER PLACEMENT
    // ========================================

    it("should successfully place a COD order", async () => {

        const response = await customerApi()
            .post("/api/orders")
            .send(orderPayload())
            .expect(201);

        assert.equal(response.body.success, true);

        const order = response.body.data;

        orderId = order.id;
        orderNumber = order.order_number;

        assert.ok(orderId);
        assert.ok(orderNumber);

        assert.equal(order.status, "pending");

        assert.equal(
            String(order.user_id),
            String(customerId)
        );

    });


    it("should generate a valid order number", async () => {

        assert.match(
            orderNumber,
            /^CK-\d{8}-[A-F0-9]{32}$/
        );

    });


    it("should calculate accurate order totals", async () => {

        const response = await customerApi()
            .get(`/api/orders/${orderId}`)
            .expect(200);

        const order = response.body.data;

        assert.equal(
            Number(order.subtotal),
            expectedOrderTotals.subtotal
        );

        assert.equal(
            Number(order.discount_amount),
            expectedOrderTotals.discountAmount
        );

        assert.equal(
            Number(order.delivery_fee),
            expectedOrderTotals.deliveryFee
        );

        assert.equal(
            Number(order.tax_amount),
            expectedOrderTotals.taxAmount
        );

        assert.equal(
            Number(order.total_amount),
            expectedOrderTotals.totalAmount
        );

    });


    it("should save order items with correct prices and quantities", async () => {

        const result = await pool.query(
            `
            SELECT *
            FROM order_items
            WHERE order_id = $1
            `,
            [orderId]
        );

        assert.equal(result.rowCount, 2);

        const biryani = result.rows.find(
            item => item.item_name === "Chicken Biryani"
        );

        const pizza = result.rows.find(
            item => item.item_name === "Margherita Pizza"
        );

        assert.ok(biryani);
        assert.ok(pizza);

        assert.equal(Number(biryani.quantity), 2);
        assert.equal(Number(biryani.unit_price), 199);
        assert.equal(Number(biryani.total_price), 398);

        assert.equal(Number(pizza.quantity), 1);
        assert.equal(Number(pizza.unit_price), 249);
        assert.equal(Number(pizza.total_price), 249);

    });


    it("should create a pending COD payment", async () => {

        const result = await pool.query(
            `
            SELECT *
            FROM payments
            WHERE order_id = $1
            `,
            [orderId]
        );

        assert.equal(result.rowCount, 1);

        const payment = result.rows[0];

        assert.equal(payment.payment_method, "cod");
        assert.equal(payment.payment_status, "pending");
        assert.equal(payment.currency, "INR");

        assert.equal(
            Number(payment.amount),
            expectedOrderTotals.totalAmount
        );

        assert.equal(payment.paid_at, null);

    });


    it("should record the initial order status", async () => {

        const result = await pool.query(
            `
            SELECT *
            FROM order_status_history
            WHERE order_id = $1
            `,
            [orderId]
        );

        assert.equal(result.rowCount, 1);

        const history = result.rows[0];

        assert.equal(history.old_status, null);
        assert.equal(history.new_status, "pending");

        assert.equal(
            String(history.changed_by),
            String(customerId)
        );

    });


    it("should preserve the delivery address snapshot", async () => {

        const result = await pool.query(
            `
            SELECT delivery_address, customer_note
            FROM orders
            WHERE id = $1
            `,
            [orderId]
        );

        const order = result.rows[0];

        assert.ok(order.delivery_address);

        assert.equal(
            order.delivery_address.city,
            homeAddressFixture.city
        );

        assert.equal(
            order.delivery_address.pincode,
            homeAddressFixture.pincode
        );

        assert.equal(
            order.customer_note,
            orderFixture.customerNote
        );

    });


    it("should clear the cart after successful order placement", async () => {

        const response = await customerApi()
            .get("/api/cart")
            .expect(200);

        assert.deepEqual(response.body.data.items, []);

        assert.equal(
            Number(response.body.data.totals.subtotal),
            0
        );

        const result = await pool.query(
            `
            SELECT ci.id
            FROM cart_items ci
            JOIN carts c ON c.id = ci.cart_id
            WHERE c.user_id = $1
            `,
            [customerId]
        );

        assert.equal(result.rowCount, 0);

    });


    it("should reject repeated checkout with the cleared cart", async () => {

        await customerApi()
            .post("/api/orders")
            .send(orderPayload())
            .expect(400);

        const result = await pool.query(
            `
            SELECT id
            FROM orders
            WHERE user_id = $1
            `,
            [customerId]
        );

        assert.equal(result.rowCount, 1);

    });


    // ========================================
    // ORDER RETRIEVAL
    // ========================================

    it("should return customer order history", async () => {

        const response = await customerApi()
            .get("/api/orders")
            .expect(200);

        assert.equal(response.body.data.length, 1);

        assert.equal(
            String(response.body.data[0].id),
            String(orderId)
        );

    });


    it("should return complete order details", async () => {

        const response = await customerApi()
            .get(`/api/orders/${orderId}`)
            .expect(200);

        const order = response.body.data;

        assert.equal(order.items.length, 2);
        assert.equal(order.payments.length, 1);
        assert.equal(order.status_history.length, 1);

    });


    it("should filter customer orders by status", async () => {

        const pending = await customerApi()
            .get("/api/orders")
            .query({
                status: "pending",
            })
            .expect(200);

        assert.equal(pending.body.data.length, 1);

        const delivered = await customerApi()
            .get("/api/orders")
            .query({
                status: "delivered",
            })
            .expect(200);

        assert.equal(delivered.body.data.length, 0);

    });


    it("should support order pagination", async () => {

        const response = await customerApi()
            .get("/api/orders")
            .query({
                page: 1,
                limit: 1,
            })
            .expect(200);

        assert.equal(response.body.data.length, 1);

        assert.equal(
            Number(response.body.pagination.total),
            1
        );

    });


    it("should reject invalid order status filters", async () => {

        await customerApi()
            .get("/api/orders")
            .query({
                status: "invalid-status",
            })
            .expect(400);

    });


    it("should return 404 for nonexistent orders", async () => {

        await customerApi()
            .get("/api/orders/999999999")
            .expect(404);

    });


    // ========================================
    // CUSTOMER ORDER ISOLATION
    // ========================================

    it("should isolate order history between customers", async () => {

        const response = await secondCustomerApi()
            .get("/api/orders")
            .expect(200);

        assert.deepEqual(response.body.data, []);

    });


    it("should prevent reading another customer's order", async () => {

        await secondCustomerApi()
            .get(`/api/orders/${orderId}`)
            .expect(404);

    });


    it("should prevent cancelling another customer's order", async () => {

        await secondCustomerApi()
            .patch(`/api/orders/${orderId}/cancel`)
            .send(cancellationFixture)
            .expect(404);

    });


    // ========================================
    // ADMIN ORDER ACCESS
    // ========================================

    it("should allow admin to retrieve all orders", async () => {

        const response = await adminApi()
            .get("/api/orders/admin")
            .expect(200);

        assert.equal(response.body.data.length, 1);

        assert.equal(
            String(response.body.data[0].id),
            String(orderId)
        );

    });


    it("should allow admin to retrieve order details", async () => {

        const response = await adminApi()
            .get(`/api/orders/admin/${orderId}`)
            .expect(200);

        assert.equal(
            String(response.body.data.id),
            String(orderId)
        );

        assert.equal(response.body.data.items.length, 2);

    });


    it("should support admin order search", async () => {

        const response = await adminApi()
            .get("/api/orders/admin")
            .query({
                search: orderNumber,
            })
            .expect(200);

        assert.equal(response.body.data.length, 1);

    });


    // ========================================
    // ORDER CANCELLATION
    // ========================================

    it("should reject invalid cancellation reasons", async () => {

        await customerApi()
            .patch(`/api/orders/${orderId}/cancel`)
            .send({
                reason: "x",
            })
            .expect(400);

    });


    it("should allow customer to cancel a pending order", async () => {

        await customerApi()
            .patch(`/api/orders/${orderId}/cancel`)
            .send(cancellationFixture)
            .expect(200);

        const response = await customerApi()
            .get(`/api/orders/${orderId}`)
            .expect(200);

        assert.equal(
            response.body.data.status,
            "cancelled"
        );

        assert.equal(
            response.body.data.cancellation_reason,
            cancellationFixture.reason
        );

        assert.ok(response.body.data.cancelled_at);

    });


    it("should fail the pending COD payment after cancellation", async () => {

        const result = await pool.query(
            `
            SELECT payment_status, paid_at
            FROM payments
            WHERE order_id = $1
            `,
            [orderId]
        );

        assert.equal(result.rowCount, 1);

        assert.equal(
            result.rows[0].payment_status,
            "failed"
        );

        assert.equal(result.rows[0].paid_at, null);

    });


    it("should record cancellation in order status history", async () => {

        const result = await pool.query(
            `
            SELECT *
            FROM order_status_history
            WHERE order_id = $1
            ORDER BY id ASC
            `,
            [orderId]
        );

        assert.equal(result.rowCount, 2);

        const history = result.rows[1];

        assert.equal(history.old_status, "pending");
        assert.equal(history.new_status, "cancelled");

        assert.equal(
            String(history.changed_by),
            String(customerId)
        );

    });


    it("should prevent duplicate order cancellation", async () => {

        await customerApi()
            .patch(`/api/orders/${orderId}/cancel`)
            .send(cancellationFixture)
            .expect(409);

        const result = await pool.query(
            `
            SELECT id
            FROM order_status_history
            WHERE order_id = $1
            `,
            [orderId]
        );

        assert.equal(result.rowCount, 2);

    });


    it("should preserve order items after cancellation", async () => {

        const result = await pool.query(
            `
            SELECT id
            FROM order_items
            WHERE order_id = $1
            `,
            [orderId]
        );

        assert.equal(result.rowCount, 2);

    });

});