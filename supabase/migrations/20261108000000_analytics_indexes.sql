-- UC18: indexes supporting admin revenue dashboard / occupancy aggregations
BEGIN;

CREATE INDEX IF NOT EXISTS idx_booking_orders_created_at ON booking_orders (created_at);
CREATE INDEX IF NOT EXISTS idx_showtimes_start_time ON showtimes (start_time);
CREATE INDEX IF NOT EXISTS idx_tickets_showtime_status ON tickets (showtime_id, status);
CREATE INDEX IF NOT EXISTS idx_fnb_orders_created_at ON fnb_orders (created_at);

COMMIT;
