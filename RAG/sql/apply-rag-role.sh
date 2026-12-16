#!/bin/sh
# Create or reset the CinemBot database account (see rag_db_role.sql).
# Runs once before the rag service starts, on new and existing databases.
# Needs PGHOST, PGUSER, PGPASSWORD, PGDATABASE (the owner) and RAG_DB_PASSWORD.
set -e

if [ -z "$RAG_DB_PASSWORD" ]; then
    echo "RAG_DB_PASSWORD is empty: set it in .env" >&2
    exit 1
fi

# A new database runs its migrations first; wait for the tables to exist.
tries=0
until [ "$(psql -tAc "SELECT to_regclass('public.knowledge_embeddings') IS NOT NULL" 2>/dev/null)" = "t" ]; do
    tries=$((tries + 1))
    if [ "$tries" -ge 90 ]; then
        echo "Database tables are not ready after 3 minutes" >&2
        exit 1
    fi
    sleep 2
done

psql -q -v rag_password="$RAG_DB_PASSWORD" -f "$(dirname "$0")/rag_db_role.sql"
echo "CinemBot database account cinem_rag is ready (read-only, except its own index)"
