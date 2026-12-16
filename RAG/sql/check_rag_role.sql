-- Run as cinem_rag: proves the bot can read what it needs and change nothing
-- else. Every change is rolled back. Used by `make rag-db-check`.

\set ON_ERROR_STOP on
BEGIN;

DO $$
DECLARE
    allowed text[] := ARRAY[
        'SELECT count(*) FROM movies',
        'SELECT count(*) FROM movie_reviews',
        'SELECT count(*) FROM showtimes',
        'SELECT count(*) FROM pricing_base_matrix',
        'UPDATE knowledge_embeddings SET chunk_index = chunk_index WHERE false'
    ];
    blocked text[] := ARRAY[
        'UPDATE movies SET title = title',
        'DELETE FROM movie_reviews',
        'INSERT INTO genres (name) VALUES (''rag-probe'')',
        'UPDATE pricing_base_matrix SET amount = 0',
        'DELETE FROM showtimes',
        'SELECT count(*) FROM users',
        'SELECT count(*) FROM booking_orders',
        'SELECT count(*) FROM payment_transactions',
        'SELECT count(*) FROM bot_chat_messages',
        'TRUNCATE movies',
        'DROP TABLE movies',
        'ALTER TABLE movies ADD COLUMN rag_probe int',
        'CREATE TABLE rag_probe (id int)'
    ];
    stmt text;
BEGIN
    FOREACH stmt IN ARRAY allowed LOOP
        EXECUTE stmt;
        RAISE NOTICE 'allowed: %', stmt;
    END LOOP;
    FOREACH stmt IN ARRAY blocked LOOP
        BEGIN
            EXECUTE stmt;
            RAISE EXCEPTION 'cinem_rag should not be able to run: %', stmt;
        EXCEPTION WHEN insufficient_privilege THEN
            RAISE NOTICE 'blocked: %', stmt;
        END;
    END LOOP;
END $$;

ROLLBACK;
\echo 'OK: cinem_rag reads the bot data and cannot change the database'
