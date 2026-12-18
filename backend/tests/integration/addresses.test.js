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
    updatedAddressFixture,
} from "../fixtures/addresses.fixture.js";

import {
    createTestUser,
    loginTestUser,
} from "../helpers/auth.helper.js";

import {
    api,
    authenticatedApi,
} from "../helpers/request.helper.js";


describe("Address API", () => {

    let customerToken;
    let secondCustomerToken;
    let adminToken;

    let customerId;
    let homeAddressId;
    let officeAddressId;
    let secondCustomerAddressId;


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

    });


    after(async () => {

        await closeTestDatabase();

    });


    // ========================================
    // AUTHORIZATION TESTS
    // ========================================

    it("should reject unauthenticated address access", async () => {

        await api()
            .get("/api/addresses")
            .expect(401);

    });


    it("should reject unauthenticated address creation", async () => {

        await api()
            .post("/api/addresses")
            .send(homeAddressFixture)
            .expect(401);

    });


    it("should prevent admin from accessing customer addresses", async () => {

        await authenticatedApi(adminToken)
            .get("/api/addresses")
            .expect(403);

    });


    // ========================================
    // ADDRESS CREATION TESTS
    // ========================================

    it("should return an empty address list", async () => {

        const response = await authenticatedApi(customerToken)
            .get("/api/addresses")
            .expect(200);

        assert.equal(response.body.success, true);
        assert.deepEqual(response.body.data, []);

    });


    it("should create the first address as default", async () => {

        const response = await authenticatedApi(customerToken)
            .post("/api/addresses")
            .send(homeAddressFixture)
            .expect(201);

        assert.equal(response.body.success, true);

        homeAddressId = response.body.data.id;

        assert.ok(homeAddressId);

        assert.equal(
            response.body.data.is_default,
            true
        );

        assert.equal(
            response.body.data.city,
            "Bengaluru"
        );

    });


    it("should create a second address without changing default", async () => {

        const response = await authenticatedApi(customerToken)
            .post("/api/addresses")
            .send(officeAddressFixture)
            .expect(201);

        officeAddressId = response.body.data.id;

        assert.ok(officeAddressId);

        assert.equal(
            response.body.data.is_default,
            false
        );

    });


    it("should return all customer addresses", async () => {

        const response = await authenticatedApi(customerToken)
            .get("/api/addresses")
            .expect(200);

        assert.equal(response.body.data.length, 2);

        assert.ok(
            response.body.data.every(
                address =>
                    String(address.user_id) ===
                    String(customerId)
            )
        );

    });


    it("should return the default address", async () => {

        const response = await authenticatedApi(customerToken)
            .get("/api/addresses/default")
            .expect(200);

        assert.equal(
            String(response.body.data.id),
            String(homeAddressId)
        );

        assert.equal(
            response.body.data.is_default,
            true
        );

    });


    it("should return address details", async () => {

        const response = await authenticatedApi(customerToken)
            .get(`/api/addresses/${homeAddressId}`)
            .expect(200);

        assert.equal(
            response.body.data.address_line1,
            homeAddressFixture.addressLine1
        );

    });


    // ========================================
    // VALIDATION TESTS
    // ========================================

    it("should reject invalid phone numbers", async () => {

        await authenticatedApi(customerToken)
            .post("/api/addresses")
            .send({
                ...homeAddressFixture,
                phone: "123",
            })
            .expect(400);

    });


    it("should reject invalid pincodes", async () => {

        await authenticatedApi(customerToken)
            .post("/api/addresses")
            .send({
                ...homeAddressFixture,
                pincode: "123",
            })
            .expect(400);

    });


    it("should reject invalid address labels", async () => {

        await authenticatedApi(customerToken)
            .post("/api/addresses")
            .send({
                ...homeAddressFixture,
                label: "invalid-label",
            })
            .expect(400);

    });


    it("should reject missing required address fields", async () => {

        await authenticatedApi(customerToken)
            .post("/api/addresses")
            .send({
                label: "home",
            })
            .expect(400);

    });


    it("should reject invalid address IDs", async () => {

        await authenticatedApi(customerToken)
            .get("/api/addresses/invalid-id")
            .expect(400);

    });


    it("should return 404 for nonexistent addresses", async () => {

        await authenticatedApi(customerToken)
            .get("/api/addresses/999999999")
            .expect(404);

    });


    // ========================================
    // ADDRESS UPDATE TESTS
    // ========================================

    it("should update an existing address", async () => {

        const response = await authenticatedApi(customerToken)
            .patch(`/api/addresses/${homeAddressId}`)
            .send(updatedAddressFixture)
            .expect(200);

        assert.equal(
            response.body.data.address_line1,
            updatedAddressFixture.addressLine1
        );

        assert.equal(
            response.body.data.pincode,
            updatedAddressFixture.pincode
        );

        assert.equal(
            response.body.data.is_default,
            true
        );

    });


    it("should change the default address", async () => {

        await authenticatedApi(customerToken)
            .patch(`/api/addresses/${officeAddressId}/default`)
            .expect(200);

        const response = await authenticatedApi(customerToken)
            .get("/api/addresses/default")
            .expect(200);

        assert.equal(
            String(response.body.data.id),
            String(officeAddressId)
        );

    });


    it("should maintain exactly one default address", async () => {

        const result = await pool.query(
            `
            SELECT id
            FROM addresses
            WHERE user_id = $1
            AND is_default = TRUE
            `,
            [customerId]
        );

        assert.equal(result.rowCount, 1);

        assert.equal(
            String(result.rows[0].id),
            String(officeAddressId)
        );

    });


    // ========================================
    // ADDRESS OWNERSHIP SECURITY TESTS
    // ========================================

    it("should create an independent address for another customer", async () => {

        const response = await authenticatedApi(secondCustomerToken)
            .post("/api/addresses")
            .send({
                ...homeAddressFixture,
                fullName: secondCustomerFixture.name,
                phone: secondCustomerFixture.phone,
            })
            .expect(201);

        secondCustomerAddressId = response.body.data.id;

        assert.ok(secondCustomerAddressId);

        assert.equal(
            response.body.data.is_default,
            true
        );

    });


    it("should isolate address lists between customers", async () => {

        const response = await authenticatedApi(secondCustomerToken)
            .get("/api/addresses")
            .expect(200);

        assert.equal(response.body.data.length, 1);

        assert.equal(
            String(response.body.data[0].id),
            String(secondCustomerAddressId)
        );

    });


    it("should prevent reading another customer's address", async () => {

        await authenticatedApi(secondCustomerToken)
            .get(`/api/addresses/${homeAddressId}`)
            .expect(404);

    });


    it("should prevent updating another customer's address", async () => {

        await authenticatedApi(secondCustomerToken)
            .patch(`/api/addresses/${homeAddressId}`)
            .send({
                city: "Mumbai",
            })
            .expect(404);

    });


    it("should prevent changing another customer's default address", async () => {

        await authenticatedApi(secondCustomerToken)
            .patch(`/api/addresses/${homeAddressId}/default`)
            .expect(404);

    });


    it("should prevent deleting another customer's address", async () => {

        await authenticatedApi(secondCustomerToken)
            .delete(`/api/addresses/${homeAddressId}`)
            .expect(404);

    });


    it("should preserve addresses after unauthorized operations", async () => {

        const response = await authenticatedApi(customerToken)
            .get(`/api/addresses/${homeAddressId}`)
            .expect(200);

        assert.equal(
            response.body.data.city,
            "Bengaluru"
        );

        assert.equal(
            response.body.data.is_default,
            false
        );

    });


    // ========================================
    // ADDRESS DELETION TESTS
    // ========================================

    it("should delete default address and promote remaining address", async () => {

        await authenticatedApi(customerToken)
            .delete(`/api/addresses/${officeAddressId}`)
            .expect(200);

        const response = await authenticatedApi(customerToken)
            .get("/api/addresses/default")
            .expect(200);

        assert.equal(
            String(response.body.data.id),
            String(homeAddressId)
        );

        assert.equal(
            response.body.data.is_default,
            true
        );

    });


    it("should return 404 for a deleted address", async () => {

        await authenticatedApi(customerToken)
            .get(`/api/addresses/${officeAddressId}`)
            .expect(404);

    });


    it("should allow deleting the last address", async () => {

        await authenticatedApi(customerToken)
            .delete(`/api/addresses/${homeAddressId}`)
            .expect(200);

        const response = await authenticatedApi(customerToken)
            .get("/api/addresses")
            .expect(200);

        assert.deepEqual(response.body.data, []);

    });


    it("should preserve another customer's address after deletion", async () => {

        const response = await authenticatedApi(secondCustomerToken)
            .get(`/api/addresses/${secondCustomerAddressId}`)
            .expect(200);

        assert.equal(
            response.body.data.is_default,
            true
        );

    });

});