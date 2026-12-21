-- B015: cancelling a booking with bundled F&B sets fnb_orders.fulfillment_status = 'CANCELLED'
-- (BookingServiceImpl), but the initial CHECK only allowed PENDING and FULFILLED, so the
-- cancel/expiry transaction failed. Allow CANCELLED.

ALTER TABLE fnb_orders DROP CONSTRAINT IF EXISTS fnb_orders_fulfillment_status_check;
ALTER TABLE fnb_orders ADD CONSTRAINT fnb_orders_fulfillment_status_check
    CHECK (fulfillment_status IN ('PENDING', 'FULFILLED', 'CANCELLED'));
