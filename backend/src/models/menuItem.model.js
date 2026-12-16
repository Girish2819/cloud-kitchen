import pool from "../config/db.js";


// Reusable SELECT query
const baseQuery = `
    SELECT
        m.*,
        c.name AS category_name,
        c.slug AS category_slug,
        c.is_active AS category_is_active,
        COALESCE(
            m.discount_price,
            m.price
        ) AS selling_price
    FROM menu_items m
    INNER JOIN categories c
        ON m.category_id = c.id
`;


// Get menu items with dynamic filters
export const findAllMenuItems = async ({
    includeUnavailable = false,
    categoryId,
    isVeg,
    isFeatured,
    search,
    minPrice,
    maxPrice,
    sort = "newest",
    page = 1,
    limit = 10,
} = {}) => {
    const conditions = [];
    const values = [];

    // Public visibility
    if (!includeUnavailable) {
        conditions.push("m.is_available = TRUE");
        conditions.push("c.is_active = TRUE");
    }

    // Category filter
    if (categoryId !== undefined) {
        values.push(categoryId);

        conditions.push(
            `m.category_id = $${values.length}`
        );
    }

    // Vegetarian filter
    if (isVeg !== undefined) {
        values.push(isVeg);

        conditions.push(
            `m.is_veg = $${values.length}`
        );
    }

    // Featured filter
    if (isFeatured !== undefined) {
        values.push(isFeatured);

        conditions.push(
            `m.is_featured = $${values.length}`
        );
    }

    // Search filter
    if (search) {
        values.push(`%${search}%`);

        conditions.push(`
            (
                m.name ILIKE $${values.length}
                OR m.description ILIKE $${values.length}
            )
        `);
    }

    // Minimum selling price
    if (minPrice !== undefined) {
        values.push(minPrice);

        conditions.push(`
            COALESCE(m.discount_price, m.price)
            >= $${values.length}
        `);
    }

    // Maximum selling price
    if (maxPrice !== undefined) {
        values.push(maxPrice);

        conditions.push(`
            COALESCE(m.discount_price, m.price)
            <= $${values.length}
        `);
    }

    const whereClause = conditions.length
        ? `WHERE ${conditions.join(" AND ")}`
        : "";

    // Allowed sorting options
    const sortOptions = {
        newest: "m.created_at DESC",
        oldest: "m.created_at ASC",
        price_asc: "selling_price ASC",
        price_desc: "selling_price DESC",
        name_asc: "m.name ASC",
        name_desc: "m.name DESC",
    };

    const orderBy = Object.hasOwn(sortOptions, sort)
        ? sortOptions[sort]
        : sortOptions.newest;

    // Count matching menu items
    const countQuery = `
        SELECT COUNT(*) AS total
        FROM menu_items m
        INNER JOIN categories c
            ON m.category_id = c.id
        ${whereClause}
    `;

    const countResult = await pool.query(
        countQuery,
        values
    );

    const total = Number(
        countResult.rows[0].total
    );

    // Pagination
    const offset = (page - 1) * limit;

    values.push(limit);
    const limitIndex = values.length;

    values.push(offset);
    const offsetIndex = values.length;

    const query = `
        ${baseQuery}
        ${whereClause}
        ORDER BY ${orderBy}, m.id ASC
        LIMIT $${limitIndex}
        OFFSET $${offsetIndex}
    `;

    const result = await pool.query(
        query,
        values
    );

    return {
        items: result.rows,
        pagination: {
            page,
            limit,
            total,
            totalPages: Math.ceil(total / limit),
        },
    };
};


// Find menu item by ID
export const findMenuItemById = async (id) => {
    const result = await pool.query(
        `
        ${baseQuery}
        WHERE m.id = $1
        `,
        [id]
    );

    return result.rows[0] || null;
};


// Find menu item by slug
export const findMenuItemBySlug = async (slug) => {
    const result = await pool.query(
        `
        ${baseQuery}
        WHERE m.slug = $1
        `,
        [slug]
    );

    return result.rows[0] || null;
};


// Create menu item
export const createMenuItem = async ({
    categoryId,
    name,
    slug,
    description,
    price,
    discountPrice,
    imageUrl,
    isVeg,
    isAvailable,
    isFeatured,
    preparationTime,
}) => {
    const query = `
        INSERT INTO menu_items (
            category_id,
            name,
            slug,
            description,
            price,
            discount_price,
            image_url,
            is_veg,
            is_available,
            is_featured,
            preparation_time
        )
        VALUES (
            $1, $2, $3, $4, $5, $6,
            $7, $8, $9, $10, $11
        )
        RETURNING *
    `;

    const values = [
        categoryId,
        name,
        slug,
        description ?? null,
        price,
        discountPrice ?? null,
        imageUrl ?? null,
        isVeg ?? true,
        isAvailable ?? true,
        isFeatured ?? false,
        preparationTime ?? 30,
    ];

    const result = await pool.query(
        query,
        values
    );

    return result.rows[0];
};


// Update menu item
export const updateMenuItem = async (id, updates) => {
    const allowedFields = {
        categoryId: "category_id",
        name: "name",
        slug: "slug",
        description: "description",
        price: "price",
        discountPrice: "discount_price",
        imageUrl: "image_url",
        isVeg: "is_veg",
        isAvailable: "is_available",
        isFeatured: "is_featured",
        preparationTime: "preparation_time",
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
        return findMenuItemById(id);
    }

    values.push(id);

    const query = `
        UPDATE menu_items
        SET
            ${fields.join(", ")},
            updated_at = NOW()
        WHERE id = $${values.length}
        RETURNING *
    `;

    const result = await pool.query(
        query,
        values
    );

    return result.rows[0] || null;
};


// Change menu item availability
export const updateMenuItemAvailability = async (
    id,
    isAvailable
) => {
    const result = await pool.query(
        `
        UPDATE menu_items
        SET
            is_available = $1,
            updated_at = NOW()
        WHERE id = $2
        RETURNING *
        `,
        [isAvailable, id]
    );

    return result.rows[0] || null;
};


// Change featured status
export const updateMenuItemFeatured = async (
    id,
    isFeatured
) => {
    const result = await pool.query(
        `
        UPDATE menu_items
        SET
            is_featured = $1,
            updated_at = NOW()
        WHERE id = $2
        RETURNING *
        `,
        [isFeatured, id]
    );

    return result.rows[0] || null;
};


// Delete menu item
export const deleteMenuItem = async (id) => {
    const result = await pool.query(
        `
        DELETE FROM menu_items
        WHERE id = $1
        RETURNING id
        `,
        [id]
    );

    return result.rows[0] || null;
};