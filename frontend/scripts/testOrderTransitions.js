import assert from "node:assert/strict";

import {
    getAllowedNextStatuses,
    canTransitionTo,
    getOrderActions,
    isTerminalOrder,
    canConfirmCodPayment,
} from "../src/utils/orderTransitions.js";

let passed = 0;

function test(name, callback) {
    callback();
    passed++;
    console.log(`PASS: ${name}`);
}

test("Pending to confirmed", () => {
    assert.equal(
        canTransitionTo("pending", "confirmed"), true
    );
});

test("Pending to cancelled", () => {
    assert.equal(
        canTransitionTo("pending", "cancelled"), true
    );
});

test("Confirmed to preparing", () => {
    assert.equal(
        canTransitionTo("confirmed", "preparing"), true
    );
});

test("Preparing cannot be cancelled", () => {
    assert.equal(
        canTransitionTo("preparing", "cancelled"), false
    );
});

test("Preparing to ready", () => {
    assert.equal(
        canTransitionTo("preparing", "ready"), true
    );
});

test("Ready to out for delivery", () => {
    assert.equal(
        canTransitionTo("ready", "out_for_delivery"), true
    );
});

test("Out for delivery to delivered", () => {
    assert.equal(
        canTransitionTo("out_for_delivery", "delivered"), true
    );
});

test("Pending cannot skip to delivered", () => {
    assert.equal(
        canTransitionTo("pending", "delivered"), false
    );
});

test("Delivered has no next status", () => {
    assert.deepEqual(
        getAllowedNextStatuses("delivered"), []
    );
});

test("Cancelled has no next status", () => {
    assert.deepEqual(
        getAllowedNextStatuses("cancelled"), []
    );
});

test("Delivered is terminal", () => {
    assert.equal(isTerminalOrder("delivered"), true);
});

test("Cancelled is terminal", () => {
    assert.equal(isTerminalOrder("cancelled"), true);
});

test("Pending has two actions", () => {
    assert.equal(getOrderActions("pending").length, 2);
});

test("Unknown status has no actions", () => {
    assert.deepEqual(getOrderActions("unknown"), []);
});

function makeOrder(status, paymentStatus) {
    return {
        status,
        payments: [{
            payment_method: "cod",
            payment_status: paymentStatus,
        }],
    };
}

test("Delivered order with pending COD can be paid", () => {
    assert.equal(
        canConfirmCodPayment(
            makeOrder("delivered", "pending")
        ),
        true
    );
});

test("Pending order cannot confirm COD", () => {
    assert.equal(
        canConfirmCodPayment(
            makeOrder("pending", "pending")
        ),
        false
    );
});

test("Already paid COD cannot be confirmed again in UI", () => {
    assert.equal(
        canConfirmCodPayment(
            makeOrder("delivered", "paid")
        ),
        false
    );
});

test("Cancelled order cannot confirm COD", () => {
    assert.equal(
        canConfirmCodPayment(
            makeOrder("cancelled", "failed")
        ),
        false
    );
});

test("Multiple COD records cannot be confirmed", () => {
    assert.equal(
        canConfirmCodPayment({
            status: "delivered",
            payments: [
                {
                    payment_method: "cod",
                    payment_status: "pending",
                },
                {
                    payment_method: "cod",
                    payment_status: "pending",
                },
            ],
        }),
        false
    );
});

console.log(`\nAll ${passed} tests passed.`);
