import {
    describe,
    it,
    before,
    after,
} from "node:test";

import assert from "node:assert/strict";

import request from "supertest";

import {
    connectTestDatabase,
    closeTestDatabase,
} from "../config/database.js";

import app from "../../src/app.js";


describe("Health API", () => {

    before(async () => {

        await connectTestDatabase();

    });


    after(async () => {

        await closeTestDatabase();

    });


    it("should return application health", async () => {

        const response = await request(app)
            .get("/api/health")
            .expect(200);

        assert.equal(
            response.body.success,
            true
        );

        assert.equal(
            response.body.status,
            "healthy"
        );

    });


    it("should return database health", async () => {

        const response = await request(app)
            .get("/api/health/db")
            .expect(200);

        assert.equal(
            response.body.success,
            true
        );

        assert.equal(
            response.body.message,
            "Database is connected"
        );

    });


    it("should include a request ID", async () => {

        const response = await request(app)
            .get("/api/health")
            .expect(200);

        assert.ok(
            response.headers["x-request-id"]
        );

    });


    it("should return 404 for unknown routes", async () => {

        const response = await request(app)
            .get("/api/unknown-test-route")
            .expect(404);

        assert.equal(
            response.body.success,
            false
        );

        assert.equal(
            response.body.message,
            "Route not found"
        );

    });

});