import pool from "../src/config/db.js";

import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";

import {
    findCartByUserId,
    clearCart,
} from "../src/models/cart.model.js";

import {
    findCartItems,
    findCartItemById,
    addCartItem,
    updateCartItemQuantity,
    removeCartItem,
    calculateCartTotals,
} from "../src/models/cartItem.model.js";


const testCart = async () => {
    let userId;

    try {
        // Create isolated temporary customer
        const userResult = await pool.query(
            `
            INSERT INTO users (
                name,
                email,
                password_hash,
                role,
                is_active
            )
            VALUES ($1, $2, $3, $4, FALSE)
            RETURNING id
            `,
            [
                "Cart Test User",
                `cart-test-${randomUUID()}@example.com`,
                "disabled-test-password",
                "customer",
            ]
        );

        userId = userResult.rows[0].id;


        // Test 1: No initial cart
        console.log("\n--- Initial Cart ---");

        const initialCart =
            await findCartByUserId(userId);

        assert.equal(initialCart, null);

        console.log("No cart exists initially");


        // Test 2: Add first item
        console.log("\n--- Add Chicken Biryani ---");

        const biryani = await addCartItem(
            userId,
            "1",
            2
        );

        assert.equal(biryani.quantity, 2);

        assert.equal(
            biryani.selling_price,
            "199.00"
        );

        assert.equal(
            biryani.item_total,
            "398.00"
        );

        console.log(biryani);


        // Test 3: Verify automatic cart creation
        console.log("\n--- Verify Cart Creation ---");

        const cart =
            await findCartByUserId(userId);

        assert.ok(cart);

        console.log("Cart ID:", cart.id);


        // Test 4: Add same item again
        console.log("\n--- Add Same Item Again ---");

        const updatedBiryani = await addCartItem(
            userId,
            "1",
            1
        );

        assert.equal(
            updatedBiryani.id,
            biryani.id
        );

        assert.equal(
            updatedBiryani.quantity,
            3
        );

        console.log(
            "Updated quantity:",
            updatedBiryani.quantity
        );


        // Test 5: Add another menu item
        console.log("\n--- Add Margherita Pizza ---");

        const pizza = await addCartItem(
            userId,
            "2",
            1
        );

        assert.equal(pizza.quantity, 1);

        console.log(pizza);


        // Test 6: Retrieve all cart items
        console.log("\n--- All Cart Items ---");

        const items = await findCartItems(userId);

        assert.equal(items.length, 2);

        console.table(
            items.map((item) => ({
                id: item.id,
                name: item.name,
                quantity: item.quantity,
                price: item.selling_price,
                total: item.item_total,
            }))
        );


        // Test 7: Calculate cart totals
        console.log("\n--- Cart Totals ---");

        const totals =
            await calculateCartTotals(userId);

        assert.equal(totals.unique_items, 2);
        assert.equal(totals.total_quantity, 4);

        assert.equal(
            totals.original_subtotal,
            "1046.00"
        );

        assert.equal(
            totals.total_discount,
            "200.00"
        );

        assert.equal(
            totals.subtotal,
            "846.00"
        );

        console.log(totals);


        // Test 8: Update quantity
        console.log("\n--- Update Quantity ---");

        const updatedPizza =
            await updateCartItemQuantity(
                pizza.id,
                userId,
                2
            );

        assert.equal(
            updatedPizza.quantity,
            2
        );

        assert.equal(
            updatedPizza.item_total,
            "498.00"
        );

        console.log(
            "Pizza quantity:",
            updatedPizza.quantity
        );


        // Test 9: Invalid quantity
        console.log("\n--- Invalid Quantity Test ---");

        await assert.rejects(
            () => addCartItem(userId, "1", 0),
            {
                statusCode: 400,
            }
        );

        console.log("Invalid quantity rejected");


        // Test 10: Maximum quantity
        console.log("\n--- Maximum Quantity Test ---");

        await assert.rejects(
            () => addCartItem(userId, "1", 99),
            {
                statusCode: 400,
            }
        );

        const unchangedBiryani =
            await findCartItemById(
                biryani.id,
                userId
            );

        assert.equal(
            unchangedBiryani.quantity,
            3
        );

        console.log(
            "Quantity exceeding 99 rejected"
        );


        // Test 11: Nonexistent menu item
        console.log("\n--- Invalid Menu Item ---");

        await assert.rejects(
            () => addCartItem(
                userId,
                "9223372036854775807",
                1
            ),
            {
                statusCode: 404,
            }
        );

        console.log("Invalid menu item rejected");


        // Test 12: Ownership protection
        console.log("\n--- Ownership Protection ---");

        const unauthorizedItem =
            await findCartItemById(
                biryani.id,
                "1"
            );

        assert.equal(
            unauthorizedItem,
            null
        );

        await assert.rejects(
            () => updateCartItemQuantity(
                biryani.id,
                "1",
                5
            ),
            {
                statusCode: 404,
            }
        );

        await assert.rejects(
            () => removeCartItem(
                biryani.id,
                "1"
            ),
            {
                statusCode: 404,
            }
        );

        console.log(
            "Cart ownership protection passed"
        );


        // Test 13: Remove individual item
        console.log("\n--- Remove Pizza ---");

        await removeCartItem(
            pizza.id,
            userId
        );

        const remainingItems =
            await findCartItems(userId);

        assert.equal(
            remainingItems.length,
            1
        );

        console.log(
            "Remaining items:",
            remainingItems.length
        );


        // Test 14: Clear entire cart
        console.log("\n--- Clear Cart ---");

        const removedCount =
            await clearCart(userId);

        assert.equal(removedCount, 1);

        const emptyCart =
            await findCartItems(userId);

        assert.equal(emptyCart.length, 0);

        console.log("Cart cleared successfully");


        // Test 15: Verify empty cart totals
        console.log("\n--- Empty Cart Totals ---");

        const emptyTotals =
            await calculateCartTotals(userId);

        assert.equal(
            emptyTotals.unique_items,
            0
        );

        assert.equal(
            emptyTotals.total_quantity,
            0
        );

        assert.equal(
            emptyTotals.subtotal,
            "0.00"
        );

        // Cart record should still exist
        assert.ok(
            await findCartByUserId(userId)
        );

        console.log(emptyTotals);

        console.log(
            "\nAll 15 cart model tests passed!"
        );

    } catch (error) {
        console.error(
            "Cart model test failed:",
            error
        );

        process.exitCode = 1;

    } finally {
        try {
            if (userId) {
                await pool.query(
                    "DELETE FROM users WHERE id = $1",
                    [userId]
                );

                console.log(
                    "Temporary test data cleaned up"
                );
            }

        } finally {
            await pool.end();
        }
    }
};

testCart();