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
    cartFixture,
    expectedCartTotals,
} from "../fixtures/cart.fixture.js";

import {
    createTestUser,
    loginTestUser,
} from "../helpers/auth.helper.js";

import {
    api,
    authenticatedApi,
} from "../helpers/request.helper.js";


describe("Cart API", () => {

    let customerToken;
    let secondCustomerToken;
    let adminToken;

    let customerId;
    let biryaniId;
    let pizzaId;
    let biryaniCartItemId;
    let pizzaCartItemId;

    const customerApi = () =>
        authenticatedApi(customerToken);

    const secondCustomerApi = () =>
        authenticatedApi(secondCustomerToken);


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
    // AUTHORIZATION
    // ========================================

    it("should reject unauthenticated cart access", async () => {

        await api()
            .get("/api/cart")
            .expect(401);

    });


    it("should reject unauthenticated cart mutations", async () => {

        await api()
            .post("/api/cart/items")
            .send({
                menuItemId: biryaniId,
                quantity: 1,
            })
            .expect(401);

    });


    it("should prevent admin from accessing customer cart", async () => {

        await authenticatedApi(adminToken)
            .get("/api/cart")
            .expect(403);

    });


    // ========================================
    // CART CREATION
    // ========================================

    it("should return an empty cart", async () => {

        const response = await customerApi()
            .get("/api/cart")
            .expect(200);

        assert.equal(response.body.success, true);

        assert.deepEqual(
            response.body.data.items,
            []
        );

        assert.equal(
            Number(response.body.data.totals.subtotal),
            0
        );

        assert.equal(
            response.body.data.can_checkout,
            false
        );

    });


  it("should not create unnecessary cart records when reading an empty cart", async () => {

    await customerApi()
        .get("/api/cart")
        .expect(200);

    await customerApi()
        .get("/api/cart")
        .expect(200);

    const result = await pool.query(
        "SELECT id FROM carts WHERE user_id = $1",
        [customerId]
    );

    assert.equal(result.rowCount, 0);

});


    // ========================================
    // ADD CART ITEMS
    // ========================================

    it("should add a menu item to the cart", async () => {

        const response = await customerApi()
            .post("/api/cart/items")
            .send({
                menuItemId: biryaniId,
                quantity: 1,
            });

        assert.ok(
            [200, 201].includes(response.status)
        );

        const cart = await customerApi()
            .get("/api/cart")
            .expect(200);

        assert.equal(cart.body.data.items.length, 1);

        const item = cart.body.data.items[0];

        biryaniCartItemId = item.id;

        assert.ok(biryaniCartItemId);

        assert.equal(Number(item.quantity), 1);

        assert.equal(
            Number(item.selling_price),
            199
        );

    });


    it("should merge duplicate menu items", async () => {

        const response = await customerApi()
            .post("/api/cart/items")
            .send({
                menuItemId: biryaniId,
                quantity: 1,
            });

        assert.ok(
            [200, 201].includes(response.status)
        );

        const cart = await customerApi()
            .get("/api/cart")
            .expect(200);

        assert.equal(cart.body.data.items.length, 1);

        assert.equal(
            Number(cart.body.data.items[0].quantity),
            cartFixture.biryaniQuantity
        );

        assert.equal(
            String(cart.body.data.items[0].id),
            String(biryaniCartItemId)
        );

    });

    it("should maintain exactly one cart per customer after adding items", async () => {

    const result = await pool.query(
        "SELECT id FROM carts WHERE user_id = $1",
        [customerId]
    );

    assert.equal(result.rowCount, 1);

    const cartItems = await pool.query(
        `SELECT quantity
         FROM cart_items
         WHERE cart_id = $1
         AND menu_item_id = $2`,
        [result.rows[0].id, biryaniId]
    );

    assert.equal(cartItems.rowCount, 1);
    assert.equal(Number(cartItems.rows[0].quantity), 2);

});

    it("should add a different menu item", async () => {

        const response = await customerApi()
            .post("/api/cart/items")
            .send({
                menuItemId: pizzaId,
                quantity: cartFixture.pizzaQuantity,
            });

        assert.ok(
            [200, 201].includes(response.status)
        );

        const cart = await customerApi()
            .get("/api/cart")
            .expect(200);

        assert.equal(cart.body.data.items.length, 2);

        const pizza = cart.body.data.items.find(
            item =>
                String(item.menu_item_id) ===
                String(pizzaId)
        );

        assert.ok(pizza);

        pizzaCartItemId = pizza.id;

    });


    // ========================================
    // PRICE CALCULATIONS
    // ========================================

    it("should calculate correct original subtotal", async () => {

        const response = await customerApi()
            .get("/api/cart")
            .expect(200);

        assert.equal(
            Number(
                response.body.data.totals.original_subtotal
            ),
            expectedCartTotals.originalSubtotal
        );

    });


    it("should calculate correct total discount", async () => {

        const response = await customerApi()
            .get("/api/cart")
            .expect(200);

        assert.equal(
            Number(response.body.data.totals.total_discount),
            expectedCartTotals.totalDiscount
        );

    });


    it("should calculate correct discounted subtotal", async () => {

        const response = await customerApi()
            .get("/api/cart")
            .expect(200);

        assert.equal(
            Number(response.body.data.totals.subtotal),
            expectedCartTotals.subtotal
        );

    });


    it("should calculate correct cart quantities", async () => {

        const response = await customerApi()
            .get("/api/cart")
            .expect(200);

        const totals = response.body.data.totals;

        assert.equal(
            Number(totals.unique_items),
            expectedCartTotals.uniqueItems
        );

        assert.equal(
            Number(totals.total_quantity),
            expectedCartTotals.totalQuantity
        );

        assert.equal(
            response.body.data.can_checkout,
            true
        );

    });


    // ========================================
    // VALIDATION
    // ========================================

    for (const quantity of [0, -1, 1.5, 100]) {

        it(`should reject invalid quantity ${quantity}`, async () => {

            await customerApi()
                .post("/api/cart/items")
                .send({
                    menuItemId: biryaniId,
                    quantity,
                })
                .expect(400);

        });

    }


    it("should reject an invalid menu item ID", async () => {

        await customerApi()
            .post("/api/cart/items")
            .send({
                menuItemId: "invalid-id",
                quantity: 1,
            })
            .expect(400);

    });


    it("should reject a nonexistent menu item", async () => {

        const response = await customerApi()
            .post("/api/cart/items")
            .send({
                menuItemId: "999999999",
                quantity: 1,
            });

        assert.ok(
            [404, 409].includes(response.status)
        );

        assert.equal(response.body.success, false);

    });


    it("should reject combined quantity above 99", async () => {

        const response = await customerApi()
            .post("/api/cart/items")
            .send({
                menuItemId: biryaniId,
                quantity: 98,
            });

        assert.ok(
            [400, 409].includes(response.status)
        );

        const cart = await customerApi()
            .get("/api/cart")
            .expect(200);

        const item = cart.body.data.items.find(
            item =>
                String(item.id) ===
                String(biryaniCartItemId)
        );

        assert.equal(Number(item.quantity), 2);

    });


    // ========================================
    // UPDATE QUANTITY
    // ========================================

    it("should update cart item quantity", async () => {

        await customerApi()
            .patch(`/api/cart/items/${biryaniCartItemId}`)
            .send({
                quantity: cartFixture.updatedQuantity,
            })
            .expect(200);

        const cart = await customerApi()
            .get("/api/cart")
            .expect(200);

        const item = cart.body.data.items.find(
            item =>
                String(item.id) ===
                String(biryaniCartItemId)
        );

        assert.equal(Number(item.quantity), 3);

        assert.equal(
            Number(cart.body.data.totals.subtotal),
            846
        );

    });


    it("should reject invalid quantity updates", async () => {

        await customerApi()
            .patch(`/api/cart/items/${biryaniCartItemId}`)
            .send({ quantity: 0 })
            .expect(400);

    });


    // ========================================
    // CUSTOMER ISOLATION
    // ========================================

    it("should isolate carts between customers", async () => {

        const response = await secondCustomerApi()
            .get("/api/cart")
            .expect(200);

        assert.deepEqual(response.body.data.items, []);

    });


    it("should prevent updating another customer's cart item", async () => {

        await secondCustomerApi()
            .patch(`/api/cart/items/${biryaniCartItemId}`)
            .send({ quantity: 10 })
            .expect(404);

    });


    it("should prevent deleting another customer's cart item", async () => {

        await secondCustomerApi()
            .delete(`/api/cart/items/${biryaniCartItemId}`)
            .expect(404);

    });


    it("should preserve the original cart after unauthorized operations", async () => {

        const response = await customerApi()
            .get("/api/cart")
            .expect(200);

        assert.equal(response.body.data.items.length, 2);

        assert.equal(
            Number(response.body.data.totals.subtotal),
            846
        );

    });


    // ========================================
    // MENU AVAILABILITY
    // ========================================

    it("should block checkout when a cart item becomes unavailable", async () => {

        await authenticatedApi(adminToken)
            .patch(`/api/menu/${biryaniId}/availability`)
            .send({ isAvailable: false })
            .expect(200);

        const response = await customerApi()
            .get("/api/cart")
            .expect(200);

        assert.equal(
            response.body.data.can_checkout,
            false
        );

        assert.equal(
            Number(
                response.body.data.totals.unavailable_items
            ),
            1
        );

    });


    it("should reject adding unavailable menu items", async () => {

        const response = await secondCustomerApi()
            .post("/api/cart/items")
            .send({
                menuItemId: biryaniId,
                quantity: 1,
            });

        assert.ok(
            [400, 404, 409].includes(response.status)
        );

        assert.equal(response.body.success, false);

        const cart = await secondCustomerApi()
            .get("/api/cart")
            .expect(200);

        assert.deepEqual(cart.body.data.items, []);

    });


    it("should restore checkout when availability returns", async () => {

        await authenticatedApi(adminToken)
            .patch(`/api/menu/${biryaniId}/availability`)
            .send({ isAvailable: true })
            .expect(200);

        const response = await customerApi()
            .get("/api/cart")
            .expect(200);

        assert.equal(
            response.body.data.can_checkout,
            true
        );

    });


    // ========================================
    // DELETE AND CLEAR CART
    // ========================================

    it("should remove an individual cart item", async () => {

        await customerApi()
            .delete(`/api/cart/items/${pizzaCartItemId}`)
            .expect(200);

        const response = await customerApi()
            .get("/api/cart")
            .expect(200);

        assert.equal(response.body.data.items.length, 1);

        assert.equal(
            Number(response.body.data.totals.subtotal),
            597
        );

    });


    it("should return 404 for a deleted cart item", async () => {

        await customerApi()
            .delete(`/api/cart/items/${pizzaCartItemId}`)
            .expect(404);

    });


    it("should allow another customer to maintain an independent cart", async () => {

        const response = await secondCustomerApi()
            .post("/api/cart/items")
            .send({
                menuItemId: pizzaId,
                quantity: 1,
            });

        assert.ok(
            [200, 201].includes(response.status)
        );

        const cart = await secondCustomerApi()
            .get("/api/cart")
            .expect(200);

        assert.equal(cart.body.data.items.length, 1);

    });


    it("should clear the customer cart", async () => {

        await customerApi()
            .delete("/api/cart")
            .expect(200);

        const response = await customerApi()
            .get("/api/cart")
            .expect(200);

        assert.deepEqual(response.body.data.items, []);

        assert.equal(
            Number(response.body.data.totals.subtotal),
            0
        );

        assert.equal(
            response.body.data.can_checkout,
            false
        );

    });


    it("should preserve another customer's cart after clearing", async () => {

        const response = await secondCustomerApi()
            .get("/api/cart")
            .expect(200);

        assert.equal(response.body.data.items.length, 1);

        assert.equal(
            Number(response.body.data.totals.subtotal),
            249
        );

    });


 it("should verify cleared cart directly in PostgreSQL", async () => {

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

});