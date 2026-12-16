import pool from "../src/config/db.js";

const testUsers = async () => {
    try {
        const result = await pool.query(
            "SELECT COUNT(*) AS total_users FROM users"
        );

        console.log("Users table is working!");
        console.log("Total users:", result.rows[0].total_users);

    } catch (error) {
        console.error("Error:", error.message);
        process.exitCode = 1;

    } finally {
        await pool.end();
    }
};

testUsers();