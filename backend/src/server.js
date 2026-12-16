import app from "./app.js";
import pool from "./config/db.js";
import dotenv from "dotenv";

dotenv.config();

const PORT = process.env.PORT || 5000;

const startServer = async () => {
    try {
        // Verify database connection
        await pool.query("SELECT 1");

        console.log("PostgreSQL connected successfully!");

        // Start Express server
        app.listen(PORT, () => {
            console.log(`Server running on port ${PORT}`);
            console.log(`Environment: ${process.env.NODE_ENV}`);
            console.log(`API URL: http://localhost:${PORT}`);
        });

    } catch (error) {
        console.error("Server startup failed:", error.message);

        await pool.end();

        process.exit(1);
    }
};

startServer();