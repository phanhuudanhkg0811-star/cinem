#!/bin/sh
# Start the CinemBot RAG server. On a fresh database (no vectors yet) the data
# is ingested first so the bot works right after `docker compose up`.
set -e

if [ "${RAG_AUTO_INGEST:-true}" = "true" ]; then
    python - <<'PY' || echo "RAG auto-ingest skipped: database not ready or ingest failed (run: make rag-ingest)"
from RAG.pipeline import RAGPipeline

pipeline = RAGPipeline()
try:
    count = pipeline.chunk_count()
except Exception:
    count = 0
if count == 0:
    print("No RAG vectors yet: ingesting movies, reviews, knowledge and pricing ...", flush=True)
    print(pipeline.refresh_index(wait=True), flush=True)
else:
    print(f"RAG index ready: {count} chunks", flush=True)
PY
fi

exec python -m RAG serve --host 0.0.0.0 --port "${RAG_PORT:-8001}"
