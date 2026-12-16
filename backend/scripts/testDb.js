import pool from "../src/config/db.js";

const testConnection = async () => {
    try {
        const result = await pool.query(
            "SELECT NOW(), current_database()"
        );

        console.log("PostgreSQL connected successfully!");
        console.log("Database:", result.rows[0].current_database);
        console.log("Time:", result.rows[0].now);

    } catch (error) {
        console.error("Connection failed:", error.message);
        process.exitCode = 1;

    } finally {
        await pool.end();
    }
};

testConnection();