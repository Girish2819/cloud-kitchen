import pool from "../src/config/db.js";

import {
    findAllCategories,
    findCategoryById,
    countCategoryMenuItems,
} from "../src/models/category.model.js";

const testCategories = async () => {
    try {
        const categories = await findAllCategories();

        console.log("Category model working!");
        console.log("Total active categories:", categories.length);

        console.table(
            categories.map((category) => ({
                id: category.id,
                name: category.name,
                slug: category.slug,
                active: category.is_active,
            }))
        );

        if (categories.length > 0) {
            const category = await findCategoryById(
                categories[0].id
            );

            console.log("Category found:", category.name);

            const count = await countCategoryMenuItems(
                category.id
            );

            console.log("Menu items in category:", count);
        }

    } catch (error) {
        console.error("Test failed:", error.message);
        process.exitCode = 1;

    } finally {
        await pool.end();
    }
};

testCategories();   