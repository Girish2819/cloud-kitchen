import pool from "../src/config/db.js";
import assert from "node:assert/strict";

import {
    findAllAddresses,
    findAddressById,
    findDefaultAddress,
    createAddress,
    updateAddress,
    setDefaultAddress,
    deleteAddress,
} from "../src/models/address.model.js";


const testAddresses = async () => {
    let userId;

    try {
        // Create an isolated temporary test user
        const userResult = await pool.query(
            `
            INSERT INTO users (
                name,
                email,
                password_hash,
                role
            )
            VALUES ($1, $2, $3, $4)
            RETURNING id
            `,
            [
                "Address Test User",
                `address-test-${Date.now()}@example.com`,
                "disabled-test-password",
                "customer",
            ]
        );

        userId = userResult.rows[0].id;

        await pool.query(
            "UPDATE users SET is_active = FALSE WHERE id = $1",
            [userId]
        );


        // Test 1: Create first address
        console.log("\n--- Create Home Address ---");

        const home = await createAddress(userId, {
            label: "home",
            fullName: "Test Customer",
            phone: "9876543210",
            addressLine1: "Flat 101, Green Residency",
            addressLine2: "HSR Layout",
            landmark: "Near Main Road",
            city: "Bengaluru",
            state: "Karnataka",
            pincode: "560102",
        });

        assert.equal(home.is_default, true);

        console.log(home);


        // Test 2: Create second address
        console.log("\n--- Create Office Address ---");

        const office = await createAddress(userId, {
            label: "office",
            fullName: "Test Customer",
            phone: "9876543210",
            addressLine1: "Tech Park, Block A",
            addressLine2: "Electronic City",
            city: "Bengaluru",
            state: "Karnataka",
            pincode: "560100",
        });

        assert.equal(office.is_default, false);

        console.log(office);


        // Test 3: Get all addresses
        console.log("\n--- All Addresses ---");

        const addresses = await findAllAddresses(userId);

        assert.equal(addresses.length, 2);

        console.table(
            addresses.map((address) => ({
                id: address.id,
                label: address.label,
                city: address.city,
                pincode: address.pincode,
                default: address.is_default,
            }))
        );


        // Test 4: Find address by ID
        console.log("\n--- Find Address By ID ---");

        const address = await findAddressById(
            home.id,
            userId
        );

        assert.equal(address.id, home.id);

        console.log("Address found:", address.label);


        // Test 5: Update address
        console.log("\n--- Update Home Address ---");

        const updatedHome = await updateAddress(
            home.id,
            userId,
            {
                addressLine1: "Flat 202, Green Residency",
                landmark: "Near City Park",
            }
        );

        assert.equal(
            updatedHome.address_line1,
            "Flat 202, Green Residency"
        );

        console.log(updatedHome);


        // Test 6: Set office as default
        console.log("\n--- Change Default Address ---");

        const defaultOffice = await setDefaultAddress(
            office.id,
            userId
        );

        assert.equal(defaultOffice.is_default, true);

        const currentDefault =
            await findDefaultAddress(userId);

        assert.equal(currentDefault.id, office.id);

        console.log("Default address:", currentDefault.label);


        // Test 7: Verify only one default
        console.log("\n--- Verify Single Default ---");

        const allAddresses =
            await findAllAddresses(userId);

        const defaultCount = allAddresses.filter(
            (address) => address.is_default
        ).length;

        assert.equal(defaultCount, 1);

        console.log("Default address count:", defaultCount);


        // Test 8: Verify ownership protection
        console.log("\n--- Address Ownership Test ---");

        const unauthorizedAddress =
            await findAddressById(home.id, "2");

        assert.equal(unauthorizedAddress, null);

        console.log("Ownership protection passed");


        // Test 9: Delete default address
        console.log("\n--- Delete Default Address ---");

        await deleteAddress(office.id, userId);

        const newDefault =
            await findDefaultAddress(userId);

        assert.equal(newDefault.id, home.id);

        console.log("New default:", newDefault.label);


        // Test 10: Delete remaining address
        console.log("\n--- Delete Remaining Address ---");

        await deleteAddress(home.id, userId);

        const remaining =
            await findAllAddresses(userId);

        assert.equal(remaining.length, 0);

        assert.equal(
            await findDefaultAddress(userId),
            null
        );

        console.log("Remaining addresses:", remaining.length);

        console.log("\nAll 10 address model tests passed!");

    } catch (error) {
        console.error("Address test failed:", error.message);

        process.exitCode = 1;

    } finally {
        try {
            if (userId) {
                // Cascading deletion removes temporary addresses
                await pool.query(
                    "DELETE FROM users WHERE id = $1",
                    [userId]
                );

                console.log("Temporary test data cleaned up");
            }

        } finally {
            await pool.end();
        }
    }
};

testAddresses();