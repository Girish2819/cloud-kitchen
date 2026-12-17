import assert from "node:assert/strict";

import calculateCheckoutTotals
    from "../src/utils/calculateCheckoutTotals.js";

// Test 1: Free delivery.

const order1 = calculateCheckoutTotals({
    original_subtotal: "797.00",
    total_discount: "150.00",
    subtotal: "647.00",
});

assert.equal(order1.delivery_fee, "0.00");
assert.equal(order1.tax_amount, "32.35");
assert.equal(order1.total_amount, "679.35");

console.log("PASS: Free delivery calculation");

console.table(order1);

// Test 2: Paid delivery.

const order2 = calculateCheckoutTotals({
    original_subtotal: "149.00",
    total_discount: "30.00",
    subtotal: "119.00",
});

assert.equal(order2.delivery_fee, "40.00");
assert.equal(order2.tax_amount, "5.95");
assert.equal(order2.total_amount, "164.95");

console.log("PASS: Paid delivery calculation");

console.table(order2);

// Test 3: Free delivery threshold.

const order3 = calculateCheckoutTotals({
    original_subtotal: "500.00",
    total_discount: "0.00",
    subtotal: "500.00",
});

assert.equal(order3.delivery_fee, "0.00");
assert.equal(order3.total_amount, "525.00");

console.log("PASS: Free delivery threshold");

// Test 4: Empty cart.

const order4 = calculateCheckoutTotals({
    original_subtotal: "0.00",
    total_discount: "0.00",
    subtotal: "0.00",
});

assert.equal(order4.total_amount, "0.00");

console.log("PASS: Empty cart calculation");

// Test 5: Invalid monetary amount.

assert.throws(() => {
    calculateCheckoutTotals({
        original_subtotal: "-100",
        total_discount: "0",
        subtotal: "-100",
    });
});

console.log("PASS: Invalid amount rejected");

// Test 6: Inconsistent totals.

assert.throws(() => {
    calculateCheckoutTotals({
        original_subtotal: "200.00",
        total_discount: "50.00",
        subtotal: "100.00",
    });
});

console.log("PASS: Inconsistent totals rejected");

console.log("\nAll 6 checkout calculation tests passed.");