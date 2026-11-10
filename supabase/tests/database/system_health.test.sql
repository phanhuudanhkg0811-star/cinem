-- ====================================================================
-- Database Schema Integrity & Health Tests (pgTAP) - SAD v2.0
-- ====================================================================

BEGIN;
SELECT plan(12);

-- 1. Check Extensions
SELECT has_extension('uuid-ossp', 'Extension uuid-ossp should be installed');
SELECT has_extension('pg_trgm', 'Extension pg_trgm should be installed');

-- 2. Component 4.1: IdentityAccess
SELECT has_table('users', 'Table users should exist');

-- 3. Component 4.2: TheaterCatalog
SELECT has_table('movies', 'Table movies should exist');
SELECT has_table('screening_rooms', 'Table screening_rooms should exist');
SELECT has_table('physical_seats', 'Table physical_seats should exist');
SELECT has_table('showtimes', 'Table showtimes should exist');

-- 4. Component 4.3: TicketingReservation
SELECT has_table('booking_orders', 'Table booking_orders should exist');
SELECT has_table('tickets', 'Table tickets should exist');
SELECT has_table('payment_transactions', 'Table payment_transactions should exist');

-- 5. Component 4.4: PointOfSale
SELECT has_table('fnb_items', 'Table fnb_items should exist');
SELECT has_table('fnb_orders', 'Table fnb_orders should exist');

SELECT * FROM finish();
ROLLBACK;
