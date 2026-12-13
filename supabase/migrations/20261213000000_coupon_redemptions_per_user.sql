-- Enforce single redemption per user per coupon across Web Booking and F&B orders
-- and backfill historical redemptions from existing non-cancelled/non-failed orders.

CREATE TABLE IF NOT EXISTS coupon_redemptions (
    id BIGSERIAL PRIMARY KEY,
    coupon_id BIGINT NOT NULL REFERENCES coupons(id) ON DELETE CASCADE,
    user_id BIGINT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    order_type VARCHAR(20) NOT NULL CHECK (order_type IN ('BOOKING', 'FNB')),
    order_code VARCHAR(100) NOT NULL,
    created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW(),
    CONSTRAINT uq_coupon_redemptions_coupon_user UNIQUE (coupon_id, user_id)
);

CREATE INDEX IF NOT EXISTS idx_coupon_redemptions_user_id ON coupon_redemptions(user_id);
CREATE INDEX IF NOT EXISTS idx_coupon_redemptions_order_code ON coupon_redemptions(order_code);

-- Backfill existing booking orders that used a coupon with a logged-in user
INSERT INTO coupon_redemptions (coupon_id, user_id, order_type, order_code, created_at)
SELECT
    c.id,
    bo.user_id,
    'BOOKING',
    bo.order_code,
    COALESCE(bo.created_at, NOW())
FROM booking_orders bo
JOIN coupons c ON UPPER(c.code) = UPPER(bo.coupon_code)
WHERE bo.user_id IS NOT NULL
  AND bo.coupon_code IS NOT NULL
  AND TRIM(bo.coupon_code) <> ''
  AND UPPER(COALESCE(bo.status, '')) NOT IN ('PAYMENT_FAILED', 'CANCELLED')
ORDER BY bo.created_at ASC NULLS LAST
ON CONFLICT (coupon_id, user_id) DO NOTHING;

-- Backfill existing standalone F&B orders that used a coupon with a logged-in user
INSERT INTO coupon_redemptions (coupon_id, user_id, order_type, order_code, created_at)
SELECT
    c.id,
    fo.user_id,
    'FNB',
    fo.pos_receipt_code,
    COALESCE(fo.created_at, NOW())
FROM fnb_orders fo
JOIN coupons c ON UPPER(c.code) = UPPER(fo.coupon_code)
WHERE fo.user_id IS NOT NULL
  AND fo.coupon_code IS NOT NULL
  AND TRIM(fo.coupon_code) <> ''
  AND UPPER(COALESCE(fo.fulfillment_status, '')) <> 'CANCELLED'
ORDER BY fo.created_at ASC NULLS LAST
ON CONFLICT (coupon_id, user_id) DO NOTHING;
