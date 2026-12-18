import pool from "../config/db.js";

const withTransaction = async (callback) => {

    const client = await pool.connect();

    let discardError;
    let transactionStarted = false;

    try {

        await client.query("BEGIN");

        transactionStarted = true;

        const result = await callback(client);

        const commitResult = await client.query("COMMIT");

        if (commitResult.command !== "COMMIT") {
            throw new Error("Transaction was not committed");
        }

        transactionStarted = false;

        return result;

    } catch (error) {

        if (transactionStarted) {

            try {

                await client.query("ROLLBACK");

            } catch (rollbackError) {

                // Remove the unusable connection from the pool
                discardError = rollbackError;

                console.error(JSON.stringify({
                    timestamp: new Date().toISOString(),
                    level: "error",
                    event: "database_rollback_failed",
                    errorName: rollbackError.name,
                    errorCode: rollbackError.code ?? null,
                }));

            }

        } else {

            discardError = error;

        }

        // Preserve the original transaction error
        throw error;

    } finally {

        client.release(discardError);

    }

};

export default withTransaction;