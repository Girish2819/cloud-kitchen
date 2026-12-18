import assert from "node:assert/strict";
import { it } from "node:test";

import "../config/setup.js";
import pool from "../../src/config/db.js";
import withTransaction from "../../src/utils/withTransaction.js";

it("commits before returning the callback result and releases the connection", async (t) => {
    const client = {
        query: t.mock.fn(async (command) => ({ command })),
        release: t.mock.fn(),
    };
    t.mock.method(pool, "connect", async () => client);

    assert.equal(await withTransaction(async (connection) => {
        assert.equal(connection, client);
        return "saved";
    }), "saved");
    assert.deepEqual(client.query.mock.calls.map(({ arguments: [command] }) => command), ["BEGIN", "COMMIT"]);
    assert.deepEqual(client.release.mock.calls[0].arguments, [undefined]);
});

it("preserves the operation error and discards a connection when rollback fails", async (t) => {
    const rollbackError = new Error("Rollback failed");
    const operationError = new Error("Operation failed");
    const client = {
        query: t.mock.fn(async (command) => {
            if (command === "ROLLBACK") throw rollbackError;
            return { command };
        }),
        release: t.mock.fn(),
    };
    t.mock.method(pool, "connect", async () => client);

    await assert.rejects(withTransaction(async () => { throw operationError; }), (error) => error === operationError);
    assert.deepEqual(client.query.mock.calls.map(({ arguments: [command] }) => command), ["BEGIN", "ROLLBACK"]);
    assert.deepEqual(client.release.mock.calls[0].arguments, [rollbackError]);
});
