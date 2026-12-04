-- ====================================================================
-- CINEM CINEMA TICKET BOOKING & THEATER MANAGEMENT SYSTEM
-- Migration: 20261203000000_rag_pgvector_384.sql
-- Description: Recreate the RAG embedding store with pgvector(384).
--              Existing embeddings are intentionally discarded because
--              vectors from the previous 768-dimensional/fallback schema
--              are incompatible with multilingual-e5-small.
-- ====================================================================

BEGIN;

-- Fail explicitly when the database image does not include pgvector.
-- Do not wrap this in an exception handler: the RAG schema must not fall
-- back to a text column that cannot support vector similarity search.
CREATE EXTENSION IF NOT EXISTS vector;

-- The previous table was either vector(768) or a text fallback. Its rows
-- must be regenerated with the configured 384-dimensional model. Refuse
-- to drop non-empty data implicitly; take a backup and handle that data
-- explicitly before applying this migration.
DO $$
DECLARE
    existing_rows BIGINT;
BEGIN
    IF to_regclass('knowledge_embeddings') IS NOT NULL THEN
        SELECT COUNT(*)
          INTO existing_rows
          FROM knowledge_embeddings;

        IF existing_rows > 0 THEN
            RAISE EXCEPTION
                'knowledge_embeddings contains % rows; back up and clear the old embeddings before applying the 384-dimensional migration',
                existing_rows;
        END IF;
    END IF;
END $$;

DROP TABLE IF EXISTS knowledge_embeddings;

CREATE TABLE knowledge_embeddings (
    id              BIGSERIAL PRIMARY KEY,
    source_type     VARCHAR(20)  NOT NULL
                    CHECK (source_type IN ('MOVIE', 'REVIEW', 'KNOWLEDGE', 'PRICING', 'FILE')),
    source          VARCHAR(255) NOT NULL,
    chunk_index     INTEGER      NOT NULL CHECK (chunk_index >= 0),
    chunk_start     INTEGER      NOT NULL CHECK (chunk_start >= 0),
    chunk_end       INTEGER      NOT NULL CHECK (chunk_end >= chunk_start),
    chunk_content   TEXT         NOT NULL,
    content_hash    CHAR(64)     NOT NULL,
    embedding       vector(384)  NOT NULL,
    embedding_model VARCHAR(100) NOT NULL,
    created_at      TIMESTAMPTZ  NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT uk_knowledge_embeddings_chunk UNIQUE (source, chunk_index)
);

CREATE INDEX idx_knowledge_embeddings_hnsw
    ON knowledge_embeddings USING hnsw (embedding vector_cosine_ops);

CREATE INDEX idx_knowledge_embeddings_source_type
    ON knowledge_embeddings (source_type);

CREATE INDEX idx_knowledge_embeddings_model
    ON knowledge_embeddings (embedding_model);

COMMIT;
