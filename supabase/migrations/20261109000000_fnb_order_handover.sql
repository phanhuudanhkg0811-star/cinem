-- UC16: F&B handover tracking (when an order was handed over) and history lookup indexes.
-- Idempotent: dev runs Hibernate ddl-auto=update before migrations.
ALTER TABLE fnb_orders ADD COLUMN IF NOT EXISTS fulfilled_at TIMESTAMPTZ;
CREATE INDEX IF NOT EXISTS idx_fnb_orders_status_created ON fnb_orders (fulfillment_status, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_fnb_orders_booking_order ON fnb_orders (booking_order_id);
