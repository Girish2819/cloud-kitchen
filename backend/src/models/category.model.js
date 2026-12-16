import pool from "../config/db.js";


// Get all categories
export const findAllCategories = async (
    includeInactive = false
) => {
    const query = `
        SELECT *
        FROM categories
        ${includeInactive ? "" : "WHERE is_active = TRUE"}
        ORDER BY display_order ASC, id ASC
    `;

    const result = await pool.query(query);

    return result.rows;
};


// Find category by ID
export const findCategoryById = async (id) => {
    const result = await pool.query(
        "SELECT * FROM categories WHERE id = $1",
        [id]
    );

    return result.rows[0] || null;
};


// Find category by name
export const findCategoryByName = async (name) => {
    const result = await pool.query(
        `
        SELECT *
        FROM categories
        WHERE LOWER(name) = LOWER($1)
        `,
        [name]
    );

    return result.rows[0] || null;
};


// Find category by slug
export const findCategoryBySlug = async (slug) => {
    const result = await pool.query(
        "SELECT * FROM categories WHERE slug = $1",
        [slug]
    );

    return result.rows[0] || null;
};


// Create category
export const createCategory = async ({
    name,
    slug,
    description,
    imageUrl,
    displayOrder,
}) => {
    const query = `
        INSERT INTO categories (
            name,
            slug,
            description,
            image_url,
            display_order
        )
        VALUES ($1, $2, $3, $4, $5)
        RETURNING *
    `;

    const values = [
        name,
        slug,
        description ?? null,
        imageUrl ?? null,
        displayOrder ?? 0,
    ];

    const result = await pool.query(query, values);

    return result.rows[0];
};


// Update category
export const updateCategory = async (id, updates) => {
    const allowedFields = {
        name: "name",
        slug: "slug",
        description: "description",
        imageUrl: "image_url",
        displayOrder: "display_order",
    };

    const fields = [];
    const values = [];

    for (const [key, value] of Object.entries(updates)) {
        if (
            Object.hasOwn(allowedFields, key) &&
            value !== undefined
        ) {
            values.push(value);

            fields.push(
                `${allowedFields[key]} = $${values.length}`
            );
        }
    }

    if (fields.length === 0) {
        return findCategoryById(id);
    }

    values.push(id);

    const query = `
        UPDATE categories
        SET ${fields.join(", ")},
            updated_at = NOW()
        WHERE id = $${values.length}
        RETURNING *
    `;

    const result = await pool.query(query, values);

    return result.rows[0] || null;
};


// Activate or deactivate category
export const updateCategoryStatus = async (
    id,
    isActive
) => {
    const result = await pool.query(
        `
        UPDATE categories
        SET is_active = $1,
            updated_at = NOW()
        WHERE id = $2
        RETURNING *
        `,
        [isActive, id]
    );

    return result.rows[0] || null;
};


// Count menu items belonging to a category
export const countCategoryMenuItems = async (id) => {
    const result = await pool.query(
        `
        SELECT COUNT(*) AS total
        FROM menu_items
        WHERE category_id = $1
        `,
        [id]
    );

    return Number(result.rows[0].total);
};


// Delete category
export const deleteCategory = async (id) => {
    const result = await pool.query(
        `
        DELETE FROM categories
        WHERE id = $1
        RETURNING id
        `,
        [id]
    );

    return result.rows[0] || null;
};