import assert from "node:assert/strict";
import { after, before, describe, it } from "node:test";
import request from "supertest";

import { closeTestDatabase, resetTestDatabase } from "../config/database.js";
import { authHeader, createTestUser, loginTestUser } from "../helpers/auth.helper.js";
import { adminFixture, registrationFixture } from "../fixtures/users.fixture.js";
import app from "../../src/app.js";

describe("API access control and sensitive responses", () => {
    let customerHeaders;
    let adminHeaders;

    before(async () => {
        await resetTestDatabase();
        await createTestUser(adminFixture, "admin");
        adminHeaders = authHeader(await loginTestUser(adminFixture));
    });
    after(closeTestDatabase);

    it("assigns the customer role server-side and prevents token caching", async () => {
        const response = await request(app)
            .post("/api/auth/register")
            .send({ ...registrationFixture, role: "admin", is_active: false })
            .expect("Cache-Control", "no-store")
            .expect(201);
        assert.equal(response.body.data.user.role, "customer");
        assert.equal(response.body.data.user.is_active, true);
        assert.equal(Object.hasOwn(response.body.data.user, "password_hash"), false);
        customerHeaders = authHeader(response.body.data.token);
    });

    for (const [method, path] of [
        ["get", "/api/dashboard/overview"],
        ["get", "/api/categories/admin"],
        ["get", "/api/menu/admin"],
        ["get", "/api/orders/admin"],
        ["get", "/api/payments/admin"],
        ["post", "/api/categories"],
        ["post", "/api/menu"],
        ["patch", "/api/orders/admin/1/status"],
        ["patch", "/api/payments/admin/order/1/confirm"],
    ]) {
        it(`enforces authentication and admin access on ${method.toUpperCase()} ${path}`, async () => {
            await request(app)[method](path).expect(401);
            await request(app)[method](path).set(customerHeaders).expect(403);
            if (method === "get") {
                await request(app)[method](path).set(adminHeaders).expect(200);
            }
        });
    }

    for (const path of ["/api/addresses", "/api/cart", "/api/orders", "/api/payments"]) {
        it(`restricts ${path} to customers`, async () => {
            await request(app).get(path).set(adminHeaders).expect(403);
            await request(app).get(path).set(customerHeaders).expect("Cache-Control", "no-store").expect(200);
        });
    }

    it("keeps credential data out of login and profile responses", async () => {
        const login = await request(app).post("/api/auth/login")
            .send({ email: registrationFixture.email, password: registrationFixture.password })
            .expect("Cache-Control", "no-store").expect(200);
        const profile = await request(app).get("/api/auth/me")
            .set(customerHeaders).expect("Cache-Control", "no-store").expect(200);
        for (const user of [login.body.data.user, profile.body.data.user]) {
            assert.equal(user.email, registrationFixture.email);
            assert.equal(Object.hasOwn(user, "password_hash"), false);
            assert.equal(Object.hasOwn(user, "password"), false);
            assert.equal(Object.hasOwn(user, "token"), false);
        }
    });

    it("rejects structured cart values and leaves the cart empty", async () => {
        const path = "/api/cart/items";
        const before = await request(app).get("/api/cart").set(customerHeaders).expect(200);
        for (const payload of [
            { menuItemId: ["1"], quantity: 1 },
            { menuItemId: "9223372036854775808", quantity: 1 },
            { menuItemId: "1", quantity: { value: 1 } },
            { menuItemId: 1, quantity: 100 },
        ]) {
            await request(app).post(path).set(customerHeaders).send(payload).expect(400);
        }
        const after = await request(app).get("/api/cart").set(customerHeaders).expect(200);
        assert.deepEqual(after.body.data, before.body.data);
    });
});
