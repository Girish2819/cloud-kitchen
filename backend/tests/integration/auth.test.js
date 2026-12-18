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
    registrationFixture,

} from "../fixtures/users.fixture.js";

import {

    createTestUser,
    loginTestUser,

} from "../helpers/auth.helper.js";

import {

    api,
    authenticatedApi,

} from "../helpers/request.helper.js";


describe("Authentication API", () => {

    let customerToken;
    let adminToken;
    let customer;


    before(async () => {

        await connectTestDatabase();

        await resetTestDatabase();

        customer = await createTestUser(
            customerFixture
        );

        await createTestUser(
            secondCustomerFixture
        );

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

    });


    after(async () => {

        await closeTestDatabase();

    });


    // ========================================
    // REGISTRATION TESTS
    // ========================================

    it("should register a new customer", async () => {

        const response = await api()

            .post("/api/auth/register")

            .send(registrationFixture)

            .expect(201);


        assert.equal(
            response.body.success,
            true
        );


        const result = await pool.query(
            `
            SELECT
                role,
                password_hash
            FROM users
            WHERE email = $1
            `,
            [registrationFixture.email]
        );


        assert.equal(
            result.rowCount,
            1
        );


        assert.equal(
            result.rows[0].role,
            "customer"
        );


        assert.notEqual(
            result.rows[0].password_hash,
            registrationFixture.password
        );

    });


    it("should reject duplicate email registration", async () => {

        const response = await api()

            .post("/api/auth/register")

            .send({

                ...registrationFixture,

                phone: "9000000005",

            })

            .expect(409);


        assert.equal(
            response.body.success,
            false
        );

    });


    it("should reject invalid registration data", async () => {

        const response = await api()

            .post("/api/auth/register")

            .send({

                name: "",

                email: "invalid-email",

                password: "123",

            })

            .expect(400);


        assert.equal(
            response.body.success,
            false
        );

    });


    it("should not allow public admin registration", async () => {

        const email = "unauthorized-admin@test.example.com";

        const response = await api()

            .post("/api/auth/register")

            .send({

                name: "Unauthorized Admin",

                email,

                phone: "9000000006",

                password: "SecureTest123!",

                role: "admin",

            });


        assert.ok(
            [201, 400, 403].includes(response.status)
        );


        const result = await pool.query(
            `
            SELECT role
            FROM users
            WHERE email = $1
            `,
            [email]
        );


        if (response.status === 201) {

            assert.equal(result.rowCount, 1);

            assert.equal(
                result.rows[0].role,
                "customer"
            );

        } else {

            assert.equal(result.rowCount, 0);

        }

    });


    // ========================================
    // LOGIN TESTS
    // ========================================

    it("should login with valid customer credentials", async () => {

        const response = await api()

            .post("/api/auth/login")

            .send({

                email: customerFixture.email,

                password: customerFixture.password,

            })

            .expect(200);


        assert.equal(
            response.body.success,
            true
        );


        assert.equal(
            typeof response.body.data.token,
            "string"
        );

    });


    it("should reject an incorrect password", async () => {

        const response = await api()

            .post("/api/auth/login")

            .send({

                email: customerFixture.email,

                password: "WrongPassword123!",

            })

            .expect(401);


        assert.equal(
            response.body.success,
            false
        );

    });


    it("should reject a nonexistent user", async () => {

        const response = await api()

            .post("/api/auth/login")

            .send({

                email: "nonexistent@test.example.com",

                password: "UnknownPassword123!",

            })

            .expect(401);


        assert.equal(
            response.body.success,
            false
        );

    });


    it("should reject invalid login data", async () => {

        const response = await api()

            .post("/api/auth/login")

            .send({

                email: "invalid-email",

                password: "",

            })

            .expect(400);


        assert.equal(
            response.body.success,
            false
        );

    });


    // ========================================
    // JWT AUTHENTICATION TESTS
    // ========================================

    it("should return authenticated customer profile", async () => {

        const response = await authenticatedApi(
            customerToken
        )

            .get("/api/auth/me")

            .expect(200);


        assert.equal(
            response.body.success,
            true
        );


        const user =
            response.body.data.user ??
            response.body.data;


        assert.equal(
            String(user.id),
            String(customer.id)
        );


        assert.equal(
            user.email,
            customerFixture.email
        );


        assert.equal(
            user.role,
            "customer"
        );


        assert.equal(
            user.password_hash,
            undefined
        );


        assert.equal(
            user.password,
            undefined
        );

    });


    it("should reject requests without a token", async () => {

        const response = await api()

            .get("/api/auth/me")

            .expect(401);


        assert.equal(
            response.body.success,
            false
        );

    });


    it("should reject an invalid JWT token", async () => {

        const response = await authenticatedApi(
            "invalid-jwt-token"
        )

            .get("/api/auth/me")

            .expect(401);


        assert.equal(
            response.body.success,
            false
        );

    });


    // ========================================
    // ROLE-BASED AUTHORIZATION TESTS
    // ========================================

    it("should allow administrator access", async () => {

        const response = await authenticatedApi(
            adminToken
        )

            .get("/api/auth/admin/test")

            .expect(200);


        assert.equal(
            response.body.success,
            true
        );

    });


    it("should deny customer access to admin routes", async () => {

        const response = await authenticatedApi(
            customerToken
        )

            .get("/api/auth/admin/test")

            .expect(403);


        assert.equal(
            response.body.success,
            false
        );

    });


    it("should deny unauthenticated admin access", async () => {

        const response = await api()

            .get("/api/auth/admin/test")

            .expect(401);


        assert.equal(
            response.body.success,
            false
        );

    });


    // ========================================
    // ACCOUNT SECURITY TESTS
    // ========================================

    it("should reject login for an inactive account", async () => {

        await pool.query(
            `
            UPDATE users
            SET is_active = FALSE
            WHERE email = $1
            `,
            [secondCustomerFixture.email]
        );


        try {

            const response = await api()

                .post("/api/auth/login")

                .send({

                    email: secondCustomerFixture.email,

                    password: secondCustomerFixture.password,

                })

                .expect(403);


            assert.equal(
                response.body.success,
                false
            );

        } finally {

            await pool.query(
                `
                UPDATE users
                SET is_active = TRUE
                WHERE email = $1
                `,
                [secondCustomerFixture.email]
            );

        }

    });

});