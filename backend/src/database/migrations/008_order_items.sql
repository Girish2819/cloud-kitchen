CREATE TABLE IF NOT EXISTS order_items (
    id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,

    order_id BIGINT NOT NULL
        REFERENCES orders(id) ON DELETE RESTRICT,

    menu_item_id BIGINT
        REFERENCES menu_items(id) ON DELETE SET NULL,

    item_name VARCHAR(150) NOT NULL,

    unit_price NUMERIC(10, 2) NOT NULL
        CHECK (unit_price > 0),

    quantity INTEGER NOT NULL
        CHECK (quantity BETWEEN 1 AND 99),

    total_price NUMERIC(12, 2)
        GENERATED ALWAYS AS (unit_price * quantity) STORED,

    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_order_items_order_id
ON order_items(order_id);

CREATE INDEX IF NOT EXISTS idx_order_items_menu_item_id
ON order_items(menu_item_id);CREATE TABLE IF NOT EXISTS order_items (
    id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,

    order_id BIGINT NOT NULL
        REFERENCES orders(id) ON DELETE RESTRICT,

    menu_item_id BIGINT
        REFERENCES menu_items(id) ON DELETE SET NULL,

    item_name VARCHAR(150) NOT NULL,

    unit_price NUMERIC(10, 2) NOT NULL
        CHECK (unit_price > 0),

    quantity INTEGER NOT NULL
        CHECK (quantity BETWEEN 1 AND 99),

    total_price NUMERIC(12, 2)
        GENERATED ALWAYS AS (unit_price * quantity) STORED,

    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_order_items_order_id
ON order_items(order_id);

CREATE INDEX IF NOT EXISTS idx_order_items_menu_item_id
ON order_items(menu_item_id);