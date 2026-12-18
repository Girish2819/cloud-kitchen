import assert from "node:assert/strict";
import { it } from "node:test";
import request from "supertest";

import "../config/setup.js";
import app from "../../src/app.js";

it("limits general API requests while keeping liveness available", async () => {
    for (let attempt = 0; attempt < 300; attempt += 1) {
        await request(app).get("/api/rate-limit-check").expect(404);
    }
    const blocked = await request(app).get("/api/rate-limit-check").expect(429);
    assert.match(blocked.headers["ratelimit"], /remaining=0/);
    assert.ok(Number(blocked.headers["retry-after"]) > 0);
    await request(app).get("/api/health").expect(200);
});
