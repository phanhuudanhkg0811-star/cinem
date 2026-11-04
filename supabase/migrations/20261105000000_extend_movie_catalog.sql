-- ====================================================================
-- CINEM CINEMA TICKET BOOKING & THEATER MANAGEMENT SYSTEM
-- Migration: 20261105000000_extend_movie_catalog.sql
-- Description: Extends movies for UC02/UC11 (extra metadata, formats)
--              and adds accent-insensitive title search.
-- ====================================================================

-- 1. Extra movie metadata
ALTER TABLE movies
    ADD COLUMN IF NOT EXISTS director VARCHAR(255),
    ADD COLUMN IF NOT EXISTS cast_members TEXT,
    ADD COLUMN IF NOT EXISTS language VARCHAR(50),
    ADD COLUMN IF NOT EXISTS subtitle VARCHAR(50),
    ADD COLUMN IF NOT EXISTS backdrop_url VARCHAR(500),
    ADD COLUMN IF NOT EXISTS created_by BIGINT REFERENCES users(id) ON DELETE SET NULL;

-- 2. Formats supported per movie
CREATE TABLE IF NOT EXISTS movie_formats (
    movie_id BIGINT NOT NULL REFERENCES movies(id) ON DELETE CASCADE,
    format VARCHAR(10) NOT NULL CHECK (format IN ('2D', '3D', 'IMAX')),
    PRIMARY KEY (movie_id, format)
);

INSERT INTO movie_formats (movie_id, format)
SELECT id, '2D' FROM movies
ON CONFLICT DO NOTHING;

-- 3. Accent-insensitive search support
CREATE EXTENSION IF NOT EXISTS unaccent;

CREATE OR REPLACE FUNCTION immutable_unaccent(text)
RETURNS text
LANGUAGE sql
IMMUTABLE
PARALLEL SAFE
STRICT
AS $$ SELECT public.unaccent('public.unaccent', $1) $$;

CREATE INDEX IF NOT EXISTS idx_movies_title_unaccent_trgm
    ON movies USING gin (immutable_unaccent(lower(title)) gin_trgm_ops);
