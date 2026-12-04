"""PostgreSQL/pgvector storage for RAG chunks and embeddings."""

import hashlib
import math
from dataclasses import dataclass
from typing import Callable

from . import config
from .database import _connection_settings
from .documents import Chunk
from .embeddings import Vector

PGVECTOR_DIMENSIONS = 384


@dataclass(frozen=True)
class SearchHit:
    chunk: Chunk
    score: float
    source_type: str = ""

    # Keep the existing nested Chunk API available while exposing the flat
    # retrieval contract to callers.
    @property
    def source(self) -> str:
        return self.chunk.source

    @property
    def chunk_index(self) -> int:
        return self.chunk.chunk_index

    @property
    def chunk_start(self) -> int:
        return self.chunk.start

    @property
    def chunk_end(self) -> int:
        return self.chunk.end

    @property
    def text(self) -> str:
        return self.chunk.text

    @property
    def chunk_id(self) -> str:
        return self.chunk.id


SOURCE_TYPE_PREFIXES = (
    ("database:movies/", "MOVIE"),
    ("database:movie_reviews/", "REVIEW"),
    ("database:knowledge_documents/", "KNOWLEDGE"),
    ("database:pricing_base_matrix/", "PRICING"),
    ("database:pricing_rules/", "PRICING"),
)


def source_type_for_source(source: str) -> str:
    """Map a stable document source to the database source_type contract."""
    for prefix, source_type in SOURCE_TYPE_PREFIXES:
        if source.startswith(prefix):
            return source_type
    return "FILE"


def content_hash(model: str, text: str) -> str:
    """Return a model-aware hash so changing the model invalidates a chunk."""
    payload = f"{model}\0{text}".encode("utf-8")
    return hashlib.sha256(payload).hexdigest()


def _vector_values(vector: Vector | list[float] | tuple[float, ...]) -> list[float]:
    """Convert the current sparse-key representation to ordered pgvector values."""
    if isinstance(vector, dict):
        try:
            keys = sorted(vector, key=lambda key: int(key))
        except (TypeError, ValueError) as exc:
            raise ValueError("Vector phải có các khóa số liên tiếp.") from exc
        if [int(key) for key in keys] != list(range(len(keys))):
            raise ValueError("Vector phải có các khóa số liên tiếp.")
        values = [float(vector[key]) for key in keys]
    else:
        values = [float(value) for value in vector]
    if len(values) != PGVECTOR_DIMENSIONS:
        raise ValueError(
            f"Embedding phải có đúng {PGVECTOR_DIMENSIONS} chiều; nhận được {len(values)}."
        )
    if any(not math.isfinite(value) for value in values):
        raise ValueError("Embedding chứa giá trị không hữu hạn.")
    norm = math.sqrt(sum(value * value for value in values))
    if not math.isclose(norm, 1.0, rel_tol=1e-3, abs_tol=1e-3):
        raise ValueError("Embedding phải được chuẩn hóa L2 trước khi lưu.")
    return values


def vector_literal(vector: Vector | list[float] | tuple[float, ...]) -> str:
    """Serialize a validated vector as a parameterized pgvector literal."""
    values = _vector_values(vector)
    return "[" + ",".join(format(value, ".17g") for value in values) + "]"


def _connect_postgres():
    try:
        import psycopg
        from psycopg.rows import dict_row
    except ImportError as exc:
        raise ValueError(
            "Kết nối PostgreSQL cần cài: python -m pip install -r RAG/requirements.txt"
        ) from exc

    settings = _connection_settings()
    try:
        if "conninfo" in settings:
            return psycopg.connect(settings["conninfo"], connect_timeout=10,
                                   application_name="cinem-rag", row_factory=dict_row)
        return psycopg.connect(**settings, row_factory=dict_row)
    except psycopg.Error as exc:
        raise ValueError(f"Không kết nối được PostgreSQL cho RAG: {exc}") from exc


