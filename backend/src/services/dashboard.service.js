import * as dashboardModel
    from "../models/dashboard.model.js";


// 1. Complete dashboard overview
export const getDashboardOverview = async () => {

    const [
        orders,
        revenue,
        customers,
        menu,
        categories,
        recentOrders,
        popularItems,
        dailySales,
    ] = await Promise.all([

        dashboardModel.getOrderStats(),

        dashboardModel.getRevenueStats(),

        dashboardModel.getCustomerStats(),

        dashboardModel.getMenuStats(),

        dashboardModel.getCategoryStats(),

        dashboardModel.getRecentOrders(5),

        dashboardModel.getPopularItems(5),

        dashboardModel.getDailySales(7),

    ]);

    return {
        orders,
        revenue,
        customers,
        menu,
        categories,
        recent_orders: recentOrders,
        popular_items: popularItems,
        daily_sales: dailySales,
        generated_at: new Date().toISOString(),
    };

};


// 2. Order statistics
export const getOrderStats = async () => {

    return await dashboardModel.getOrderStats();

};


// 3. Revenue statistics
export const getRevenueStats = async () => {

    return await dashboardModel.getRevenueStats();

};


// 4. Customer statistics
export const getCustomerStats = async () => {

    return await dashboardModel.getCustomerStats();

};


// 5. Menu and category statistics
export const getMenuStats = async () => {

    const [menu, categories] = await Promise.all([

        dashboardModel.getMenuStats(),

        dashboardModel.getCategoryStats(),

    ]);

    return {
        menu,
        categories,
    };

};


// 6. Recent orders
export const getRecentOrders = async (
    limit = 10
) => {

    return await dashboardModel.getRecentOrders(
        limit
    );

};


// 7. Popular food items
export const getPopularItems = async (
    limit = 5
) => {

    return await dashboardModel.getPopularItems(
        limit
    );

};


// 8. Daily sales
export const getDailySales = async (
    days = 7
) => {

    return await dashboardModel.getDailySales(
        days
    );

};