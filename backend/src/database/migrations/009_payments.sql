CREATE TABLE IF NOT EXISTS payments (
    id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,

    order_id BIGINT NOT NULL
        REFERENCES orders(id) ON DELETE RESTRICT,

    payment_method VARCHAR(30) NOT NULL
        CHECK (
            payment_method IN (
                'cod',
                'upi',
                'card',
                'net_banking'
            )
        ),

    payment_status VARCHAR(30) NOT NULL DEFAULT 'pending'
        CHECK (
            payment_status IN (
                'pending',
                'processing',
                'paid',
                'failed',
                'refunded',
                'partially_refunded'
            )
        ),

    amount NUMERIC(12, 2) NOT NULL
        CHECK (amount > 0),

    refunded_amount NUMERIC(12, 2) NOT NULL DEFAULT 0
        CHECK (
            refunded_amount >= 0
            AND refunded_amount <= amount
        ),

    currency VARCHAR(3) NOT NULL DEFAULT 'INR',

    payment_gateway VARCHAR(50),

    gateway_order_id VARCHAR(255),

    gateway_payment_id VARCHAR(255),

    transaction_id VARCHAR(255) UNIQUE,

    failure_reason TEXT,

    paid_at TIMESTAMPTZ,

    refunded_at TIMESTAMPTZ,

    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),

    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_payments_order_id
ON payments(order_id);

CREATE INDEX IF NOT EXISTS idx_payments_status
ON payments(payment_status);

CREATE UNIQUE INDEX IF NOT EXISTS idx_gateway_payment
ON payments(payment_gateway, gateway_payment_id)
WHERE gateway_payment_id IS NOT NULL;