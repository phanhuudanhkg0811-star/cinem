-- ====================================================================
-- Database Schema Integrity & Health Tests (pgTAP)
-- ====================================================================

BEGIN;
SELECT plan(10);

-- 1. Check Extensions
SELECT has_extension('uuid-ossp', 'Extension uuid-ossp should be installed');
SELECT has_extension('pg_trgm', 'Extension pg_trgm should be installed');

-- 2. Check Core Security Tables
SELECT has_table('roles', 'Table roles should exist');
SELECT has_table('users', 'Table users should exist');

-- 3. Check Movie & Auditorium Tables
SELECT has_table('movies', 'Table movies should exist');
SELECT has_table('auditoriums', 'Table auditoriums should exist');
SELECT has_table('seats', 'Table seats should exist');
SELECT has_table('showtimes', 'Table showtimes should exist');

-- 4. Check Booking & Ticket Tables
SELECT has_table('bookings', 'Table bookings should exist');
SELECT has_table('tickets', 'Table tickets should exist');

SELECT * FROM finish();
ROLLBACK;
