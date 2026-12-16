CREATE TABLE IF NOT EXISTS menu_items (
    id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,

    category_id BIGINT NOT NULL
        REFERENCES categories(id) ON DELETE RESTRICT,

    name VARCHAR(150) NOT NULL,

    slug VARCHAR(180) NOT NULL UNIQUE,

    description TEXT,

    price NUMERIC(10, 2) NOT NULL
        CHECK (price > 0),

    discount_price NUMERIC(10, 2)
        CHECK (discount_price > 0 AND discount_price < price),

    image_url TEXT,

    is_veg BOOLEAN NOT NULL DEFAULT TRUE,

    is_available BOOLEAN NOT NULL DEFAULT TRUE,

    is_featured BOOLEAN NOT NULL DEFAULT FALSE,

    preparation_time INTEGER NOT NULL DEFAULT 30
        CHECK (preparation_time > 0),

    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),

    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_menu_items_category_id
ON menu_items(category_id);