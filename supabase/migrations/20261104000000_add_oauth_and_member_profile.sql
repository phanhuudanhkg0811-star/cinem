-- ====================================================================
-- CINEM CINEMA TICKET BOOKING & THEATER MANAGEMENT SYSTEM
-- Migration: 20261104000000_add_oauth_and_member_profile.sql
-- Description: Adds OAuth2 (Google OpenID) support and cinema membership fields
-- ====================================================================

-- 1. Allow null password_hash for OAuth (Google OpenID) users
ALTER TABLE users 
    ALTER COLUMN password_hash DROP NOT NULL;

-- 2. Add OAuth provider and enhanced member profile attributes
ALTER TABLE users 
    ADD COLUMN IF NOT EXISTS auth_provider VARCHAR(30) NOT NULL DEFAULT 'LOCAL' 
        CHECK (auth_provider IN ('LOCAL', 'GOOGLE', 'FACEBOOK', 'APPLE')),
    ADD COLUMN IF NOT EXISTS provider_id VARCHAR(100),
    ADD COLUMN IF NOT EXISTS avatar_url VARCHAR(500),
    ADD COLUMN IF NOT EXISTS date_of_birth DATE,
    ADD COLUMN IF NOT EXISTS gender VARCHAR(10) 
        CHECK (gender IN ('MALE', 'FEMALE', 'OTHER')),
    ADD COLUMN IF NOT EXISTS preferred_cinema_id BIGINT;

-- 3. Performance indexes for provider lookups
CREATE INDEX IF NOT EXISTS idx_users_provider ON users(auth_provider, provider_id);
CREATE INDEX IF NOT EXISTS idx_users_phone ON users(phone_number);

