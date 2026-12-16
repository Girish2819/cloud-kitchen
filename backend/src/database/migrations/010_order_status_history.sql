CREATE TABLE IF NOT EXISTS order_status_history (
    id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,

    order_id BIGINT NOT NULL
        REFERENCES orders(id) ON DELETE RESTRICT,

    changed_by BIGINT
        REFERENCES users(id) ON DELETE SET NULL,

    old_status VARCHAR(30)
        CHECK (
            old_status IN (
                'pending',
                'confirmed',
                'preparing',
                'ready',
                'out_for_delivery',
                'delivered',
                'cancelled'
            )
        ),

    new_status VARCHAR(30) NOT NULL
        CHECK (
            new_status IN (
                'pending',
                'confirmed',
                'preparing',
                'ready',
                'out_for_delivery',
                'delivered',
                'cancelled'
            )
        ),

    note TEXT,

    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),

    CHECK (old_status IS DISTINCT FROM new_status)
);

CREATE INDEX IF NOT EXISTS idx_order_history_order_id
ON order_status_history(order_id, created_at);

CREATE INDEX IF NOT EXISTS idx_order_history_changed_by
ON order_status_history(changed_by);