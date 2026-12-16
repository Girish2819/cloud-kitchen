import pool from "../src/config/db.js";

import {
    findAllMenuItems,
    findMenuItemById,
    findMenuItemBySlug,
} from "../src/models/menuItem.model.js";


const testMenu = async () => {
    try {
        // Test 1: Get all menu items
        console.log("\n--- All Menu Items ---");

        const result = await findAllMenuItems();

        console.table(
            result.items.map((item) => ({
                id: item.id,
                name: item.name,
                category: item.category_name,
                price: item.price,
                discount: item.discount_price,
                selling_price: item.selling_price,
                veg: item.is_veg,
                available: item.is_available,
            }))
        );

        console.log(
            "Pagination:",
            result.pagination
        );


        // Test 2: Find menu item by ID
        console.log("\n--- Find Menu Item ---");

        const item = await findMenuItemById("1");

        console.log(item);


        // Test 3: Find by slug
        console.log("\n--- Find By Slug ---");

        const slugItem = await findMenuItemBySlug(
            "chicken-biryani"
        );

        console.log(
            "Item found:",
            slugItem?.name
        );


        // Test 4: Vegetarian filter
        console.log("\n--- Vegetarian Items ---");

        const vegItems = await findAllMenuItems({
            isVeg: true,
        });

        console.table(
            vegItems.items.map((item) => ({
                name: item.name,
                price: item.selling_price,
                veg: item.is_veg,
            }))
        );


        // Test 5: Category filter
        console.log("\n--- Biryani Category ---");

        const categoryItems = await findAllMenuItems({
            categoryId: "1",
        });

        console.table(
            categoryItems.items.map((item) => ({
                name: item.name,
                category: item.category_name,
            }))
        );


        // Test 6: Search
        console.log("\n--- Search: Pizza ---");

        const searchItems = await findAllMenuItems({
            search: "pizza",
        });

        console.table(
            searchItems.items.map((item) => ({
                name: item.name,
                price: item.selling_price,
            }))
        );


        // Test 7: Price sorting
        console.log("\n--- Price Low to High ---");

        const sortedItems = await findAllMenuItems({
            sort: "price_asc",
        });

        console.table(
            sortedItems.items.map((item) => ({
                name: item.name,
                price: item.selling_price,
            }))
        );


        // Test 8: Pagination
        console.log("\n--- Pagination Test ---");

        const paginatedItems = await findAllMenuItems({
            page: 1,
            limit: 2,
        });

        console.table(
            paginatedItems.items.map((item) => ({
                name: item.name,
                price: item.selling_price,
            }))
        );

        console.log(paginatedItems.pagination);

        console.log(
            "\nMenu model queries executed successfully!"
        );

    } catch (error) {
        console.error(
            "Menu model test failed:",
            error.message
        );

        process.exitCode = 1;

    } finally {
        await pool.end();
    }
};

testMenu();