CREATE TABLE IF NOT EXISTS orders (
    id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,

    order_number VARCHAR(50) NOT NULL UNIQUE,

    user_id BIGINT NOT NULL
        REFERENCES users(id) ON DELETE RESTRICT,

    address_id BIGINT
        REFERENCES addresses(id) ON DELETE SET NULL,

    delivery_address JSONB NOT NULL,

    subtotal NUMERIC(12, 2) NOT NULL
        CHECK (subtotal >= 0),

    delivery_fee NUMERIC(10, 2) NOT NULL DEFAULT 0
        CHECK (delivery_fee >= 0),

    tax_amount NUMERIC(10, 2) NOT NULL DEFAULT 0
        CHECK (tax_amount >= 0),

    discount_amount NUMERIC(10, 2) NOT NULL DEFAULT 0
        CHECK (discount_amount >= 0),

    total_amount NUMERIC(12, 2) NOT NULL
        CHECK (total_amount >= 0),

    status VARCHAR(30) NOT NULL DEFAULT 'pending'
        CHECK (
            status IN (
                'pending',
                'confirmed',
                'preparing',
                'ready',
                'out_for_delivery',
                'delivered',
                'cancelled'
            )
        ),

    customer_note TEXT,

    cancellation_reason TEXT,

    delivered_at TIMESTAMPTZ,

    cancelled_at TIMESTAMPTZ,

    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),

    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),

    CHECK (
        total_amount =
        subtotal + delivery_fee + tax_amount - discount_amount
    )
);

CREATE INDEX IF NOT EXISTS idx_orders_user_id
ON orders(user_id);

CREATE INDEX IF NOT EXISTS idx_orders_status
ON orders(status);

CREATE INDEX IF NOT EXISTS idx_orders_created_at
ON orders(created_at DESC);

CREATE INDEX IF NOT EXISTS idx_orders_address_id
ON orders(address_id);