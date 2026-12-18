import assert from "node:assert/strict";
import { before, describe, it } from "node:test";
import request from "supertest";

import "../config/setup.js";
import app from "../../src/app.js";
import env from "../../src/config/env.js";

describe("HTTP security middleware", () => {
    const authRegister = "/api/auth/register";
    const authLogin = "/api/auth/login";

    before(() => {
        assert.equal(app.get("trust proxy"), 0);
    });

    it("emits security headers and a request ID on the public health endpoint", async () => {
        await request(app).get("/api/health")
            .expect("Content-Security-Policy", /default-src 'self'/)
            .expect("Strict-Transport-Security", /max-age=\d+/)
            .expect("X-Frame-Options", "SAMEORIGIN")
            .expect("X-Content-Type-Options", "nosniff")
            .expect("Referrer-Policy", "no-referrer")
            .expect("X-Request-ID", /^[\da-f-]{36}$/i)
            .expect((response) => assert.equal(response.headers["x-powered-by"], undefined))
            .expect(200);
    });

    it("allows preflight from the configured origin with bearer authorization", async () => {
        await request(app).options("/api/orders")
            .set("Origin", env.CLIENT_URL)
            .set("Access-Control-Request-Method", "POST")
            .set("Access-Control-Request-Headers", "Authorization, Content-Type")
            .expect("Access-Control-Allow-Origin", env.CLIENT_URL)
            .expect("Access-Control-Allow-Headers", /Authorization/i)
            .expect("Access-Control-Allow-Methods", /POST/)
            .expect("Access-Control-Allow-Credentials", "true")
            .expect(204);

        await request(app).get("/api/health")
            .set("Origin", env.CLIENT_URL)
            .expect("Access-Control-Expose-Headers", "X-Request-ID")
            .expect("Vary", /Origin/i).expect(200);
    });

    it("omits CORS permission for requests from an unrelated origin", async () => {
        for (const method of ["get", "options"]) {
            const response = await request(app)[method]("/api/health")
                .set("Origin", "https://unrelated.example")
                .set("Access-Control-Request-Method", "GET");
            assert.equal(response.headers["access-control-allow-origin"], undefined);
            assert.equal(response.headers["access-control-allow-credentials"], undefined);
            assert.match(response.headers.vary, /Origin/i);
        }
    });

    it("rejects malformed JSON without reflecting its contents", async () => {
        const marker = "confidential-test-value";
        const response = await request(app).post(authLogin)
            .type("json").send(`{"password":"${marker}"`).expect(400);
        assert.equal(response.body.message, "Invalid JSON request body");
        assert.equal(response.body.requestId, response.headers["x-request-id"]);
        assert.ok(!response.text.includes(marker));
    });

    it("rejects requests larger than one megabyte", async () => {
        const response = await request(app).post(authLogin)
            .send({ password: "a".repeat(1024 * 1024) }).expect(413);
        assert.equal(response.body.message, "Request payload is too large");
    });

    it("enforces the registration and login ceilings independently", async () => {
        for (const [path, limit] of [[authRegister, 5], [authLogin, 10]]) {
            for (let attempt = 0; attempt < limit; attempt += 1) {
                await request(app).post(path).send({}).expect(400);
            }
            const response = await request(app).post(path).send({}).expect(429);
            assert.match(response.headers["ratelimit"], /remaining=0/);
            assert.ok(Number(response.headers["retry-after"]) > 0);
        }
    });
});
