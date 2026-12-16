-- Least-privilege database account for CinemBot (RAG).
--
-- The bot only reads the business data it answers from. The one table it
-- may change is its own search index, knowledge_embeddings. It cannot change
-- movies, bookings, payments, users or any other data, and it cannot create,
-- alter or drop tables.
--
-- Safe to run again: it resets the account to exactly these rights.
-- Run as the database owner:
--   psql -v rag_password='...' -f RAG/sql/rag_db_role.sql

\set ON_ERROR_STOP on

SELECT 'CREATE ROLE cinem_rag'
WHERE NOT EXISTS (SELECT FROM pg_roles WHERE rolname = 'cinem_rag') \gexec

ALTER ROLE cinem_rag WITH
    LOGIN NOSUPERUSER NOCREATEDB NOCREATEROLE NOREPLICATION NOBYPASSRLS NOINHERIT
    CONNECTION LIMIT 20
    PASSWORD :'rag_password';

-- A runaway query from the bot is stopped instead of holding the database.
ALTER ROLE cinem_rag SET statement_timeout = '30s';
ALTER ROLE cinem_rag SET idle_in_transaction_session_timeout = '60s';

-- Start from nothing, then grant only what the bot uses.
REVOKE ALL ON ALL TABLES IN SCHEMA public FROM cinem_rag;
REVOKE ALL ON ALL SEQUENCES IN SCHEMA public FROM cinem_rag;
REVOKE CREATE ON SCHEMA public FROM cinem_rag;

SELECT format('GRANT CONNECT ON DATABASE %I TO cinem_rag', current_database()) \gexec
GRANT USAGE ON SCHEMA public TO cinem_rag;

-- Read only: what the bot answers from.
GRANT SELECT ON
    movies,
    movie_genres,
    genres,
    movie_reviews,
    knowledge_documents,
    pricing_base_matrix,
    pricing_rules,
    showtimes,
    screening_rooms
TO cinem_rag;

-- Read and write: the bot's own search index, rebuilt by ingest.
GRANT SELECT, INSERT, UPDATE, DELETE ON knowledge_embeddings TO cinem_rag;
GRANT USAGE ON SEQUENCE knowledge_embeddings_id_seq TO cinem_rag;
