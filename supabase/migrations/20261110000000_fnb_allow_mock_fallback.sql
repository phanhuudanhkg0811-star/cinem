-- ====================================================================
-- CINEM CINEMA TICKET BOOKING & THEATER MANAGEMENT SYSTEM
-- Migration: 20261110000000_fnb_allow_mock_fallback.sql
-- Description: Allow MOCK_FALLBACK in fnb_orders.payment_method check constraint for Sandbox testing
-- ====================================================================

ALTER TABLE fnb_orders DROP CONSTRAINT IF EXISTS fnb_orders_payment_method_check;
ALTER TABLE fnb_orders ADD CONSTRAINT fnb_orders_payment_method_check 
    CHECK (payment_method IN ('CASH', 'CARD', 'INTEGRATED_ONLINE', 'MOMO', 'VNPAY', 'VIETQR', 'MOCK_FALLBACK'));

