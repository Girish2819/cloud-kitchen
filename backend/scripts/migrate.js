import { readdir, readFile } from "node:fs/promises";
import pool from "../src/config/db.js";
import env from "../src/config/env.js";
import withTransaction from "../src/utils/withTransaction.js";

const migrations = new URL("../src/database/migrations/", import.meta.url);
const seed = new URL("../src/database/seeds/001_menu_seed.sql", import.meta.url);
const shouldSeed = process.argv[2] === "--seed";

try {
    await withTransaction(async (client) => {
        if (env.IS_TEST) {
            const { assertTestDatabase } = await import("../tests/config/database.js");
            await assertTestDatabase(client);
        }

        await client.query("SELECT pg_advisory_xact_lock(146921177, 1)");
        await client.query(`
            CREATE TABLE IF NOT EXISTS schema_migrations (
                filename TEXT PRIMARY KEY,
                applied_at TIMESTAMPTZ NOT NULL DEFAULT now()
            )
        `);
        const { rows } = await client.query("SELECT filename FROM schema_migrations");
        const applied = new Set(rows.map(({ filename }) => filename));
        const files = (await readdir(migrations)).filter((name) => /^\d+_.+\.sql$/.test(name)).sort();

        for (const filename of files) {
            if (applied.has(filename)) continue;
            await client.query(await readFile(new URL(filename, migrations), "utf8"));
            await client.query("INSERT INTO schema_migrations (filename) VALUES ($1)", [filename]);
        }

        if (shouldSeed) {
            await client.query(await readFile(seed, "utf8"));
        }
    });
    console.log(shouldSeed ? "Schema and menu seed are up to date." : "Schema is up to date.");
} catch (error) {
    console.error("Database setup failed", { name: error.name, code: error.code ?? null });
    process.exitCode = 1;
} finally {
    await pool.end();
}
