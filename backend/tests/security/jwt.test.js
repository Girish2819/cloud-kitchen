import {
    describe,
    it,
    before,
    after,
} from "node:test";

import assert from "node:assert/strict";
import jwt from "jsonwebtoken";

import {
    randomBytes,
} from "node:crypto";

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
    createTestUser,
    loginTestUser,
} from "../helpers/auth.helper.js";

import {
    api,
    authenticatedApi,
} from "../helpers/request.helper.js";

import env from "../../src/config/env.js";


describe("JWT Authentication Security", () => {

    let customerId;
    let secondCustomerId;
    let customerToken;
    let adminToken;

    const wrongSecret =
        randomBytes(64).toString("hex");


    const createToken = (
        payload,
        options = {}
    ) => {

        return jwt.sign(
            payload,
            env.JWT_SECRET,
            {
                algorithm: "HS256",
                expiresIn: "1h",
                ...options,
            }
        );

    };


    const requestWithToken = token => {

        return api()
            .get("/api/auth/me")
            .set(
                "Authorization",
                `Bearer ${token}`
            );

    };


    const assertUnauthorized = async token => {

        const response =
            await requestWithToken(token)
                .expect(401);

        assert.equal(
            response.body.success,
            false
        );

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

        adminToken = await loginTestUser(
            adminFixture
        );

    });


    after(async () => {

        await closeTestDatabase();

    });


    // ========================================
    // VALID AUTHENTICATION
    // ========================================

   it("should accept a valid customer token", async () => {

    const response = await authenticatedApi(
        customerToken
    )
        .get("/api/auth/me")
        .expect(200);

    const user = response.body.data.user;

    assert.ok(user);

    assert.equal(
        String(user.id),
        String(customerId)
    );

    assert.equal(user.role, "customer");

});


    it("should accept a valid administrator token", async () => {

        await authenticatedApi(adminToken)
            .get("/api/auth/admin/test")
            .expect(200);

    });


    // ========================================
    // AUTHORIZATION HEADER VALIDATION
    // ========================================

    it("should reject missing authorization headers", async () => {

        await api()
            .get("/api/auth/me")
            .expect(401);

    });


    it("should reject an empty bearer token", async () => {

        await api()
            .get("/api/auth/me")
            .set("Authorization", "Bearer")
            .expect(401);

    });


    it("should reject unsupported authorization schemes", async () => {

        await api()
            .get("/api/auth/me")
            .set(
                "Authorization",
                `Basic ${customerToken}`
            )
            .expect(401);

    });


    it("should reject a token without the bearer scheme", async () => {

        await api()
            .get("/api/auth/me")
            .set(
                "Authorization",
                customerToken
            )
            .expect(401);

    });


    // ========================================
    // MALFORMED JWT TOKENS
    // ========================================

    it("should reject arbitrary token strings", async () => {

        await assertUnauthorized(
            "invalid-token"
        );

    });


    it("should reject malformed JWT segments", async () => {

        await assertUnauthorized(
            "invalid.header.signature"
        );

    });


    it("should reject JWTs without signatures", async () => {

        const [header, payload] =
            customerToken.split(".");

        await assertUnauthorized(
            `${header}.${payload}.`
        );

    });


    // ========================================
    // JWT SIGNATURE SECURITY
    // ========================================

    it("should reject tokens signed with an incorrect secret", async () => {

        const token = jwt.sign(
            {
                sub: String(customerId),
                role: "customer",
            },
            wrongSecret,
            {
                algorithm: "HS256",
                expiresIn: "1h",
            }
        );

        await assertUnauthorized(token);

    });


    it("should reject tokens with modified signatures", async () => {

        const [header, payload, signature] =
            customerToken.split(".");

        const replacement =
            signature[0] === "A" ? "B" : "A";

        const modifiedSignature =
            replacement + signature.slice(1);

        await assertUnauthorized(
            `${header}.${payload}.${modifiedSignature}`
        );

    });


    it("should reject tampered JWT payloads", async () => {

        const [header, payload, signature] =
            customerToken.split(".");

        const decoded = JSON.parse(
            Buffer.from(
                payload,
                "base64url"
            ).toString("utf8")
        );

        decoded.role = "admin";

        const modifiedPayload = Buffer.from(
            JSON.stringify(decoded)
        ).toString("base64url");

        await assertUnauthorized(
            `${header}.${modifiedPayload}.${signature}`
        );

    });


    it("should reject tampered JWT subjects", async () => {

        const [header, payload, signature] =
            customerToken.split(".");

        const decoded = JSON.parse(
            Buffer.from(
                payload,
                "base64url"
            ).toString("utf8")
        );

        decoded.sub = String(secondCustomerId);

        const modifiedPayload = Buffer.from(
            JSON.stringify(decoded)
        ).toString("base64url");

        await assertUnauthorized(
            `${header}.${modifiedPayload}.${signature}`
        );

    });


    // ========================================
    // JWT ALGORITHM SECURITY
    // ========================================

    it("should reject unsigned JWTs using the none algorithm", async () => {

        const header = Buffer.from(
            JSON.stringify({
                alg: "none",
                typ: "JWT",
            })
        ).toString("base64url");

        const payload = Buffer.from(
            JSON.stringify({
                sub: String(customerId),
                role: "admin",
                exp: Math.floor(Date.now() / 1000) + 3600,
            })
        ).toString("base64url");

        await assertUnauthorized(
            `${header}.${payload}.`
        );

    });


    it("should reject unsupported HS512 tokens", async () => {

        const token = createToken(
            {
                sub: String(customerId),
            },
            {
                algorithm: "HS512",
            }
        );

        await assertUnauthorized(token);

    });


    // ========================================
    // JWT EXPIRATION SECURITY
    // ========================================

    it("should reject expired JWTs", async () => {

        const token = createToken(
            {
                sub: String(customerId),
            },
            {
                expiresIn: -60,
            }
        );

        await assertUnauthorized(token);

    });


    it("should reject JWTs that are not active yet", async () => {

        const token = createToken(
            {
                sub: String(customerId),
            },
            {
                notBefore: "10m",
            }
        );

        await assertUnauthorized(token);

    });


    // ========================================
    // USER IDENTITY VALIDATION
    // ========================================

    it("should reject tokens without a subject", async () => {

        const token = createToken({
            role: "customer",
        });

        await assertUnauthorized(token);

    });


    it("should reject tokens belonging to nonexistent users", async () => {

        const token = createToken({
            sub: "999999999",
        });

        await assertUnauthorized(token);

    });


    it("should prevent forged role claims from granting administrator access", async () => {

        const token = createToken({
            sub: String(customerId),
            role: "admin",
        });

        await authenticatedApi(token)
            .get("/api/auth/admin/test")
            .expect(403);

    });


    it("should reject access after a user account is deactivated", async () => {

        await pool.query(
            `
            UPDATE users
            SET is_active = FALSE
            WHERE id = $1
            `,
            [customerId]
        );

        try {

            const response = await requestWithToken(
                customerToken
            );

            assert.ok(
                [401, 403].includes(response.status),
                `Unexpected status: ${response.status}`
            );

            assert.equal(
                response.body.success,
                false
            );

        } finally {

            await pool.query(
                `
                UPDATE users
                SET is_active = TRUE
                WHERE id = $1
                `,
                [customerId]
            );

        }

    });


    it("should restore access after account reactivation", async () => {

        await requestWithToken(customerToken)
            .expect(200);

    });


    it("should reject tokens belonging to deleted users", async () => {

        const token = await loginTestUser(
            secondCustomerFixture
        );

        await pool.query(
            `
            DELETE FROM users
            WHERE id = $1
            `,
            [secondCustomerId]
        );

        await assertUnauthorized(token);

    });


    // ========================================
    // SENSITIVE INFORMATION EXPOSURE
    // ========================================

   it("should not expose password hashes in authenticated responses", async () => {

    const response = await requestWithToken(
        customerToken
    ).expect(200);

    const user = response.body.data.user;

    assert.ok(user);

    assert.equal(
        String(user.id),
        String(customerId)
    );

    assert.equal(
        Object.hasOwn(user, "password_hash"),
        false
    );

    assert.equal(
        Object.hasOwn(user, "password"),
        false
    );

});

    it("should not expose JWT secrets in authentication errors", async () => {

        const response = await requestWithToken(
            "invalid-token"
        ).expect(401);

        const body = JSON.stringify(
            response.body
        );

        assert.equal(
            body.includes(env.JWT_SECRET),
            false
        );

        assert.equal(
            Object.hasOwn(response.body, "stack"),
            false
        );

    });

});