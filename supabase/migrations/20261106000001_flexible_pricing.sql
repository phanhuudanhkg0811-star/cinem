-- ====================================================================
-- CINEM CINEMA TICKET BOOKING & THEATER MANAGEMENT SYSTEM
-- Migration: 20261106000001_flexible_pricing.sql
-- Description: UC13 flexible pricing. Reshapes pricing_rules into
--              rule-type based rows, adds the base price matrix and a
--              price breakdown snapshot on tickets. Safe to re-run.
-- ====================================================================

BEGIN;

-- 1. Drop the legacy rule layout (only demo rows, nothing reads them).
--    Runs only while the legacy column still exists, so re-runs keep data.
DO $$
BEGIN
    IF EXISTS (
        SELECT 1 FROM information_schema.columns
        WHERE table_schema = current_schema()
          AND table_name = 'pricing_rules'
          AND column_name = 'surcharge_amount'
    ) THEN
        DELETE FROM pricing_rules;
        ALTER TABLE pricing_rules
            DROP COLUMN IF EXISTS room_type,
            DROP COLUMN IF EXISTS seat_type,
            DROP COLUMN IF EXISTS surcharge_amount,
            DROP COLUMN IF EXISTS discount_percentage,
            DROP COLUMN IF EXISTS applies_on_weekend,
            DROP COLUMN IF EXISTS peak_start_hour,
            DROP COLUMN IF EXISTS peak_end_hour;
    END IF;
END $$;

-- 2. New rule columns (table is empty on the first run).
ALTER TABLE pricing_rules
    ADD COLUMN IF NOT EXISTS rule_type VARCHAR(20) NOT NULL
        CHECK (rule_type IN ('TIME_SLOT', 'DAY_OF_WEEK', 'HOLIDAY', 'CUSTOMER_TYPE')),
    ADD COLUMN IF NOT EXISTS adjustment_type VARCHAR(10) NOT NULL
        CHECK (adjustment_type IN ('FIXED', 'PERCENT')),
    ADD COLUMN IF NOT EXISTS adjustment_value INT NOT NULL
        CHECK (adjustment_value >= 0),
    ADD COLUMN IF NOT EXISTS start_time TIME,
    ADD COLUMN IF NOT EXISTS end_time TIME,
    ADD COLUMN IF NOT EXISTS days_of_week VARCHAR(20),
    ADD COLUMN IF NOT EXISTS holiday_dates VARCHAR(500),
    ADD COLUMN IF NOT EXISTS customer_type VARCHAR(20),
    ADD COLUMN IF NOT EXISTS room_types VARCHAR(60),
    ADD COLUMN IF NOT EXISTS seat_types VARCHAR(60),
    ADD COLUMN IF NOT EXISTS effective_from DATE NOT NULL,
    ADD COLUMN IF NOT EXISTS effective_to DATE,
    ADD COLUMN IF NOT EXISTS priority INT NOT NULL DEFAULT 0,
    ADD COLUMN IF NOT EXISTS created_by BIGINT REFERENCES users(id) ON DELETE SET NULL,
    ADD COLUMN IF NOT EXISTS updated_by BIGINT REFERENCES users(id) ON DELETE SET NULL,
    ADD COLUMN IF NOT EXISTS updated_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP;

-- 3. Base price matrix: real price of each seat type per room type.
CREATE TABLE IF NOT EXISTS pricing_base_matrix (
    id BIGSERIAL PRIMARY KEY,
    room_type VARCHAR(20) NOT NULL,
    seat_type VARCHAR(20) NOT NULL,
    amount INT NOT NULL CHECK (amount > 0),
    updated_by BIGINT REFERENCES users(id) ON DELETE SET NULL,
    updated_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE UNIQUE INDEX IF NOT EXISTS uk_pricing_base_matrix_room_seat
    ON pricing_base_matrix (room_type, seat_type);

INSERT INTO pricing_base_matrix (room_type, seat_type, amount) VALUES
    ('ROOM_2D', 'STANDARD', 90000),
    ('ROOM_2D', 'VIP', 110000),
    ('ROOM_2D', 'SWEETBOX', 125000),
    ('ROOM_3D', 'STANDARD', 110000),
    ('ROOM_3D', 'VIP', 130000),
    ('ROOM_3D', 'SWEETBOX', 145000),
    ('ROOM_IMAX', 'STANDARD', 120000),
    ('ROOM_IMAX', 'VIP', 140000),
    ('ROOM_IMAX', 'SWEETBOX', 155000)
ON CONFLICT (room_type, seat_type) DO NOTHING;

-- 4. Price breakdown snapshot per ticket.
ALTER TABLE tickets ADD COLUMN IF NOT EXISTS price_breakdown TEXT;

COMMIT;
