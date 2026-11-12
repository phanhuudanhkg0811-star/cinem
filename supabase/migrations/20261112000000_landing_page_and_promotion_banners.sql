-- ====================================================================
-- CINEM CINEMA TICKET BOOKING & THEATER MANAGEMENT SYSTEM
-- Migration: 20261112000000_landing_page_and_promotion_banners.sql
-- Description: Add banner_url, is_featured_hero, and display_order to coupons
--              and create landing_hero_slides table for customizable hero slides.
-- ====================================================================

-- 1. Extend coupons table with banner image and hero showcase flags
ALTER TABLE coupons
    ADD COLUMN IF NOT EXISTS banner_url VARCHAR(500),
    ADD COLUMN IF NOT EXISTS is_featured_hero BOOLEAN NOT NULL DEFAULT FALSE,
    ADD COLUMN IF NOT EXISTS display_order INT NOT NULL DEFAULT 0;

CREATE INDEX IF NOT EXISTS idx_coupons_landing ON coupons(status, is_active, display_order);

-- 2. Create landing_hero_slides table
CREATE TABLE IF NOT EXISTS landing_hero_slides (
    id BIGSERIAL PRIMARY KEY,
    kind VARCHAR(100),
    slide_type VARCHAR(20) NOT NULL CHECK (slide_type IN ('MOVIE', 'PROMOTION', 'CUSTOM')),
    movie_id BIGINT REFERENCES movies(id) ON DELETE SET NULL,
    coupon_id BIGINT REFERENCES coupons(id) ON DELETE SET NULL,
    custom_title VARCHAR(200),
    custom_subtitle VARCHAR(200),
    custom_description TEXT,
    custom_image_url VARCHAR(500),
    custom_cta_label VARCHAR(100),
    custom_cta_url VARCHAR(255),
    display_order INT NOT NULL DEFAULT 0,
    is_active BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_landing_hero_slides_active_order ON landing_hero_slides(is_active, display_order);
