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
    categoryFixture,
    updatedCategoryFixture,
} from "../fixtures/menu.fixture.js";

import {
    createTestUser,
    loginTestUser,
} from "../helpers/auth.helper.js";

import {
    api,
    authenticatedApi,
} from "../helpers/request.helper.js";


describe("Category API", () => {

    let adminToken;
    let customerToken;
    let categoryId;
    let seededCategoryId;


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

        const result = await pool.query(
            "SELECT id FROM categories WHERE slug = $1",
            ["biryani"]
        );

        assert.equal(result.rowCount, 1);

        seededCategoryId = result.rows[0].id;

    });


    after(async () => {

        await closeTestDatabase();

    });


    // PUBLIC CATEGORY TESTS

    it("should return all active categories", async () => {

        const response = await api()
            .get("/api/categories")
            .expect(200);

        assert.equal(response.body.success, true);
        assert.ok(Array.isArray(response.body.data));
        assert.equal(response.body.data.length, 5);

        assert.ok(
            response.body.data.every(
                category => category.is_active === true
            )
        );

    });


    it("should return category details", async () => {

        const response = await api()
            .get(`/api/categories/${seededCategoryId}`)
            .expect(200);

        assert.equal(response.body.success, true);
        assert.equal(response.body.data.name, "Biryani");

    });


    it("should return 404 for a missing category", async () => {

        await api()
            .get("/api/categories/999999999")
            .expect(404);

    });


    it("should reject an invalid category ID", async () => {

        await api()
            .get("/api/categories/invalid-id")
            .expect(400);

    });


    // AUTHORIZATION TESTS

    it("should reject unauthenticated category creation", async () => {

        await api()
            .post("/api/categories")
            .send(categoryFixture)
            .expect(401);

    });


    it("should prevent customers from creating categories", async () => {

        await authenticatedApi(customerToken)
            .post("/api/categories")
            .send(categoryFixture)
            .expect(403);

    });


    it("should prevent customers from accessing admin categories", async () => {

        await authenticatedApi(customerToken)
            .get("/api/categories/admin")
            .expect(403);

    });


    // ADMIN CATEGORY CRUD TESTS

    it("should allow admin to create a category", async () => {

        const response = await authenticatedApi(adminToken)
            .post("/api/categories")
            .send(categoryFixture)
            .expect(201);

        assert.equal(response.body.success, true);

        categoryId = response.body.data.id;

        assert.ok(categoryId);

        assert.equal(
            response.body.data.name,
            categoryFixture.name
        );

        assert.equal(
            response.body.data.slug,
            "test-desserts"
        );

    });


    it("should reject duplicate categories", async () => {

        await authenticatedApi(adminToken)
            .post("/api/categories")
            .send(categoryFixture)
            .expect(409);

    });


    it("should reject invalid category data", async () => {

        await authenticatedApi(adminToken)
            .post("/api/categories")
            .send({
                name: "",
                displayOrder: -1,
            })
            .expect(400);

    });


    it("should allow admin to update a category", async () => {

        const response = await authenticatedApi(adminToken)
            .patch(`/api/categories/${categoryId}`)
            .send(updatedCategoryFixture)
            .expect(200);

        assert.equal(response.body.success, true);

        assert.equal(
            response.body.data.name,
            updatedCategoryFixture.name
        );

    });


    it("should allow admin to deactivate a category", async () => {

        const response = await authenticatedApi(adminToken)
            .patch(`/api/categories/${categoryId}/status`)
            .send({
                isActive: false,
            })
            .expect(200);

        assert.equal(
            response.body.data.is_active,
            false
        );

    });


    it("should hide inactive categories from public listing", async () => {

        const response = await api()
            .get("/api/categories")
            .expect(200);

        assert.equal(response.body.data.length, 5);

        assert.ok(
            !response.body.data.some(
                category =>
                    String(category.id) === String(categoryId)
            )
        );

    });


    it("should include inactive categories in admin listing", async () => {

        const response = await authenticatedApi(adminToken)
            .get("/api/categories/admin")
            .expect(200);

        const category = response.body.data.find(
            item => String(item.id) === String(categoryId)
        );

        assert.ok(category);
        assert.equal(category.is_active, false);

    });


    it("should allow admin to reactivate a category", async () => {

        const response = await authenticatedApi(adminToken)
            .patch(`/api/categories/${categoryId}/status`)
            .send({
                isActive: true,
            })
            .expect(200);

        assert.equal(
            response.body.data.is_active,
            true
        );

    });


    it("should prevent deletion of categories containing menu items", async () => {

        await authenticatedApi(adminToken)
            .delete(`/api/categories/${seededCategoryId}`)
            .expect(409);

    });


    it("should allow admin to delete an empty category", async () => {

        const response = await authenticatedApi(adminToken)
            .delete(`/api/categories/${categoryId}`)
            .expect(200);

        assert.equal(response.body.success, true);

        const result = await pool.query(
            "SELECT id FROM categories WHERE id = $1",
            [categoryId]
        );

        assert.equal(result.rowCount, 0);

    });

});