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
} from "../fixtures/payments.fixture.js";

import {
    expectedDashboard,
    expectedPopularItems,
} from "../fixtures/dashboard.fixture.js";

import {
    createTestUser,
    loginTestUser,
} from "../helpers/auth.helper.js";

import {
    api,
    authenticatedApi,
} from "../helpers/request.helper.js";


describe("Admin Dashboard API", () => {

    let customerToken;
    let secondCustomerToken;
    let adminToken;

    let customerId;
    let secondCustomerId;

    let addressId;
    let secondAddressId;

    let biryaniId;
    let pizzaId;

    const orderIds = [];

    const customerApi = () =>
        authenticatedApi(customerToken);

    const adminApi = () =>
        authenticatedApi(adminToken);


    const getDashboard = async (endpoint, query = {}) => {

        const response = await adminApi()
            .get(`/api/dashboard/${endpoint}`)
            .query(query)
            .expect(200);

        assert.equal(response.body.success, true);

        return response.body.data;

    };


    const assertMetrics = (actual, expected) => {

        assert.ok(actual);

        for (const [key, value] of Object.entries(expected)) {

            assert.ok(
                Object.hasOwn(actual, key),
                `Missing metric: ${key}`
            );

            assert.notEqual(actual[key], null);

            assert.equal(
                Number(actual[key]),
                value,
                `Incorrect metric: ${key}`
            );

        }

    };


    const placeTestOrder = async (token, deliveryAddressId) => {

        const client = authenticatedApi(token);

        await client
            .post("/api/cart/items")
            .send({
                menuItemId: biryaniId,
                quantity: 2,
            })
            .expect(200);

        await client
            .post("/api/cart/items")
            .send({
                menuItemId: pizzaId,
                quantity: 1,
            })
            .expect(200);

        const response = await client
            .post("/api/orders")
            .send({
                ...orderFixture,
                addressId: deliveryAddressId,
            })
            .expect(201);

        const order = response.body.data;

        orderIds.push(order.id);

        return order.id;

    };


    const deliverAndPay = async (orderId) => {

        for (const status of deliveryStatuses) {

            await adminApi()
                .patch(`/api/orders/admin/${orderId}/status`)
                .send({
                    status,
                    note: `Dashboard test: ${status}`,
                })
                .expect(200);

        }

        await adminApi()
            .patch(
                `/api/payments/admin/order/${orderId}/confirm`
            )
            .expect(200);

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

        const address = await customerApi()
            .post("/api/addresses")
            .send(homeAddressFixture)
            .expect(201);

        addressId = address.body.data.id;

        const secondAddress = await authenticatedApi(
            secondCustomerToken
        )
            .post("/api/addresses")
            .send({
                ...homeAddressFixture,
                fullName: secondCustomerFixture.name,
                phone: secondCustomerFixture.phone,
            })
            .expect(201);

        secondAddressId = secondAddress.body.data.id;

        const menuResult = await pool.query(`
            SELECT id, slug
            FROM menu_items
            WHERE slug IN (
                'chicken-biryani',
                'margherita-pizza'
            )
        `);

        assert.equal(menuResult.rowCount, 2);

        biryaniId = menuResult.rows.find(
            item => item.slug === "chicken-biryani"
        ).id;

        pizzaId = menuResult.rows.find(
            item => item.slug === "margherita-pizza"
        ).id;


        // Order 1: Delivered and paid

        const firstOrderId = await placeTestOrder(
            customerToken,
            addressId
        );

        await deliverAndPay(firstOrderId);


        // Order 2: Delivered and paid

        const secondOrderId = await placeTestOrder(
            secondCustomerToken,
            secondAddressId
        );

        await deliverAndPay(secondOrderId);


        // Order 3: Cancelled

        const thirdOrderId = await placeTestOrder(
            customerToken,
            addressId
        );

        await customerApi()
            .patch(`/api/orders/${thirdOrderId}/cancel`)
            .send(cancellationFixture)
            .expect(200);


        // Order 4: Pending

        await placeTestOrder(
            secondCustomerToken,
            secondAddressId
        );

    });


    after(async () => {

        await closeTestDatabase();

    });


    // ========================================
    // AUTHENTICATION AND AUTHORIZATION
    // 16 tests
    // ========================================

    const endpoints = [
        "overview",
        "orders",
        "revenue",
        "customers",
        "menu",
        "recent-orders",
        "popular-items",
        "daily-sales",
    ];


    for (const endpoint of endpoints) {

        it(`should reject unauthenticated ${endpoint} access`, async () => {

            await api()
                .get(`/api/dashboard/${endpoint}`)
                .expect(401);

        });


        it(`should prevent customer access to ${endpoint}`, async () => {

            await customerApi()
                .get(`/api/dashboard/${endpoint}`)
                .expect(403);

        });

    }


    // ========================================
    // ORDER STATISTICS
    // 3 tests
    // ========================================

    it("should return accurate order statistics", async () => {

        const data = await getDashboard("orders");

        assertMetrics(
            data,
            expectedDashboard.orders
        );

    });


    it("should reconcile all order status counts", async () => {

        const data = await getDashboard("orders");

        const total = [
            "pending_orders",
            "confirmed_orders",
            "preparing_orders",
            "ready_orders",
            "out_for_delivery_orders",
            "delivered_orders",
            "cancelled_orders",
        ].reduce(
            (sum, key) => sum + Number(data[key]),
            0
        );

        assert.equal(
            total,
            Number(data.total_orders)
        );

    });


    it("should report correct delivered and cancelled orders", async () => {

        const data = await getDashboard("orders");

        assert.equal(Number(data.delivered_orders), 2);
        assert.equal(Number(data.cancelled_orders), 1);
        assert.equal(Number(data.pending_orders), 1);

    });


    // ========================================
    // REVENUE STATISTICS
    // 4 tests
    // ========================================

    it("should return accurate revenue statistics", async () => {

        const data = await getDashboard("revenue");

        assertMetrics(
            data,
            expectedDashboard.revenue
        );

    });


    it("should exclude unpaid and cancelled orders from revenue", async () => {

        const data = await getDashboard("revenue");

        assert.equal(
            Number(data.total_revenue),
            1358.70
        );

    });


    it("should report outstanding payment amounts", async () => {

        const data = await getDashboard("revenue");

        assert.equal(
            Number(data.pending_amount),
            679.35
        );

        assert.equal(
            Number(data.pending_payments),
            1
        );

    });


    it("should reconcile payment status counts", async () => {

        const data = await getDashboard("revenue");

        const count =
            Number(data.paid_payments) +
            Number(data.pending_payments) +
            Number(data.failed_payments);

        assert.equal(count, 4);

        assert.equal(
            Number(data.total_refunds),
            0
        );

    });


    // ========================================
    // CUSTOMER STATISTICS
    // 2 tests
    // ========================================

    it("should return accurate customer statistics", async () => {

        const data = await getDashboard("customers");

        assertMetrics(
            data,
            expectedDashboard.customers
        );

    });


    it("should exclude admin accounts from customer statistics", async () => {

        const data = await getDashboard("customers");

        const result = await pool.query(`
            SELECT COUNT(*) AS total
            FROM users
        `);

        assert.equal(
            Number(result.rows[0].total),
            3
        );

        assert.equal(
            Number(data.total_customers),
            2
        );

    });


    // ========================================
    // MENU AND CATEGORY STATISTICS
    // 3 tests
    // ========================================

    it("should return accurate menu statistics", async () => {

        const data = await getDashboard("menu");

        assertMetrics(
            data.menu,
            expectedDashboard.menu
        );

    });


    it("should return accurate category statistics", async () => {

        const data = await getDashboard("menu");

        assertMetrics(
            data.categories,
            expectedDashboard.categories
        );

    });


    it("should reflect changes in menu availability", async () => {

        await adminApi()
            .patch(`/api/menu/${biryaniId}/availability`)
            .send({
                isAvailable: false,
            })
            .expect(200);

        try {

            const data = await getDashboard("menu");

            assert.equal(
                Number(data.menu.available_items),
                4
            );

            assert.equal(
                Number(data.menu.unavailable_items),
                1
            );

        } finally {

            await adminApi()
                .patch(`/api/menu/${biryaniId}/availability`)
                .send({
                    isAvailable: true,
                })
                .expect(200);

        }

    });


    // ========================================
    // RECENT ORDERS
    // 4 tests
    // ========================================

    it("should return recent orders", async () => {

        const data = await getDashboard("recent-orders");

        assert.ok(Array.isArray(data));

        assert.equal(data.length, 4);

        assert.deepEqual(
            data.map(order => String(order.id)).sort(),
            orderIds.map(String).sort()
        );

    });


    it("should return newest orders first", async () => {

        const data = await getDashboard("recent-orders");

        assert.deepEqual(
            data.map(order => String(order.id)),
            [...orderIds].reverse().map(String)
        );

    });


    it("should respect recent order limits", async () => {

        const data = await getDashboard(
            "recent-orders",
            { limit: 2 }
        );

        assert.equal(data.length, 2);

        assert.equal(
            String(data[0].id),
            String(orderIds[3])
        );

    });


    it("should reject invalid recent order limits", async () => {

        for (const limit of [0, -1, 101, "invalid"]) {

            await adminApi()
                .get("/api/dashboard/recent-orders")
                .query({ limit })
                .expect(400);

        }

    });


    // ========================================
    // POPULAR FOOD ITEMS
    // 4 tests
    // ========================================

    it("should return popular food items", async () => {

        const data = await getDashboard("popular-items");

        assert.ok(Array.isArray(data));

        assert.equal(data.length, 2);

        for (const expected of expectedPopularItems) {

            const item = data.find(
                row => row.item_name === expected.item_name
            );

            assert.ok(item);

            assert.equal(
                Number(item.total_quantity_sold),
                expected.total_quantity_sold
            );

            assert.equal(
                Number(item.total_orders),
                expected.total_orders
            );

            assert.equal(
                Number(item.item_sales),
                expected.item_sales
            );

        }

    });


    it("should exclude cancelled and pending orders from popular items", async () => {

        const data = await getDashboard("popular-items");

        const totalQuantity = data.reduce(
            (sum, item) =>
                sum + Number(item.total_quantity_sold),
            0
        );

        assert.equal(totalQuantity, 6);

    });


    it("should respect popular item limits", async () => {

        const data = await getDashboard(
            "popular-items",
            { limit: 1 }
        );

        assert.equal(data.length, 1);

        assert.equal(
            data[0].item_name,
            "Chicken Biryani"
        );

    });


    it("should reject invalid popular item limits", async () => {

        for (const limit of [0, -1, 101, "invalid"]) {

            await adminApi()
                .get("/api/dashboard/popular-items")
                .query({ limit })
                .expect(400);

        }

    });


    // ========================================
    // DAILY SALES
    // 5 tests
    // ========================================

    it("should return seven days of sales data", async () => {

        const data = await getDashboard(
            "daily-sales",
            { days: 7 }
        );

        assert.ok(Array.isArray(data));

        assert.equal(data.length, 7);

    });


    it("should return accurate daily sales revenue", async () => {

        const data = await getDashboard(
            "daily-sales",
            { days: 7 }
        );

        const total = data.reduce(
            (sum, day) =>
                sum + Math.round(
                    Number(day.gross_collections) * 100
                ),
            0
        );

        assert.equal(total, 135870);

    });


    it("should count only paid orders in daily sales", async () => {

        const data = await getDashboard(
            "daily-sales",
            { days: 7 }
        );

        const count = data.reduce(
            (sum, day) =>
                sum + Number(day.paid_orders),
            0
        );

        assert.equal(count, 2);

    });


    it("should zero-fill days without sales", async () => {

        const data = await getDashboard(
            "daily-sales",
            { days: 7 }
        );

        const emptyDays = data.filter(
            day => Number(day.paid_orders) === 0
        );

        assert.ok(emptyDays.length >= 5);

        assert.ok(
            emptyDays.every(
                day => Number(day.gross_collections) === 0
            )
        );

    });


    it("should reject invalid daily sales ranges", async () => {

        for (const days of [0, -1, 366, "invalid"]) {

            await adminApi()
                .get("/api/dashboard/daily-sales")
                .query({ days })
                .expect(400);

        }

    });


    // ========================================
    // DASHBOARD OVERVIEW
    // 3 tests
    // ========================================

    it("should return complete dashboard overview", async () => {

        const data = await getDashboard("overview");

        assert.ok(data.orders);
        assert.ok(data.revenue);
        assert.ok(data.customers);
        assert.ok(data.menu);
        assert.ok(data.categories);

    });


    it("should return consistent overview metrics", async () => {

        const data = await getDashboard("overview");

        assertMetrics(
            data.orders,
            expectedDashboard.orders
        );

        assertMetrics(
            data.revenue,
            expectedDashboard.revenue
        );

        assertMetrics(
            data.customers,
            expectedDashboard.customers
        );

        assertMetrics(
            data.menu,
            expectedDashboard.menu
        );

        assertMetrics(
            data.categories,
            expectedDashboard.categories
        );

    });


    it("should include a valid overview generation timestamp", async () => {

        const data = await getDashboard("overview");

        assert.ok(data.generated_at);

        const timestamp = Date.parse(
            data.generated_at
        );

        assert.ok(Number.isFinite(timestamp));

        assert.ok(
            Math.abs(Date.now() - timestamp) < 60000
        );

    });


    // ========================================
    // DATABASE RECONCILIATION
    // 2 tests
    // ========================================

    it("should reconcile dashboard revenue with PostgreSQL", async () => {

        const data = await getDashboard("revenue");

        const result = await pool.query(`
            SELECT
                COALESCE(
                    SUM(amount - refunded_amount),
                    0
                ) AS revenue
            FROM payments
            WHERE currency = 'INR'
            AND payment_status IN (
                'paid',
                'partially_refunded',
                'refunded'
            )
        `);

        assert.equal(
            Number(data.total_revenue),
            Number(result.rows[0].revenue)
        );

        assert.equal(
            Number(result.rows[0].revenue),
            1358.70
        );

    });


    it("should preserve consistent order and payment records", async () => {

        const result = await pool.query(`
            SELECT
                (SELECT COUNT(*) FROM orders)
                    AS total_orders,

                (SELECT COUNT(*) FROM payments)
                    AS total_payments,

                (SELECT COUNT(*) FROM order_items)
                    AS total_order_items,

                (SELECT COUNT(*) FROM cart_items)
                    AS total_cart_items
        `);

        const data = result.rows[0];

        assert.equal(Number(data.total_orders), 4);
        assert.equal(Number(data.total_payments), 4);
        assert.equal(Number(data.total_order_items), 8);
        assert.equal(Number(data.total_cart_items), 0);

        const customers = await pool.query(`
            SELECT user_id, COUNT(*) AS total
            FROM orders
            GROUP BY user_id
        `);

        assert.equal(customers.rowCount, 2);

        for (const id of [customerId, secondCustomerId]) {

            const row = customers.rows.find(
                item => String(item.user_id) === String(id)
            );

            assert.ok(row);

            assert.equal(Number(row.total), 2);

        }

    });

});