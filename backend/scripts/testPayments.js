import pool from "../src/config/db.js";

import * as paymentService
    from "../src/services/payment.service.js";

import assert from "node:assert/strict";


try {

    console.log("\nTEST 1: Customer payment history");

    const payments =
        await paymentService.getCustomerPayments("1");

    assert.ok(payments.length > 0);

    console.log("PASSED");


    console.log("\nTEST 2: Customer payment details");

    const payment =
        await paymentService.getCustomerPaymentById(
            "1",
            "1"
        );

    assert.equal(payment.id, "1");

    console.log("PASSED");


    console.log("\nTEST 3: Ownership protection");

    await assert.rejects(
        () => paymentService.getCustomerPaymentById(
            "1",
            "2"
        ),
        error => error.statusCode === 404
    );

    console.log("PASSED");


    console.log("\nTEST 4: Admin payment details");

    const adminPayment =
        await paymentService.getAdminPaymentById("1");

    assert.equal(adminPayment.id, "1");

    console.log("PASSED");


    console.log("\nTEST 5: Order payments");

    const orderPayments =
        await paymentService.getOrderPayments("1");

    assert.equal(orderPayments.length, 1);

    console.log("PASSED");


    console.log("\nTEST 6: Nonexistent order");

    await assert.rejects(
        () => paymentService.getOrderPayments("999999"),
        error => error.statusCode === 404
    );

    console.log("PASSED");


    console.log("\nTEST 7: Nonexistent payment");

    await assert.rejects(
        () => paymentService.getAdminPaymentById("999999"),
        error => error.statusCode === 404
    );

    console.log("PASSED");


    console.log("\nALL 7 TESTS PASSED");

} catch (error) {

    console.error("TEST FAILED:", error.message);
    console.error(error.stack);

    process.exitCode = 1;

} finally {

    await pool.end();

}