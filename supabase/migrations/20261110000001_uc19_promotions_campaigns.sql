-- ====================================================================
-- CINEM CINEMA TICKET BOOKING & THEATER MANAGEMENT SYSTEM
-- Migration: 20261110000001_uc19_promotions_campaigns.sql
-- Description: Extend coupons table for UC19 Manage Promotions & Discounts
--              and store applied coupon code on booking_orders.
-- ====================================================================

-- 1. Extend coupons for promotion campaign lifecycle, quota & channel control
ALTER TABLE coupons
    ADD COLUMN IF NOT EXISTS user_id BIGINT REFERENCES users(id) ON DELETE SET NULL,
    ADD COLUMN IF NOT EXISTS campaign_name VARCHAR(150),
    ADD COLUMN IF NOT EXISTS starts_at TIMESTAMPTZ,
    ADD COLUMN IF NOT EXISTS usage_limit INT CHECK (usage_limit IS NULL OR usage_limit > 0),
    ADD COLUMN IF NOT EXISTS used_count INT NOT NULL DEFAULT 0 CHECK (used_count >= 0),
    ADD COLUMN IF NOT EXISTS applicable_channels VARCHAR(100) NOT NULL DEFAULT 'ALL',
    ADD COLUMN IF NOT EXISTS status VARCHAR(20) NOT NULL DEFAULT 'ACTIVE',
    ADD COLUMN IF NOT EXISTS deactivation_reason VARCHAR(500),
    ADD COLUMN IF NOT EXISTS deactivated_at TIMESTAMPTZ,
    ADD COLUMN IF NOT EXISTS deactivated_by BIGINT REFERENCES users(id) ON DELETE SET NULL,
    ADD COLUMN IF NOT EXISTS updated_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP;

ALTER TABLE coupons DROP CONSTRAINT IF EXISTS coupons_status_check;
ALTER TABLE coupons ADD CONSTRAINT coupons_status_check
    CHECK (status IN ('ACTIVE', 'SCHEDULED', 'EXHAUSTED', 'EXPIRED', 'DEACTIVATED'));

UPDATE coupons
SET campaign_name = COALESCE(campaign_name, code),
    status = CASE WHEN is_active = FALSE THEN 'DEACTIVATED' ELSE 'ACTIVE' END
WHERE campaign_name IS NULL;

CREATE INDEX IF NOT EXISTS idx_coupons_campaign_status ON coupons(user_id, status);

-- 2. Track applied coupon code on booking_orders for audit and failed-payment quota rollback
ALTER TABLE booking_orders
    ADD COLUMN IF NOT EXISTS coupon_code VARCHAR(50);