class PgVectorStore:
    """Store chunks and normalized embeddings in PostgreSQL with pgvector."""

    dimensions = PGVECTOR_DIMENSIONS

    def __init__(self, connect_factory: Callable | None = None):
        self._connect_factory = connect_factory or _connect_postgres

    def _connect(self):
        try:
            return self._connect_factory()
        except ValueError:
            raise
        except Exception as exc:
            raise ValueError(
                "Không kết nối được PostgreSQL cho RAG. Hãy kiểm tra "
                "RAG_DATABASE_URL hoặc POSTGRES_* và trạng thái database."
            ) from exc

    @staticmethod
    def _existing_rows(cursor) -> dict[tuple[str, int], dict]:
        cursor.execute(
            """
            SELECT source, chunk_index, source_type, chunk_start, chunk_end,
                   content_hash
            FROM knowledge_embeddings
            """
        )
        return {
            (row["source"], row["chunk_index"]): row
            for row in cursor.fetchall()
        }

    @staticmethod
    def _row_from_chunk(chunk: Chunk, model: str, vector: Vector | None = None) -> dict:
        row = {
            "source_type": source_type_for_source(chunk.source),
            "source": chunk.source,
            "chunk_index": chunk.chunk_index,
            "chunk_start": chunk.start,
            "chunk_end": chunk.end,
            "chunk_content": chunk.text,
            "content_hash": content_hash(model, chunk.text),
            "embedding_model": model,
        }
        if vector is not None:
            row["embedding"] = vector_literal(vector)
        return row

    @staticmethod
    def _is_unchanged(old_row: dict | None, row: dict) -> bool:
        return (
            old_row is not None
            and old_row["content_hash"] == row["content_hash"]
            and old_row.get("source_type", row["source_type"]) == row["source_type"]
            and old_row.get("chunk_start", row["chunk_start"]) == row["chunk_start"]
            and old_row.get("chunk_end", row["chunk_end"]) == row["chunk_end"]
        )

    @staticmethod
    def _apply_rows(connection, cursor, rows: list[dict], existing: dict) -> dict:
        desired_keys = {(row["source"], row["chunk_index"]) for row in rows}
        new_chunks = updated_chunks = unchanged_chunks = 0

        for row in rows:
            key = (row["source"], row["chunk_index"])
            old_row = existing.get(key)
            if PgVectorStore._is_unchanged(old_row, row):
                unchanged_chunks += 1
                continue
            cursor.execute(
                """
                INSERT INTO knowledge_embeddings
                    (source_type, source, chunk_index, chunk_start, chunk_end,
                     chunk_content, content_hash, embedding, embedding_model)
                VALUES (%s, %s, %s, %s, %s, %s, %s, %s::vector, %s)
                ON CONFLICT (source, chunk_index) DO UPDATE SET
                    source_type = EXCLUDED.source_type,
                    chunk_start = EXCLUDED.chunk_start,
                    chunk_end = EXCLUDED.chunk_end,
                    chunk_content = EXCLUDED.chunk_content,
                    content_hash = EXCLUDED.content_hash,
                    embedding = EXCLUDED.embedding,
                    embedding_model = EXCLUDED.embedding_model
                """,
                (row["source_type"], row["source"], row["chunk_index"],
                 row["chunk_start"], row["chunk_end"], row["chunk_content"],
                 row["content_hash"], row["embedding"], row["embedding_model"]),
            )
            if old_row is None:
                new_chunks += 1
            else:
                updated_chunks += 1

        stale = set(existing) - desired_keys
        for source, chunk_index in stale:
            cursor.execute(
                "DELETE FROM knowledge_embeddings "
                "WHERE source = %s AND chunk_index = %s",
                (source, chunk_index),
            )
        connection.commit()
        return {
            "new_chunks": new_chunks,
            "unchanged_chunks": unchanged_chunks,
            "updated_chunks": updated_chunks,
            "deleted_chunks": len(stale),
        }

    @staticmethod
    def _validate_embedding_state(embedding: dict) -> str:
        if not isinstance(embedding, dict):
            raise ValueError("Thiếu trạng thái embedding.")
        model = embedding.get("model")
        dimensions = embedding.get("dimensions")
        if not isinstance(model, str) or not model.strip():
            raise ValueError("Thiếu tên embedding model.")
        if dimensions != PGVECTOR_DIMENSIONS:
            raise ValueError(
                f"PgVectorStore yêu cầu embedding {PGVECTOR_DIMENSIONS} chiều; "
                f"model hiện tại khai báo {dimensions}."
            )
        if (embedding.get("query_prompt") != "query: " or
                embedding.get("document_prompt") != "passage: "):
            raise ValueError("Embedding E5 phải dùng prompt 'query: ' và 'passage: '.")
        return model

    def sync(self, chunks: list[Chunk], vectors: list[Vector], embedding: dict) -> dict:
        """Upsert a complete snapshot and remove chunks absent from that snapshot."""
        model = self._validate_embedding_state(embedding)
        if len(chunks) != len(vectors):
            raise ValueError("Số chunk và số embedding phải bằng nhau.")

        rows = [self._row_from_chunk(chunk, model, vector)
                for chunk, vector in zip(chunks, vectors)]

        connection = self._connect()
        try:
            cursor = connection.cursor()
            try:
                existing = self._existing_rows(cursor)
                stats = self._apply_rows(connection, cursor, rows, existing)
            except Exception:
                connection.rollback()
                raise
            finally:
                cursor.close()
        except Exception as exc:
            if isinstance(exc, ValueError):
                raise
            raise ValueError(
                "Không ghi được knowledge_embeddings. Hãy kiểm tra migration pgvector "
                "và cấu hình PostgreSQL."
            ) from exc
        finally:
            connection.close()
        return stats

    def sync_with_embedder(self, chunks: list[Chunk], embedder, embedding: dict) -> dict:
        """Sync a snapshot while embedding only new or changed chunks."""
        model = self._validate_embedding_state(embedding)
        connection = self._connect()
        try:
            cursor = connection.cursor()
            try:
                existing = self._existing_rows(cursor)
                pending = []
                rows = []
                for chunk in chunks:
                    row = self._row_from_chunk(chunk, model)
                    rows.append(row)
                    key = (row["source"], row["chunk_index"])
                    if not self._is_unchanged(existing.get(key), row):
                        pending.append((len(rows) - 1, row))

                vectors = embedder.encode([row["chunk_content"] for _, row in pending])
                if len(vectors) != len(pending):
                    raise ValueError("SentenceTransformer trả về sai số lượng embeddings.")
                for vector, (row_index, row) in zip(vectors, pending):
                    rows[row_index]["embedding"] = vector_literal(vector)

                stats = self._apply_rows(connection, cursor, rows, existing)
            except Exception:
                connection.rollback()
                raise
            finally:
                cursor.close()
        except Exception as exc:
            if isinstance(exc, ValueError):
                raise
            raise ValueError(
                "Không ghi được knowledge_embeddings. Hãy kiểm tra migration pgvector "
                "và cấu hình PostgreSQL."
            ) from exc
        finally:
            connection.close()
        return stats

    # Explicit alias for callers that use the database terminology.
    upsert = sync

    @staticmethod
    def _count(cursor, model: str | None = None) -> int:
        if model is None:
            cursor.execute("SELECT COUNT(*) AS count FROM knowledge_embeddings")
        else:
            cursor.execute(
                "SELECT COUNT(*) AS count FROM knowledge_embeddings "
                "WHERE embedding_model = %s", (model,)
            )
        row = cursor.fetchone()
        return int(row["count"] if isinstance(row, dict) else row[0])

    def search(self, query: Vector | list[float], top_k: int = config.RETRIEVAL_DEFAULT_TOP_K,
               min_score: float = config.RETRIEVAL_DEFAULT_MIN_SCORE,
               source_types: list[str] | tuple[str, ...] | None = None,
               model: str = config.EMBED_MODEL) -> list[SearchHit]:
        if top_k < 1 or not math.isfinite(min_score) or not 0 <= min_score <= 1:
            raise ValueError("Cần top_k > 0 và 0 <= min_score <= 1.")
        if source_types is not None:
            if isinstance(source_types, str):
                source_types = [source_types]
            normalized_source_types = tuple(dict.fromkeys(source_types))
            invalid_source_types = set(normalized_source_types) - set(config.RETRIEVAL_SOURCE_TYPES)
            if not normalized_source_types or invalid_source_types:
                raise ValueError(
                    "source_types must be one of: " + ", ".join(config.RETRIEVAL_SOURCE_TYPES)
                )
        else:
            normalized_source_types = None
        query_literal = vector_literal(query)
        connection = self._connect()
        try:
            cursor = connection.cursor()
            try:
                total = self._count(cursor)
                if total == 0:
                    raise ValueError(
                        "knowledge_embeddings chưa có dữ liệu ingest. "
                        "Hãy chạy 'python -m RAG ingest' trước."
                    )
                matching = self._count(cursor, model)
                if matching == 0:
                    raise ValueError(
                        f"Chưa có embedding cho model '{model}'. Hãy ingest lại."
                    )
                score_expression = "1 - (embedding <=> %s::vector)"
                where_parts = [
                    "embedding_model = %s",
                    f"{score_expression} >= %s",
                ]
                params: list[object] = [query_literal, model, query_literal, min_score]
                if normalized_source_types is not None:
                    placeholders = ", ".join("%s" for _ in normalized_source_types)
                    where_parts.append(f"source_type IN ({placeholders})")
                    params.extend(normalized_source_types)
                params.extend([query_literal, top_k])
                cursor.execute(
                    f"""
                    SELECT source_type, source, chunk_index, chunk_content,
                           chunk_start, chunk_end, {score_expression} AS score
                    FROM knowledge_embeddings
                    WHERE {' AND '.join(where_parts)}
                    ORDER BY embedding <=> %s::vector
                    LIMIT %s
                    """,
                    tuple(params),
                )
                hits = []
                seen_chunks = set()
                for row in cursor.fetchall():
                    score = float(row["score"])
                    if score < min_score:
                        continue
                    text = row["chunk_content"]
                    source = row["source"]
                    start = int(row["chunk_start"])
                    end = int(row["chunk_end"])
                    chunk_index = int(row["chunk_index"])
                    chunk_key = (source, chunk_index)
                    if chunk_key in seen_chunks:
                        continue
                    seen_chunks.add(chunk_key)
                    chunk_hash_key = f"{source}\0{start}\0{text}"
                    chunk = Chunk(
                        hashlib.sha256(chunk_hash_key.encode("utf-8")).hexdigest()[:20],
                        text, source, start, end, chunk_index,
                    )
                    source_type = row.get("source_type") or source_type_for_source(source)
                    hits.append(SearchHit(chunk, score, source_type))
                return hits
            finally:
                cursor.close()
        except ValueError:
            raise
        except Exception as exc:
            raise ValueError(
                "Không tìm kiếm được knowledge_embeddings. Hãy kiểm tra migration pgvector."
            ) from exc
        finally:
            connection.close()

    def has_data(self) -> bool:
        return self.count() > 0

    def count(self, model: str | None = None) -> int:
        connection = self._connect()
        try:
            try:
                cursor = connection.cursor()
                return self._count(cursor, model)
            except Exception as exc:
                raise ValueError(
                    "Không kiểm tra được knowledge_embeddings. Hãy kiểm tra migration pgvector."
                ) from exc
            finally:
                if "cursor" in locals():
                    cursor.close()
        finally:
            connection.close()
