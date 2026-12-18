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
    menuItemFixture,
    updatedMenuItemFixture,
} from "../fixtures/menu.fixture.js";

import {
    createTestUser,
    loginTestUser,
} from "../helpers/auth.helper.js";

import {
    api,
    authenticatedApi,
} from "../helpers/request.helper.js";


describe("Menu API", () => {

    let adminToken;
    let customerToken;
    let categoryId;
    let seededMenuItemId;
    let createdMenuItemId;


    before(async () => {

        await connectTestDatabase();
        await resetTestDatabase();

        await createTestUser(customerFixture);
        await createTestUser(adminFixture, "admin");

        customerToken = await loginTestUser(
            customerFixture
        );

        adminToken = await loginTestUser(
            adminFixture
        );

        const categoryResult = await pool.query(
            "SELECT id FROM categories WHERE slug = $1",
            ["biryani"]
        );

        assert.equal(categoryResult.rowCount, 1);

        categoryId = categoryResult.rows[0].id;

        const menuResult = await pool.query(
            "SELECT id FROM menu_items WHERE slug = $1",
            ["chicken-biryani"]
        );

        assert.equal(menuResult.rowCount, 1);

        seededMenuItemId = menuResult.rows[0].id;

    });


    after(async () => {

        await closeTestDatabase();

    });


    // ========================================
    // PUBLIC MENU TESTS
    // ========================================

    it("should return all available menu items", async () => {

        const response = await api()
            .get("/api/menu")
            .expect(200);

        assert.equal(response.body.success, true);

        assert.ok(Array.isArray(response.body.data));

        assert.equal(response.body.data.length, 5);

        assert.ok(
            response.body.data.every(
                item => item.is_available === true
            )
        );

    });


    it("should return menu item details", async () => {

        const response = await api()
            .get(`/api/menu/${seededMenuItemId}`)
            .expect(200);

        assert.equal(response.body.success, true);

        assert.equal(
            response.body.data.name,
            "Chicken Biryani"
        );

        assert.equal(
            Number(response.body.data.selling_price),
            199
        );

    });


    it("should return 404 for a missing menu item", async () => {

        await api()
            .get("/api/menu/999999999")
            .expect(404);

    });


    it("should reject invalid menu item ID", async () => {

        await api()
            .get("/api/menu/invalid-id")
            .expect(400);

    });


    // ========================================
    // SEARCH AND FILTER TESTS
    // ========================================

    it("should search menu items by name", async () => {

        const response = await api()
            .get("/api/menu")
            .query({ search: "biryani" })
            .expect(200);

        assert.equal(response.body.data.length, 1);

        assert.equal(
            response.body.data[0].name,
            "Chicken Biryani"
        );

    });


    it("should support case-insensitive search", async () => {

        const response = await api()
            .get("/api/menu")
            .query({ search: "PIZZA" })
            .expect(200);

        assert.equal(response.body.data.length, 1);

        assert.equal(
            response.body.data[0].name,
            "Margherita Pizza"
        );

    });


    it("should return empty results for unmatched search", async () => {

        const response = await api()
            .get("/api/menu")
            .query({ search: "nonexistentfood" })
            .expect(200);

        assert.equal(response.body.data.length, 0);

    });


    it("should filter menu items by category", async () => {

        const response = await api()
            .get("/api/menu")
            .query({ categoryId })
            .expect(200);

        assert.equal(response.body.data.length, 1);

        assert.ok(
            response.body.data.every(
                item =>
                    String(item.category_id) ===
                    String(categoryId)
            )
        );

    });


    it("should filter vegetarian food", async () => {

        const response = await api()
            .get("/api/menu")
            .query({ isVeg: true })
            .expect(200);

        assert.equal(response.body.data.length, 4);

        assert.ok(
            response.body.data.every(
                item => item.is_veg === true
            )
        );

    });


    it("should filter non-vegetarian food", async () => {

        const response = await api()
            .get("/api/menu")
            .query({ isVeg: false })
            .expect(200);

        assert.equal(response.body.data.length, 1);

        assert.ok(
            response.body.data.every(
                item => item.is_veg === false
            )
        );

    });


    it("should filter menu items by selling price", async () => {

        const response = await api()
            .get("/api/menu")
            .query({
                minPrice: 100,
                maxPrice: 150,
            })
            .expect(200);

        assert.equal(response.body.data.length, 2);

        assert.ok(
            response.body.data.every(item => {

                const price = Number(
                    item.selling_price
                );

                return price >= 100 && price <= 150;

            })
        );

    });


    it("should sort menu items by ascending price", async () => {

        const response = await api()
            .get("/api/menu")
            .query({ sort: "price_asc" })
            .expect(200);

        const prices = response.body.data.map(
            item => Number(item.selling_price)
        );

        assert.equal(prices.length, 5);

        assert.deepEqual(
            prices,
            [...prices].sort((a, b) => a - b)
        );

    });


    it("should sort menu items by descending price", async () => {

        const response = await api()
            .get("/api/menu")
            .query({ sort: "price_desc" })
            .expect(200);

        const prices = response.body.data.map(
            item => Number(item.selling_price)
        );

        assert.equal(prices.length, 5);

        assert.deepEqual(
            prices,
            [...prices].sort((a, b) => b - a)
        );

    });


    it("should paginate menu results", async () => {

        const response = await api()
            .get("/api/menu")
            .query({
                page: 2,
                limit: 2,
            })
            .expect(200);

        assert.equal(response.body.data.length, 2);

        assert.equal(
            Number(response.body.pagination.page),
            2
        );

        assert.equal(
            Number(response.body.pagination.limit),
            2
        );

        assert.equal(
            Number(response.body.pagination.total),
            5
        );

        assert.equal(
            Number(response.body.pagination.totalPages),
            3
        );

    });


    it("should reject invalid pagination parameters", async () => {

        await api()
            .get("/api/menu")
            .query({
                page: 0,
                limit: 1000,
            })
            .expect(400);

    });


    it("should reject invalid sorting parameters", async () => {

        await api()
            .get("/api/menu")
            .query({ sort: "invalid-sort" })
            .expect(400);

    });


    // ========================================
    // AUTHORIZATION TESTS
    // ========================================

    it("should reject unauthenticated menu creation", async () => {

        await api()
            .post("/api/menu")
            .send({
                ...menuItemFixture,
                categoryId,
            })
            .expect(401);

    });


    it("should prevent customers from creating menu items", async () => {

        await authenticatedApi(customerToken)
            .post("/api/menu")
            .send({
                ...menuItemFixture,
                categoryId,
            })
            .expect(403);

    });


    it("should prevent customers from accessing admin menu", async () => {

        await authenticatedApi(customerToken)
            .get("/api/menu/admin")
            .expect(403);

    });


    // ========================================
    // ADMIN CRUD TESTS
    // ========================================

    it("should allow admin to create a menu item", async () => {

        const response = await authenticatedApi(adminToken)
            .post("/api/menu")
            .send({
                ...menuItemFixture,
                categoryId,
            })
            .expect(201);

        assert.equal(response.body.success, true);

        createdMenuItemId = response.body.data.id;

        assert.ok(createdMenuItemId);

        assert.equal(
            response.body.data.name,
            menuItemFixture.name
        );

        assert.equal(
            Number(response.body.data.price),
            299
        );

    });


    it("should reject duplicate menu items", async () => {

        await authenticatedApi(adminToken)
            .post("/api/menu")
            .send({
                ...menuItemFixture,
                categoryId,
            })
            .expect(409);

    });


    it("should reject invalid menu item prices", async () => {

        await authenticatedApi(adminToken)
            .post("/api/menu")
            .send({
                ...menuItemFixture,
                name: "Invalid Price Item",
                categoryId,
                price: -100,
            })
            .expect(400);

    });


    it("should reject discount price greater than original price", async () => {

        await authenticatedApi(adminToken)
            .post("/api/menu")
            .send({
                ...menuItemFixture,
                name: "Invalid Discount Item",
                categoryId,
                price: 100,
                discountPrice: 200,
            })
            .expect(400);

    });


    it("should allow admin to update menu item", async () => {

        const response = await authenticatedApi(adminToken)
            .patch(`/api/menu/${createdMenuItemId}`)
            .send(updatedMenuItemFixture)
            .expect(200);

        assert.equal(response.body.success, true);

        assert.equal(
            Number(response.body.data.price),
            349
        );

        assert.equal(
            Number(response.body.data.discount_price),
            299
        );

        assert.equal(
            Number(response.body.data.preparation_time),
            25
        );

    });


    // ========================================
    // AVAILABILITY TESTS
    // ========================================

    it("should allow admin to disable menu availability", async () => {

        const response = await authenticatedApi(adminToken)
            .patch(
                `/api/menu/${createdMenuItemId}/availability`
            )
            .send({ isAvailable: false })
            .expect(200);

        assert.equal(
            response.body.data.is_available,
            false
        );

    });


    it("should hide unavailable items from public menu", async () => {

        const response = await api()
            .get("/api/menu")
            .expect(200);

        assert.ok(
            !response.body.data.some(
                item =>
                    String(item.id) ===
                    String(createdMenuItemId)
            )
        );

    });


    it("should return 404 for unavailable item details", async () => {

        await api()
            .get(`/api/menu/${createdMenuItemId}`)
            .expect(404);

    });


    it("should include unavailable items in admin menu", async () => {

        const response = await authenticatedApi(adminToken)
            .get("/api/menu/admin")
            .expect(200);

        const item = response.body.data.find(
            item =>
                String(item.id) ===
                String(createdMenuItemId)
        );

        assert.ok(item);

        assert.equal(item.is_available, false);

    });


    it("should allow admin to restore availability", async () => {

        const response = await authenticatedApi(adminToken)
            .patch(
                `/api/menu/${createdMenuItemId}/availability`
            )
            .send({ isAvailable: true })
            .expect(200);

        assert.equal(
            response.body.data.is_available,
            true
        );

    });


    // ========================================
    // FEATURED MENU TESTS
    // ========================================

    it("should allow admin to mark an item as featured", async () => {

        const response = await authenticatedApi(adminToken)
            .patch(
                `/api/menu/${createdMenuItemId}/featured`
            )
            .send({ isFeatured: true })
            .expect(200);

        assert.equal(
            response.body.data.is_featured,
            true
        );

    });


    it("should return featured menu items", async () => {

        const response = await api()
            .get("/api/menu/featured")
            .expect(200);

        assert.ok(Array.isArray(response.body.data));

        assert.ok(
            response.body.data.some(
                item =>
                    String(item.id) ===
                    String(createdMenuItemId)
            )
        );

        assert.ok(
            response.body.data.every(
                item => item.is_featured === true
            )
        );

    });


    it("should allow admin to remove featured status", async () => {

        const response = await authenticatedApi(adminToken)
            .patch(
                `/api/menu/${createdMenuItemId}/featured`
            )
            .send({ isFeatured: false })
            .expect(200);

        assert.equal(
            response.body.data.is_featured,
            false
        );

    });


    // ========================================
    // DELETE TESTS
    // ========================================

    it("should prevent customers from deleting menu items", async () => {

        await authenticatedApi(customerToken)
            .delete(`/api/menu/${createdMenuItemId}`)
            .expect(403);

    });


    it("should allow admin to delete menu items", async () => {

        const response = await authenticatedApi(adminToken)
            .delete(`/api/menu/${createdMenuItemId}`)
            .expect(200);

        assert.equal(response.body.success, true);

        const result = await pool.query(
            "SELECT id FROM menu_items WHERE id = $1",
            [createdMenuItemId]
        );

        assert.equal(result.rowCount, 0);

    });


    it("should return 404 for deleted menu items", async () => {

        await api()
            .get(`/api/menu/${createdMenuItemId}`)
            .expect(404);

    });

});