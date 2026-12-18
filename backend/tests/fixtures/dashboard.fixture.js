export const expectedDashboard = Object.freeze({
    orders: {
        total_orders: 4,
        pending_orders: 1,
        confirmed_orders: 0,
        preparing_orders: 0,
        ready_orders: 0,
        out_for_delivery_orders: 0,
        delivered_orders: 2,
        cancelled_orders: 1,
    },

    revenue: {
        total_revenue: 1358.70,
        pending_amount: 679.35,
        total_refunds: 0,
        paid_payments: 2,
        pending_payments: 1,
        failed_payments: 1,
    },

    customers: {
        total_customers: 2,
        active_customers: 2,
        inactive_customers: 0,
    },

    menu: {
        total_menu_items: 5,
        available_items: 5,
        unavailable_items: 0,
        vegetarian_items: 4,
        non_vegetarian_items: 1,
    },

    categories: {
        total_categories: 5,
        active_categories: 5,
        inactive_categories: 0,
    },
});

export const expectedPopularItems = Object.freeze([
    {
        item_name: "Chicken Biryani",
        total_quantity_sold: 4,
        total_orders: 2,
        item_sales: 796,
    },
    {
        item_name: "Margherita Pizza",
        total_quantity_sold: 2,
        total_orders: 2,
        item_sales: 498,
    },
]);