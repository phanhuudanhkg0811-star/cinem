-- ====================================================================
-- B015: fnb_orders.fulfillment_status accepts CANCELLED (pgTAP)
-- ====================================================================

BEGIN;
SELECT plan(3);

INSERT INTO fnb_orders (pos_receipt_code, total_amount, payment_method)
VALUES ('FNB-B015TEST', 50000, 'VNPAY');

SELECT lives_ok(
    $$UPDATE fnb_orders SET fulfillment_status = 'CANCELLED' WHERE pos_receipt_code = 'FNB-B015TEST'$$,
    'A bundled F&B order can be cancelled'
);
SELECT lives_ok(
    $$UPDATE fnb_orders SET fulfillment_status = 'FULFILLED' WHERE pos_receipt_code = 'FNB-B015TEST'$$,
    'FULFILLED is still accepted'
);
SELECT throws_ok(
    $$UPDATE fnb_orders SET fulfillment_status = 'LOST' WHERE pos_receipt_code = 'FNB-B015TEST'$$,
    '23514',
    NULL,
    'Unknown statuses are still rejected'
);

SELECT * FROM finish();
ROLLBACK;
