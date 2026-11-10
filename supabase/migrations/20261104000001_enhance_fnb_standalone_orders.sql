-- ====================================================================
-- CINEM CINEMA TICKET BOOKING & THEATER MANAGEMENT SYSTEM
-- Migration: 20261104000001_enhance_fnb_standalone_orders.sql
-- Description: Enhance F&B Orders for Standalone Online Ordering (Guest & Member)
-- ====================================================================

-- 1. Bo sung cac cot thong tin khach hang va giam gia vao bang fnb_orders
ALTER TABLE fnb_orders 
    ADD COLUMN IF NOT EXISTS user_id BIGINT REFERENCES users(id) ON DELETE SET NULL,
    ADD COLUMN IF NOT EXISTS guest_name VARCHAR(100),
    ADD COLUMN IF NOT EXISTS guest_phone VARCHAR(20),
    ADD COLUMN IF NOT EXISTS guest_email VARCHAR(255),
    ADD COLUMN IF NOT EXISTS discount_amount INT NOT NULL DEFAULT 0 CHECK (discount_amount >= 0),
    ADD COLUMN IF NOT EXISTS coupon_code VARCHAR(50);

-- 2. Cap nhat check constraint payment_method de ho tro MoMo va thanh toan online
ALTER TABLE fnb_orders DROP CONSTRAINT IF EXISTS fnb_orders_payment_method_check;
ALTER TABLE fnb_orders ADD CONSTRAINT fnb_orders_payment_method_check 
    CHECK (payment_method IN ('CASH', 'CARD', 'INTEGRATED_ONLINE', 'MOMO', 'VNPAY', 'VIETQR'));

-- 3. Tao bang coupons de quan ly ma giam gia
CREATE TABLE IF NOT EXISTS coupons (
    id BIGSERIAL PRIMARY KEY,
    code VARCHAR(50) NOT NULL UNIQUE,
    description VARCHAR(255),
    discount_type VARCHAR(20) NOT NULL CHECK (discount_type IN ('FIXED_AMOUNT', 'PERCENTAGE')),
    discount_value INT NOT NULL CHECK (discount_value > 0),
    min_order_amount INT NOT NULL DEFAULT 0 CHECK (min_order_amount >= 0),
    max_discount_amount INT CHECK (max_discount_amount >= 0),
    is_active BOOLEAN NOT NULL DEFAULT TRUE,
    expires_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
);
