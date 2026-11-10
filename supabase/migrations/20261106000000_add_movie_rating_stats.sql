-- ====================================================================
-- CINEM CINEMA TICKET BOOKING & THEATER MANAGEMENT SYSTEM
-- Migration: 20261106000000_add_movie_rating_stats.sql
-- Description: Adds rating_average and review_count to movies for UC09
--              and backfills existing statistics from movie_reviews.
-- ====================================================================

-- 1. Add stats columns to movies table
ALTER TABLE movies
    ADD COLUMN IF NOT EXISTS rating_average NUMERIC(3, 2) DEFAULT 0.0,
    ADD COLUMN IF NOT EXISTS review_count INT DEFAULT 0;

-- 2. Backfill existing rating stats from movie_reviews
UPDATE movies m
SET rating_average = COALESCE(sub.avg_rating, 0.0),
    review_count = COALESCE(sub.total_reviews, 0)
FROM (
    SELECT movie_id,
           ROUND(AVG(rating_stars)::numeric, 2) AS avg_rating,
           COUNT(*)::int AS total_reviews
    FROM movie_reviews
    GROUP BY movie_id
) sub
WHERE m.id = sub.movie_id;

-- 3. Create index for fast sorting by rating_average
CREATE INDEX IF NOT EXISTS idx_movies_rating_average ON movies(rating_average DESC);

