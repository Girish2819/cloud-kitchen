import pool from "../config/db.js";


// Execute address operations inside a transaction
const withTransaction = async (userId, callback) => {
    const client = await pool.connect();

    try {
        await client.query("BEGIN");

        // Serialize address modifications for this user
        await client.query(
            "SELECT id FROM users WHERE id = $1 FOR UPDATE",
            [userId]
        );

        const result = await callback(client);

        await client.query("COMMIT");

        return result;

    } catch (error) {
        await client.query("ROLLBACK");
        throw error;

    } finally {
        client.release();
    }
};


// Get all addresses belonging to a user
export const findAllAddresses = async (userId) => {
    const result = await pool.query(
        `
        SELECT *
        FROM addresses
        WHERE user_id = $1
        ORDER BY is_default DESC, created_at DESC, id DESC
        `,
        [userId]
    );

    return result.rows;
};


// Find address by ID and user ID
export const findAddressById = async (
    id,
    userId,
    client = pool
) => {
    const result = await client.query(
        `
        SELECT *
        FROM addresses
        WHERE id = $1 AND user_id = $2
        `,
        [id, userId]
    );

    return result.rows[0] || null;
};


// Get default address
export const findDefaultAddress = async (userId) => {
    const result = await pool.query(
        `
        SELECT *
        FROM addresses
        WHERE user_id = $1
        AND is_default = TRUE
        `,
        [userId]
    );

    return result.rows[0] || null;
};


// Create new address
export const createAddress = async (userId, data) => {
    return withTransaction(userId, async (client) => {

        const defaultResult = await client.query(
            `
            SELECT id
            FROM addresses
            WHERE user_id = $1
            AND is_default = TRUE
            `,
            [userId]
        );

        // First address automatically becomes default
        const shouldBeDefault =
            defaultResult.rowCount === 0 ||
            data.isDefault === true;

        if (shouldBeDefault) {
            await client.query(
                `
                UPDATE addresses
                SET is_default = FALSE,
                    updated_at = NOW()
                WHERE user_id = $1
                AND is_default = TRUE
                `,
                [userId]
            );
        }

        const query = `
            INSERT INTO addresses (
                user_id,
                label,
                full_name,
                phone,
                address_line1,
                address_line2,
                landmark,
                city,
                state,
                pincode,
                is_default
            )
            VALUES (
                $1, $2, $3, $4, $5, $6,
                $7, $8, $9, $10, $11
            )
            RETURNING *
        `;

        const values = [
            userId,
            data.label ?? "home",
            data.fullName,
            data.phone,
            data.addressLine1,
            data.addressLine2 ?? null,
            data.landmark ?? null,
            data.city,
            data.state,
            data.pincode,
            shouldBeDefault,
        ];

        const result = await client.query(
            query,
            values
        );

        return result.rows[0];
    });
};


// Update address
export const updateAddress = async (
    id,
    userId,
    updates
) => {
    return withTransaction(userId, async (client) => {

        const allowedFields = {
            label: "label",
            fullName: "full_name",
            phone: "phone",
            addressLine1: "address_line1",
            addressLine2: "address_line2",
            landmark: "landmark",
            city: "city",
            state: "state",
            pincode: "pincode",
        };

        const fields = [];
        const values = [];

        for (const [key, value] of Object.entries(updates)) {
            if (
                Object.hasOwn(allowedFields, key) &&
                value !== undefined
            ) {
                values.push(value);

                fields.push(
                    `${allowedFields[key]} = $${values.length}`
                );
            }
        }

        if (fields.length === 0) {
            return findAddressById(id, userId, client);
        }

        values.push(id);
        const idIndex = values.length;

        values.push(userId);
        const userIndex = values.length;

        const query = `
            UPDATE addresses
            SET
                ${fields.join(", ")},
                updated_at = NOW()
            WHERE id = $${idIndex}
            AND user_id = $${userIndex}
            RETURNING *
        `;

        const result = await client.query(
            query,
            values
        );

        return result.rows[0] || null;
    });
};


// Set an address as default
export const setDefaultAddress = async (id, userId) => {
    return withTransaction(userId, async (client) => {

        // Verify address ownership first
        const address = await findAddressById(
            id,
            userId,
            client
        );

        if (!address) {
            return null;
        }

        // Remove previous default
        await client.query(
            `
            UPDATE addresses
            SET is_default = FALSE,
                updated_at = NOW()
            WHERE user_id = $1
            AND is_default = TRUE
            `,
            [userId]
        );

        // Set new default
        const result = await client.query(
            `
            UPDATE addresses
            SET is_default = TRUE,
                updated_at = NOW()
            WHERE id = $1
            AND user_id = $2
            RETURNING *
            `,
            [id, userId]
        );

        return result.rows[0] || null;
    });
};


// Delete address
export const deleteAddress = async (id, userId) => {
    return withTransaction(userId, async (client) => {

        const result = await client.query(
            `
            DELETE FROM addresses
            WHERE id = $1
            AND user_id = $2
            RETURNING *
            `,
            [id, userId]
        );

        const deletedAddress = result.rows[0];

        if (!deletedAddress) {
            return null;
        }

        // If default address was deleted,
        // select another saved address
        if (deletedAddress.is_default) {
            await client.query(
                `
                UPDATE addresses
                SET is_default = TRUE,
                    updated_at = NOW()
                WHERE id = (
                    SELECT id
                    FROM addresses
                    WHERE user_id = $1
                    ORDER BY created_at DESC, id DESC
                    LIMIT 1
                )
                AND user_id = $1
                `,
                [userId]
            );
        }

        return deletedAddress;
    });
};