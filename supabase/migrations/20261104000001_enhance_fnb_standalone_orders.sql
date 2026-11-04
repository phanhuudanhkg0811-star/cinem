-- CINEM CINEMA TICKET BOOKING & THEATER MANAGEMENT SYSTEM
-- Migration: Enhance F&B Orders for Standalone Online Ordering (Guest & Member)
-- Version: 20261104000001

-- 1. Bổ sung các cột thông tin khách hàng và giảm giá vào bảng fnb_orders
ALTER TABLE fnb_orders 
    ADD COLUMN IF NOT EXISTS user_id BIGINT REFERENCES users(id) ON DELETE SET NULL,
    ADD COLUMN IF NOT EXISTS guest_name VARCHAR(100),
    ADD COLUMN IF NOT EXISTS guest_phone VARCHAR(20),
    ADD COLUMN IF NOT EXISTS guest_email VARCHAR(255),
    ADD COLUMN IF NOT EXISTS discount_amount INT NOT NULL DEFAULT 0 CHECK (discount_amount >= 0),
    ADD COLUMN IF NOT EXISTS coupon_code VARCHAR(50);

-- 2. Cập nhật check constraint payment_method để hỗ trợ MoMo và thanh toán online
ALTER TABLE fnb_orders DROP CONSTRAINT IF EXISTS fnb_orders_payment_method_check;
ALTER TABLE fnb_orders ADD CONSTRAINT fnb_orders_payment_method_check 
    CHECK (payment_method IN ('CASH', 'CARD', 'INTEGRATED_ONLINE', 'MOMO', 'VNPAY', 'VIETQR'));

-- 3. Tạo bảng coupons để quản lý mã giảm giá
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

-- 4. Seed dữ liệu mẫu cho fnb_items nếu bảng còn trống
INSERT INTO fnb_items (item_name, item_type, unit_price, stock_quantity, is_available, image_url)
VALUES 
    ('Solo Combo (1 Bắp + 1 Nước)', 'COMBO', 65000, 500, TRUE, 'https://images.unsplash.com/photo-1572177191856-3cde618dee1f?w=400&q=80'),
    ('Couple Combo (1 Bắp Lớn + 2 Nước)', 'COMBO', 95000, 500, TRUE, 'https://images.unsplash.com/photo-1585647347483-22b66260dfff?w=400&q=80'),
    ('Family Party Pack (2 Bắp Lớn + 4 Nước + 1 Snack)', 'COMBO', 185000, 300, TRUE, 'https://images.unsplash.com/photo-1512058564366-18510be2db19?w=400&q=80'),
    ('Bắp Rang Bơ Phô Mai Thượng Hạng', 'POPCORN', 55000, 1000, TRUE, 'https://images.unsplash.com/photo-1578849278619-e73505e9610f?w=400&q=80'),
    ('Bắp Rang Bơ Caramel Ngọt Ngào', 'POPCORN', 55000, 1000, TRUE, 'https://images.unsplash.com/photo-1578849278619-e73505e9610f?w=400&q=80'),
    ('Nước Ngọt Coca-Cola Tươi 32oz', 'DRINK', 35000, 2000, TRUE, 'https://images.unsplash.com/photo-1622483767028-3f66f32aef97?w=400&q=80'),
    ('Nước Ngọt Sprite Chanh Tươi 32oz', 'DRINK', 35000, 2000, TRUE, 'https://images.unsplash.com/photo-1625772299848-391b6a87d7b3?w=400&q=80')
ON CONFLICT DO NOTHING;

-- 5. Seed các mã giảm giá mẫu
INSERT INTO coupons (code, description, discount_type, discount_value, min_order_amount, max_discount_amount, is_active, expires_at)
VALUES 
    ('CINEM20', 'Giảm trực tiếp 20.000đ cho đơn hàng từ 60.000đ', 'FIXED_AMOUNT', 20000, 60000, 20000, TRUE, NOW() + INTERVAL '30 days'),
    ('POPCORN10', 'Giảm 10% tối đa 30.000đ cho đơn bắp nước', 'PERCENTAGE', 10, 50000, 30000, TRUE, NOW() + INTERVAL '30 days'),
    ('MOMOFNB', 'Ưu đãi thanh toán MoMo giảm 15.000đ', 'FIXED_AMOUNT', 15000, 50000, 15000, TRUE, NOW() + INTERVAL '60 days')
ON CONFLICT (code) DO NOTHING;

