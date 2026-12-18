import assert from "node:assert/strict";
import { it } from "node:test";
import calculateOrderTotals from "../../src/utils/calculateOrderTotals.js";

it("calculates discounted totals, tax rounding and delivery in decimal paise", () => {
    assert.deepEqual(calculateOrderTotals([{ price: "300.00", selling_price: "249.95", quantity: 2 }]), {
        subtotal: "600.00",
        discount_amount: "100.10",
        discounted_subtotal: "499.90",
        delivery_fee: "40.00",
        tax_amount: "25.00",
        total_amount: "564.90",
    });
    assert.equal(calculateOrderTotals([{ price: "500", selling_price: "500", quantity: 1 }]).delivery_fee, "0.00");
});

it("rejects unsupported quantities and amounts", () => {
    assert.throws(() => calculateOrderTotals([]), /Cart is empty/);
    assert.throws(() => calculateOrderTotals([{ quantity: 100 }]), /Invalid item quantity/);
    assert.throws(() => calculateOrderTotals([{ price: "1.001", selling_price: "1", quantity: 1 }]), /Invalid monetary amount/);
    assert.throws(() => calculateOrderTotals([{ price: "10", selling_price: "11", quantity: 1 }]), /Invalid menu item price/);
    assert.throws(() => calculateOrderTotals([{ price: "9999999999.99", selling_price: "9999999999.99", quantity: 2 }]), /exceeds supported limit/);
});
