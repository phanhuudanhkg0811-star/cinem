"""Đọc thông tin phim và đánh giá từ PostgreSQL thành tài liệu RAG."""

import os

from .documents import Document
from .errors import RagUnavailableError
from .pricing import load_pricing_documents


def _connection_settings() -> dict:
    url = os.getenv("RAG_DATABASE_URL")
    if url:
        return {"conninfo": url}

    required = ("POSTGRES_DB", "POSTGRES_USER", "POSTGRES_PASSWORD")
    missing = [name for name in required if not os.getenv(name)]
    if missing:
        raise RagUnavailableError(
            "Thiếu cấu hình PostgreSQL trong .env: " + ", ".join(missing)
            + ". Hoặc đặt RAG_DATABASE_URL."
        )
    return {
        "host": os.getenv("POSTGRES_HOST", "localhost"),
        "port": int(os.getenv("POSTGRES_PORT", "5433")),
        "dbname": os.environ["POSTGRES_DB"],
        "user": os.environ["POSTGRES_USER"],
        "password": os.environ["POSTGRES_PASSWORD"],
        "connect_timeout": 10,
        "application_name": "cinem-rag-ingest",
    }


def load_knowledge_documents(cursor) -> list[Document]:
    """Load FAQ and policy documents from knowledge_documents as RAG Documents."""
    cursor.execute("""
        SELECT id, title, category, content, metadata, updated_at
        FROM knowledge_documents
        WHERE NULLIF(BTRIM(content), '') IS NOT NULL
        ORDER BY id
    """)

    documents = []
    for row in cursor.fetchall():
        content = row["content"]
        if not content or not content.strip():
            continue
        text = (
            f"Tiêu đề: {row['title']}\n"
            f"Loại thông tin: {row['category']}\n\n"
            f"Nội dung:\n{content}"
        )
        documents.append(Document(text, f"database:knowledge_documents/{row['id']}"))
    return documents


def load_database_documents() -> list[Document]:
    """Load movies, reviews, and knowledge documents without user data."""
    try:
        import psycopg
        from psycopg.rows import dict_row
    except ImportError as exc:
        raise RagUnavailableError("Kết nối PostgreSQL cần cài: python -m pip install -r RAG/requirements.txt") from exc

    settings = _connection_settings()
    try:
        if "conninfo" in settings:
            connection = psycopg.connect(settings["conninfo"], connect_timeout=10,
                                         application_name="cinem-rag-ingest", row_factory=dict_row)
        else:
            connection = psycopg.connect(**settings, row_factory=dict_row)
    except psycopg.Error as exc:
        raise RagUnavailableError(f"Không kết nối được PostgreSQL: {exc}") from exc

    documents = []
    try:
        with connection.cursor() as cursor:
            cursor.execute("""
                SELECT m.id, m.title, m.synopsis, m.duration_minutes, m.release_date,
                       m.age_rating, m.status,
                       COALESCE(string_agg(DISTINCT g.name, ', ' ORDER BY g.name), '') AS genres,
                       COALESCE(stats.rating_average, 0) AS rating_average,
                       COALESCE(stats.review_count, 0) AS review_count
                FROM movies m
                LEFT JOIN movie_genres mg ON mg.movie_id = m.id
                LEFT JOIN genres g ON g.id = mg.genre_id
                LEFT JOIN (
                    SELECT movie_id, ROUND(AVG(rating_stars)::numeric, 2) AS rating_average,
                           COUNT(*) AS review_count
                    FROM movie_reviews GROUP BY movie_id
                ) stats ON stats.movie_id = m.id
                WHERE m.status <> 'ARCHIVED'
                GROUP BY m.id, stats.rating_average, stats.review_count
                ORDER BY m.id
            """)
            for row in cursor.fetchall():
                if row["status"] == "ARCHIVED":
                    continue
                description = row["synopsis"] or "Chưa có mô tả."
                text = (
                    f"Phim: {row['title']}\nMô tả: {description}\n"
                    f"Thể loại: {row['genres'] or 'Chưa phân loại'}\n"
                    f"Thời lượng: {row['duration_minutes']} phút\n"
                    f"Ngày phát hành: {row['release_date']}\n"
                    f"Độ tuổi: {row['age_rating']}\nTrạng thái: {row['status']}\n"
                    f"Điểm đánh giá trung bình: {row['rating_average']}/5 "
                    f"({row['review_count']} đánh giá)"
                )
                documents.append(Document(text, f"database:movies/{row['id']}"))

            cursor.execute("""
                SELECT r.id, r.rating_stars, r.review_text, r.is_verified_buyer,
                       r.created_at, m.title AS movie_title
                FROM movie_reviews r
                JOIN movies m ON m.id = r.movie_id
                WHERE NULLIF(BTRIM(r.review_text), '') IS NOT NULL
                ORDER BY r.id
            """)
            for row in cursor.fetchall():
                verified = "Có" if row["is_verified_buyer"] else "Không"
                text = (
                    f"Đánh giá phim: {row['movie_title']}\n"
                    f"Số sao: {row['rating_stars']}/5\n"
                    f"Người đánh giá đã mua vé: {verified}\n"
                    f"Ngày đánh giá: {row['created_at']}\n"
                    f"Nội dung đánh giá: {row['review_text']}"
                )
                documents.append(Document(text, f"database:movie_reviews/{row['id']}"))
            documents.extend(load_knowledge_documents(cursor))
            documents.extend(load_pricing_documents(cursor))
    except psycopg.Error as exc:
        raise RagUnavailableError(
            "Không đọc được dữ liệu phim/review/knowledge documents/pricing từ PostgreSQL: "
            + str(exc)
        ) from exc
    finally:
        connection.close()

    # An empty database is a valid snapshot for PostgreSQL sync: ingest must
    # be able to remove stale chunks when all source rows have been deleted.
    return documents
