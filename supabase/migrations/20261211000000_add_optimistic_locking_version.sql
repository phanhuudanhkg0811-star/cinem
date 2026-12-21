-- Add optimistic locking version columns to F&B inventory and coupon campaigns (Plan 05 / B007)
ALTER TABLE fnb_items
    ADD COLUMN IF NOT EXISTS version BIGINT NOT NULL DEFAULT 0;

ALTER TABLE coupons
    ADD COLUMN IF NOT EXISTS version BIGINT NOT NULL DEFAULT 0;
