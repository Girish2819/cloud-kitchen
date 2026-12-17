import pool from "../src/config/db.js";

import * as dashboardModel
    from "../src/models/dashboard.model.js";

import assert from "node:assert/strict";


try {

    console.log("\nTEST 1: Order statistics");

    const orders =
        await dashboardModel.getOrderStats();

    console.table([orders]);

    assert.ok(orders.total_orders >= 1);


    console.log("\nTEST 2: Revenue statistics");

    const revenue =
        await dashboardModel.getRevenueStats();

    console.table([revenue]);

    assert.ok(Number(revenue.total_revenue) >= 679.35);


    console.log("\nTEST 3: Customer statistics");

    const customers =
        await dashboardModel.getCustomerStats();

    console.table([customers]);

    assert.ok(customers.total_customers >= 1);


    console.log("\nTEST 4: Menu statistics");

    const menu =
        await dashboardModel.getMenuStats();

    console.table([menu]);


    console.log("\nTEST 5: Category statistics");

    const categories =
        await dashboardModel.getCategoryStats();

    console.table([categories]);


    console.log("\nTEST 6: Recent orders");

    const recentOrders =
        await dashboardModel.getRecentOrders(5);

    console.table(recentOrders);

    assert.ok(recentOrders.length <= 5);


    console.log("\nTEST 7: Popular food items");

    const popularItems =
        await dashboardModel.getPopularItems(5);

    console.table(popularItems);


    console.log("\nTEST 8: Daily sales");

    const dailySales =
        await dashboardModel.getDailySales(7);

    console.table(dailySales);

    assert.equal(dailySales.length, 7);


    console.log("\nALL 8 DASHBOARD QUERIES PASSED");

} catch (error) {

    console.error("ERROR:", error.message);
    console.error("CODE:", error.code);
    console.error(error.stack);

    process.exitCode = 1;

} finally {

    await pool.end();

}