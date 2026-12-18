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
    cancellationFixture,
} from "../fixtures/orders.fixture.js";

import {
    deliveryStatuses,
    expectedStatusHistory,
    paymentFixture,
    adminCancellationFixture,
} from "../fixtures/payments.fixture.js";

import {
    createTestUser,
    loginTestUser,
} from "../helpers/auth.helper.js";

import {
    api,
    authenticatedApi,
} from "../helpers/request.helper.js";


describe("Order Lifecycle and Payment API", () => {

    let customerToken;
    let secondCustomerToken;
    let adminToken;

    let adminId;
    let customerId;
    let addressId;
    let biryaniId;
    let pizzaId;

    let orderId;
    let paymentId;
    let cancelledOrderId;
    let firstPaidAt;

    const customerApi = () =>
        authenticatedApi(customerToken);

    const secondCustomerApi = () =>
        authenticatedApi(secondCustomerToken);

    const adminApi = () =>
        authenticatedApi(adminToken);


    const getPaymentFromDatabase = async (id) => {

        const result = await pool.query(
            `
            SELECT *
            FROM payments
            WHERE order_id = $1
            `,
            [id]
        );

        assert.equal(result.rowCount, 1);

        return result.rows[0];

    };


    const placeTestOrder = async () => {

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
            .post("/api/orders")
            .send({
                ...orderFixture,
                addressId,
            })
            .expect(201);

        return response.body.data;

    };


    const updateOrderStatus = async (id, status) => {

        return adminApi()
            .patch(`/api/orders/admin/${id}/status`)
            .send({
                status,
                note: `Integration test: ${status}`,
            });

    };


    before(async () => {

        await connectTestDatabase();
        await resetTestDatabase();

        const customer = await createTestUser(
            customerFixture
        );

        customerId = customer.id;

        await createTestUser(secondCustomerFixture);

        const admin = await createTestUser(
            adminFixture,
            "admin"
        );

        adminId = admin.id;

        customerToken = await loginTestUser(
            customerFixture
        );

        secondCustomerToken = await loginTestUser(
            secondCustomerFixture
        );

        adminToken = await loginTestUser(
            adminFixture
        );

        const address = await customerApi()
            .post("/api/addresses")
            .send(homeAddressFixture)
            .expect(201);

        addressId = address.body.data.id;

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

        const order = await placeTestOrder();

        orderId = order.id;

        const payment = await getPaymentFromDatabase(
            orderId
        );

        paymentId = payment.id;

    });


    after(async () => {

        await closeTestDatabase();

    });


    // ========================================
    // AUTHENTICATION AND AUTHORIZATION
    // ========================================

    it("should reject unauthenticated payment access", async () => {

        await api()
            .get("/api/payments")
            .expect(401);

    });


    it("should reject unauthenticated COD confirmation", async () => {

        await api()
            .patch(`/api/payments/admin/order/${orderId}/confirm`)
            .expect(401);

    });


    it("should prevent customers from confirming COD payments", async () => {

        await customerApi()
            .patch(`/api/payments/admin/order/${orderId}/confirm`)
            .expect(403);

    });


    it("should prevent customers from accessing admin payments", async () => {

        await customerApi()
            .get("/api/payments/admin")
            .expect(403);

    });


    it("should prevent customers from updating order status", async () => {

        await customerApi()
            .patch(`/api/orders/admin/${orderId}/status`)
            .send({
                status: "confirmed",
            })
            .expect(403);

    });


    // ========================================
    // CUSTOMER PAYMENT RETRIEVAL
    // ========================================

    it("should return customer payment history", async () => {

        const response = await customerApi()
            .get("/api/payments")
            .expect(200);

        assert.equal(response.body.data.length, 1);

        assert.equal(
            String(response.body.data[0].id),
            String(paymentId)
        );

    });


    it("should return payment details", async () => {

        const response = await customerApi()
            .get(`/api/payments/${paymentId}`)
            .expect(200);

        const payment = response.body.data;

        assert.equal(payment.payment_method, "cod");
        assert.equal(payment.payment_status, "pending");
        assert.equal(payment.currency, "INR");

        assert.equal(
            Number(payment.amount),
            paymentFixture.expectedAmount
        );

    });


    it("should isolate payment history between customers", async () => {

        const response = await secondCustomerApi()
            .get("/api/payments")
            .expect(200);

        assert.deepEqual(response.body.data, []);

    });


    it("should prevent reading another customer's payment", async () => {

        await secondCustomerApi()
            .get(`/api/payments/${paymentId}`)
            .expect(404);

    });


    it("should reject invalid payment IDs", async () => {

        await customerApi()
            .get("/api/payments/invalid-id")
            .expect(400);

    });


    it("should return 404 for nonexistent payments", async () => {

        await customerApi()
            .get("/api/payments/999999999")
            .expect(404);

    });


    // ========================================
    // ADMIN PAYMENT RETRIEVAL
    // ========================================

    it("should allow admin to retrieve all payments", async () => {

        const response = await adminApi()
            .get("/api/payments/admin")
            .expect(200);

        assert.equal(response.body.data.length, 1);

        assert.equal(
            String(response.body.data[0].id),
            String(paymentId)
        );

    });


    it("should allow admin to retrieve payment details", async () => {

        const response = await adminApi()
            .get(`/api/payments/admin/${paymentId}`)
            .expect(200);

        assert.equal(
            String(response.body.data.id),
            String(paymentId)
        );

    });


    it("should allow admin to retrieve payments by order", async () => {

        const response = await adminApi()
            .get(`/api/payments/admin/order/${orderId}`)
            .expect(200);

        assert.equal(response.body.data.length, 1);

        assert.equal(
            String(response.body.data[0].id),
            String(paymentId)
        );

    });


    it("should filter pending payments", async () => {

        const response = await adminApi()
            .get("/api/payments/admin")
            .query({
                status: "pending",
            })
            .expect(200);

        assert.equal(response.body.data.length, 1);

        assert.equal(
            response.body.data[0].payment_status,
            "pending"
        );

    });


    it("should reject invalid payment status filters", async () => {

        await adminApi()
            .get("/api/payments/admin")
            .query({
                status: "invalid-status",
            })
            .expect(400);

    });


    // ========================================
    // INVALID ORDER TRANSITIONS
    // ========================================

    it("should reject COD confirmation before delivery", async () => {

        await adminApi()
            .patch(`/api/payments/admin/order/${orderId}/confirm`)
            .expect(409);

    });


    it("should prevent skipping order lifecycle stages", async () => {

        const response = await updateOrderStatus(
            orderId,
            "delivered"
        );

        assert.equal(response.status, 409);

    });


    it("should reject invalid order status values", async () => {

        const response = await updateOrderStatus(
            orderId,
            "invalid-status"
        );

        assert.equal(response.status, 400);

    });


    it("should preserve order and payment after rejected operations", async () => {

        const response = await customerApi()
            .get(`/api/orders/${orderId}`)
            .expect(200);

        assert.equal(
            response.body.data.status,
            "pending"
        );

        assert.equal(
            response.body.data.status_history.length,
            1
        );

        const payment = await getPaymentFromDatabase(
            orderId
        );

        assert.equal(
            payment.payment_status,
            "pending"
        );

    });


    // ========================================
    // COMPLETE ORDER LIFECYCLE
    // ========================================

    for (const status of deliveryStatuses) {

        it(`should transition order to ${status}`, async () => {

            const response = await updateOrderStatus(
                orderId,
                status
            );

            assert.equal(response.status, 200);

            const order = await customerApi()
                .get(`/api/orders/${orderId}`)
                .expect(200);

            assert.equal(
                order.body.data.status,
                status
            );

            const payment = await getPaymentFromDatabase(
                orderId
            );

            assert.equal(
                payment.payment_status,
                "pending"
            );

        });

    }


    it("should record the delivery timestamp", async () => {

        const result = await pool.query(
            `
            SELECT status, delivered_at, cancelled_at
            FROM orders
            WHERE id = $1
            `,
            [orderId]
        );

        assert.equal(result.rows[0].status, "delivered");

        assert.ok(result.rows[0].delivered_at);

        assert.equal(
            result.rows[0].cancelled_at,
            null
        );

    });


    it("should record the complete order status history", async () => {

        const result = await pool.query(
            `
            SELECT old_status, new_status, changed_by
            FROM order_status_history
            WHERE order_id = $1
            ORDER BY id ASC
            `,
            [orderId]
        );

        assert.equal(result.rowCount, 6);

        assert.deepEqual(
            result.rows.map(row => row.new_status),
            expectedStatusHistory
        );

        assert.equal(result.rows[0].old_status, null);

        assert.equal(
            String(result.rows[0].changed_by),
            String(customerId)
        );

        for (let i = 1; i < result.rows.length; i++) {

            assert.equal(
                result.rows[i].old_status,
                expectedStatusHistory[i - 1]
            );

            assert.equal(
                String(result.rows[i].changed_by),
                String(adminId)
            );

        }

    });


    it("should prevent moving a delivered order backwards", async () => {

        const response = await updateOrderStatus(
            orderId,
            "preparing"
        );

        assert.equal(response.status, 409);

    });


    it("should prevent customer cancellation after delivery", async () => {

        await customerApi()
            .patch(`/api/orders/${orderId}/cancel`)
            .send(cancellationFixture)
            .expect(409);

    });


    // ========================================
    // COD PAYMENT CONFIRMATION
    // ========================================

    it("should allow admin to confirm COD payment after delivery", async () => {

        await adminApi()
            .patch(`/api/payments/admin/order/${orderId}/confirm`)
            .expect(200);

        const payment = await getPaymentFromDatabase(
            orderId
        );

        assert.equal(
            payment.payment_status,
            "paid"
        );

        assert.ok(payment.paid_at);

        firstPaidAt = new Date(
            payment.paid_at
        ).getTime();

        assert.equal(
            Number(payment.amount),
            paymentFixture.expectedAmount
        );

    });


    it("should expose updated payment status to the customer", async () => {

        const response = await customerApi()
            .get(`/api/payments/${paymentId}`)
            .expect(200);

        assert.equal(
            response.body.data.payment_status,
            "paid"
        );

        assert.ok(response.body.data.paid_at);

    });


    it("should handle duplicate COD confirmation idempotently", async () => {

        await adminApi()
            .patch(`/api/payments/admin/order/${orderId}/confirm`)
            .expect(200);

        const payment = await getPaymentFromDatabase(
            orderId
        );

        assert.equal(
            String(payment.id),
            String(paymentId)
        );

        assert.equal(
            payment.payment_status,
            "paid"
        );

        assert.equal(
            new Date(payment.paid_at).getTime(),
            firstPaidAt
        );

        assert.equal(
            Number(payment.amount),
            paymentFixture.expectedAmount
        );

    });


    it("should not create duplicate payment records", async () => {

        const result = await pool.query(
            `
            SELECT id
            FROM payments
            WHERE order_id = $1
            AND payment_method = 'cod'
            `,
            [orderId]
        );

        assert.equal(result.rowCount, 1);

    });


    it("should reject payment confirmation for nonexistent orders", async () => {

        await adminApi()
            .patch("/api/payments/admin/order/999999999/confirm")
            .expect(404);

    });


    // ========================================
    // ADMIN CANCELLATION
    // ========================================

    it("should create another order for cancellation testing", async () => {

        const order = await placeTestOrder();

        cancelledOrderId = order.id;

        assert.ok(cancelledOrderId);

        assert.notEqual(
            String(cancelledOrderId),
            String(orderId)
        );

        assert.equal(order.status, "pending");

    });


    it("should allow admin to cancel a confirmed order", async () => {

        const confirmed = await updateOrderStatus(
            cancelledOrderId,
            "confirmed"
        );

        assert.equal(confirmed.status, 200);

        await adminApi()
            .patch(`/api/orders/admin/${cancelledOrderId}/status`)
            .send(adminCancellationFixture)
            .expect(200);

        const response = await customerApi()
            .get(`/api/orders/${cancelledOrderId}`)
            .expect(200);

        assert.equal(
            response.body.data.status,
            "cancelled"
        );

        assert.ok(response.body.data.cancelled_at);

    });


    it("should mark cancelled order payment as failed", async () => {

        const payment = await getPaymentFromDatabase(
            cancelledOrderId
        );

        assert.equal(
            payment.payment_status,
            "failed"
        );

        assert.equal(payment.paid_at, null);

    });


    it("should prevent collecting COD for cancelled orders", async () => {

        await adminApi()
            .patch(`/api/payments/admin/order/${cancelledOrderId}/confirm`)
            .expect(409);

    });


    it("should prevent reopening a cancelled order", async () => {

        const response = await updateOrderStatus(
            cancelledOrderId,
            "confirmed"
        );

        assert.equal(response.status, 409);

    });


    // ========================================
    // PAYMENT FILTERS AND PAGINATION
    // ========================================

    it("should filter paid payments", async () => {

        const response = await adminApi()
            .get("/api/payments/admin")
            .query({
                status: "paid",
            })
            .expect(200);

        assert.equal(response.body.data.length, 1);

        assert.equal(
            String(response.body.data[0].id),
            String(paymentId)
        );

    });


    it("should filter failed payments", async () => {

        const response = await adminApi()
            .get("/api/payments/admin")
            .query({
                status: "failed",
            })
            .expect(200);

        assert.equal(response.body.data.length, 1);

        assert.equal(
            String(response.body.data[0].order_id),
            String(cancelledOrderId)
        );

    });


    it("should filter payments by payment method", async () => {

        const response = await adminApi()
            .get("/api/payments/admin")
            .query({
                paymentMethod: "cod",
            })
            .expect(200);

        assert.equal(response.body.data.length, 2);

        assert.ok(
            response.body.data.every(
                payment => payment.payment_method === "cod"
            )
        );

    });


    it("should support payment pagination", async () => {

        const response = await adminApi()
            .get("/api/payments/admin")
            .query({
                page: 1,
                limit: 1,
            })
            .expect(200);

        assert.equal(response.body.data.length, 1);

        assert.equal(
            Number(response.body.pagination.total),
            2
        );

        assert.equal(
            Number(response.body.pagination.totalPages),
            2
        );

    });


    it("should support payment search by customer email", async () => {

        const response = await adminApi()
            .get("/api/payments/admin")
            .query({
                search: customerFixture.email,
            })
            .expect(200);

        assert.equal(response.body.data.length, 2);

    });


    // ========================================
    // FINAL DATABASE INTEGRITY
    // ========================================

    it("should reconcile collected revenue without duplicate payments", async () => {

        const result = await pool.query(`
            SELECT
                COUNT(*) FILTER (
                    WHERE payment_status = 'paid'
                ) AS paid_count,

                COUNT(*) FILTER (
                    WHERE payment_status = 'failed'
                ) AS failed_count,

                COUNT(*) FILTER (
                    WHERE payment_status = 'pending'
                ) AS pending_count,

                COALESCE(
                    SUM(amount - refunded_amount) FILTER (
                        WHERE payment_status = 'paid'
                    ),
                    0
                ) AS total_revenue

            FROM payments
        `);

        const totals = result.rows[0];

        assert.equal(Number(totals.paid_count), 1);
        assert.equal(Number(totals.failed_count), 1);
        assert.equal(Number(totals.pending_count), 0);

        assert.equal(
            Number(totals.total_revenue),
            paymentFixture.expectedAmount
        );

    });

});