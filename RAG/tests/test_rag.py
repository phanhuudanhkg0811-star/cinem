"""Kiểm thử pipeline bằng dữ liệu tạm, không cần model hay API key."""

import io
import json
import sys
import tempfile
import unittest
from datetime import date
from contextlib import redirect_stderr, redirect_stdout
from pathlib import Path
from types import SimpleNamespace
from unittest.mock import Mock, patch
from urllib.error import HTTPError, URLError

from RAG.__main__ import build_parser, main
from RAG.config import CHAT_MODEL, EMBED_MODEL, NO_EVIDENCE, load_env
from RAG.database import load_knowledge_documents
from RAG.documents import Document, load_documents, split_documents
from RAG.embeddings import load_sentence_model
from RAG.gemini import GeminiClient
from RAG.pipeline import RAGPipeline
from RAG.pricing import load_pricing_documents
from RAG.store import (PGVECTOR_DIMENSIONS, PgVectorStore, SearchHit,
                       content_hash, source_type_for_source, vector_literal)


class FakePgVectorStore:
    """In-memory test double for the PostgreSQL store contract."""

    def __init__(self):
        self.rows = {}

    def sync_with_embedder(self, chunks, embedder, embedding):
        model = embedding["model"]
        desired = {(chunk.source, chunk.chunk_index): chunk for chunk in chunks}
        pending = []
        unchanged = 0
        for key, chunk in desired.items():
            old = self.rows.get(key)
            current_hash = content_hash(model, chunk.text)
            if old is not None and old[2] == current_hash and old[3] == model:
                unchanged += 1
            else:
                pending.append((key, chunk, current_hash))

        vectors = embedder.encode([chunk.text for _, chunk, _ in pending])
        if len(vectors) != len(pending):
            raise ValueError("SentenceTransformer trả về sai số lượng embeddings.")
        updated = 0
        new = 0
        for (key, chunk, current_hash), vector in zip(pending, vectors):
            if key in self.rows:
                updated += 1
            else:
                new += 1
            self.rows[key] = (chunk, vector, current_hash, model)

        stale = set(self.rows) - set(desired)
        for key in stale:
            del self.rows[key]
        return {"new_chunks": new, "unchanged_chunks": unchanged,
                "updated_chunks": updated, "deleted_chunks": len(stale)}

    def search(self, query, top_k=4, min_score=0.1, model=EMBED_MODEL):
        if top_k < 1 or not 0 <= min_score <= 1:
            raise ValueError("Cần top_k > 0 và 0 <= min_score <= 1.")
        if not self.rows:
            raise ValueError("knowledge_embeddings chưa có dữ liệu ingest.")
        dimensions = len(next(iter(self.rows.values()))[1])
        if len(query) != dimensions:
            raise ValueError("Số chiều embedding đã thay đổi; hãy ingest lại.")
        hits = []
        for chunk, vector, _, row_model in self.rows.values():
            if row_model != model:
                continue
            score = sum(weight * vector.get(term, 0) for term, weight in query.items())
            score = max(-1.0, min(1.0, score))
            if score > 0 and score >= min_score:
                hits.append(SearchHit(chunk, score))
        return sorted(hits, key=lambda hit: (-hit.score, hit.chunk.id))[:top_k]

    def has_data(self):
        return bool(self.rows)

    def count(self, model=None):
        if model is None:
            return len(self.rows)
        return sum(row[3] == model for row in self.rows.values())


class RAGTests(unittest.TestCase):
    def setUp(self):
        self.temporary = tempfile.TemporaryDirectory()
        self.addCleanup(self.temporary.cleanup)
        self.root = Path(self.temporary.name)
        self.data = self.root / "data"
        self.data.mkdir()
        self.store = FakePgVectorStore()
        self.pipeline = RAGPipeline(store=self.store)
        self.encoder = self.fake_encoder([[1.0, 0.0], [0.0, 1.0]])
        model_patch = patch("RAG.embeddings.load_sentence_model", return_value=self.encoder)
        model_patch.start()
        self.addCleanup(model_patch.stop)

    def write(self, name, content):
        path = self.data / name
        path.write_text(content, encoding="utf-8")
        return path

    def seed(self):
        self.write("movies.md", "Phim Mặt Trời thuộc thể loại khoa học viễn tưởng.")
        self.write("snacks.txt", "Bắp rang bơ có giá 45000 đồng.")

    def test_load_formats_preserve_record_sources(self):
        self.write("movies.json", '[{"title": "Mặt Trời"}, {"title": "Đại Dương"}]')
        self.write("rooms.csv", '\ufeffroom,seats\nA,120\nB,80\n')
        self.write("policy.jsonl", '{"policy": "không hút thuốc"}\n\n{"policy": "giữ vé"}\n')
        self.write("readme.md", "Tài liệu rạp phim")
        self.write("notes.txt", "Ghi chú")
        self.write(".private.txt", "không nạp")
        self.write("ignored.py", "không nạp")
        documents = load_documents(self.data)
        self.assertEqual(len(documents), 8)
        self.assertIn("rooms.csv#row=2", [d.source for d in documents])
        self.assertIn("policy.jsonl#line=3", [d.source for d in documents])
        self.assertTrue(any("Mặt Trời" in d.text for d in documents))

    def test_load_knowledge_documents_formats_content_and_source(self):
        rows = [{
            "id": 5,
            "title": "Quên mang vé thì sao?",
            "category": "FAQ",
            "content": "Nếu quên mang vé, khách hàng có thể mở mã vé điện tử.",
            "metadata": {"updated": "2026-12-02", "scope": "ticketing"},
            "updated_at": "2026-12-02T10:00:00+07:00",
        }]
        cursor = Mock()
        cursor.fetchall.return_value = rows

        documents = load_knowledge_documents(cursor)

        self.assertEqual(len(documents), 1)
        self.assertEqual(documents[0].source, "database:knowledge_documents/5")
        self.assertEqual(
            documents[0].text,
            "Tiêu đề: Quên mang vé thì sao?\n"
            "Loại thông tin: FAQ\n\n"
            "Nội dung:\nNếu quên mang vé, khách hàng có thể mở mã vé điện tử.",
        )
        self.assertNotIn("backend-verified", documents[0].text)
        query = cursor.execute.call_args.args[0]
        self.assertIn("SELECT id, title, category, content, metadata, updated_at", query)
        self.assertIn("NULLIF(BTRIM(content), '') IS NOT NULL", query)

    def test_load_knowledge_documents_supports_all_categories_and_skips_empty(self):
        categories = ("FAQ", "POLICY", "PRICING_INFO", "THEATER_INFO")
        rows = [
            {
                "id": index,
                "title": f"Document {category}",
                "category": category,
                "content": f"Nội dung {category}",
                "metadata": {},
                "updated_at": "2026-12-03T10:00:00+07:00",
            }
            for index, category in enumerate(categories, 1)
        ]
        rows.append({
            "id": 99,
            "title": "Empty document",
            "category": "FAQ",
            "content": "   ",
            "metadata": {},
            "updated_at": "2026-12-03T10:00:00+07:00",
        })
        cursor = Mock()
        cursor.fetchall.return_value = rows

        documents = load_knowledge_documents(cursor)

        self.assertEqual(len(documents), 4)
        self.assertEqual({category for category in categories}, {
            document.text.splitlines()[1].split(": ", 1)[1] for document in documents
        })
        self.assertEqual(
            [document.source for document in documents],
            [f"database:knowledge_documents/{index}" for index in range(1, 5)],
        )
        self.assertNotIn("Empty document", "\n".join(document.text for document in documents))

    def test_load_pricing_documents_mirrors_backend_schema_and_effective_states(self):
        cursor = Mock()
        cursor.fetchall.side_effect = [
            [
                {
                    "id": 9,
                    "room_type": "ROOM_2D",
                    "seat_type": "STANDARD",
                    "amount": 90000,
                    "updated_at": "2026-12-03T10:00:00+07:00",
                },
                {
                    "id": 10,
                    "room_type": "ROOM_3D",
                    "seat_type": "VIP",
                    "amount": 130000,
                    "updated_at": "2026-12-03T10:00:00+07:00",
                },
                {
                    "id": 11,
                    "room_type": "ROOM_IMAX",
                    "seat_type": "VIP",
                    "amount": 140000,
                    "updated_at": "2026-12-03T10:00:00+07:00",
                },
            ],
            [
                {
                    "id": 2,
                    "rule_name": "Phụ thu cuối tuần",
                    "rule_type": "DAY_OF_WEEK",
                    "adjustment_type": "FIXED",
                    "adjustment_value": 15000,
                    "start_time": None,
                    "end_time": None,
                    "days_of_week": "6,7",
                    "holiday_dates": None,
                    "customer_type": None,
                    "room_types": "",
                    "seat_types": "",
                    "effective_from": "2026-01-01",
                    "effective_to": None,
                    "priority": 3,
                    "is_active": True,
                    "updated_at": "2026-12-03T10:00:00+07:00",
                },
                {
                    "id": 3,
                    "rule_name": "Ưu đãi tương lai",
                    "rule_type": "CUSTOMER_TYPE",
                    "adjustment_type": "PERCENT",
                    "adjustment_value": 10,
                    "start_time": None,
                    "end_time": None,
                    "days_of_week": None,
                    "holiday_dates": None,
                    "customer_type": "STUDENT",
                    "room_types": "ROOM_2D",
                    "seat_types": "VIP",
                    "effective_from": "2027-01-01",
                    "effective_to": None,
                    "priority": 2,
                    "is_active": True,
                    "updated_at": "2026-12-03T10:00:00+07:00",
                },
                {
                    "id": 4,
                    "rule_name": "Ngày lễ cũ",
                    "rule_type": "HOLIDAY",
                    "adjustment_type": "PERCENT",
                    "adjustment_value": 20,
                    "start_time": None,
                    "end_time": None,
                    "days_of_week": None,
                    "holiday_dates": "2025-12-24,2025-12-25",
                    "customer_type": None,
                    "room_types": "ROOM_IMAX",
                    "seat_types": "SWEETBOX",
                    "effective_from": "2025-01-01",
                    "effective_to": "2025-12-31",
                    "priority": 1,
                    "is_active": True,
                    "updated_at": "2026-01-01T10:00:00+07:00",
                },
                {
                    "id": 5,
                    "rule_name": "Rule bị tắt",
                    "rule_type": "TIME_SLOT",
                    "adjustment_type": "FIXED",
                    "adjustment_value": 10000,
                    "start_time": "18:00:00",
                    "end_time": "22:00:00",
                    "days_of_week": None,
                    "holiday_dates": None,
                    "customer_type": None,
                    "room_types": None,
                    "seat_types": None,
                    "effective_from": "2026-01-01",
                    "effective_to": None,
                    "priority": 10,
                    "is_active": False,
                    "updated_at": "2026-01-01T10:00:00+07:00",
                },
            ],
        ]

        documents = load_pricing_documents(cursor, as_of=date(2026, 12, 3))

        self.assertEqual(len(documents), 5)
        base_documents = documents[:3]
        self.assertEqual(
            [document.source for document in base_documents],
            [
                "database:pricing_base_matrix/9",
                "database:pricing_base_matrix/10",
                "database:pricing_base_matrix/11",
            ],
        )
        self.assertIn("Phòng 2D (ROOM_2D)", base_documents[0].text)
        self.assertIn("Standard (STANDARD)", base_documents[0].text)
        self.assertIn("90.000 đồng", base_documents[0].text)
        self.assertIn("Phòng 3D (ROOM_3D)", base_documents[1].text)
        self.assertIn("130.000 đồng", base_documents[1].text)
        self.assertIn("Phòng IMAX (ROOM_IMAX)", base_documents[2].text)
        self.assertIn("VIP (VIP)", base_documents[2].text)
        self.assertIn("140.000 đồng", base_documents[2].text)
        self.assertEqual(
            {document.source for document in documents[3:]},
            {
                "database:pricing_rules/2",
                "database:pricing_rules/3",
            },
        )
        current = next(document for document in documents if document.source.endswith("/2"))
        self.assertIn("Phụ thu cuối tuần", current.text)
        self.assertIn("Thứ 7, Chủ nhật", current.text)
        self.assertIn("Độ ưu tiên: 3", current.text)
        self.assertIn("ĐANG TRONG KHOẢNG HIỆU LỰC", current.text)
        future = next(document for document in documents if document.source.endswith("/3"))
        self.assertIn("Giảm giá", future.text)
        self.assertIn("Học sinh, sinh viên", future.text)
        self.assertIn("CHƯA CÓ HIỆU LỰC", future.text)
        self.assertNotIn("database:pricing_rules/4", [document.source for document in documents])
        self.assertNotIn("Ngày lễ cũ", "\n".join(document.text for document in documents))
        self.assertNotIn("Rule bị tắt", "\n".join(document.text for document in documents))

        base_query, rule_query = (call.args[0] for call in cursor.execute.call_args_list)
        self.assertIn("FROM pricing_base_matrix", base_query)
        self.assertIn("FROM pricing_rules", rule_query)
        self.assertIn("WHERE is_active = TRUE", rule_query)
        self.assertIn("effective_from", rule_query)
        self.assertIn("effective_to", rule_query)

    def test_empty_pricing_tables_are_valid_and_return_no_documents(self):
        cursor = Mock()
        cursor.fetchall.return_value = []

        documents = load_pricing_documents(cursor, as_of=date(2026, 12, 3))

        self.assertEqual(documents, [])
        self.assertEqual(cursor.execute.call_count, 2)

    def test_pricing_retrieval_and_reingest_keep_sources_stable(self):
        base = Document(
            "Loại dữ liệu: Giá cơ sở\nGiá ghế Standard là 90.000 đồng",
            "database:pricing_base_matrix/9",
        )
        rule = Document(
            "Loại dữ liệu: Quy tắc giá\nPhụ thu cuối tuần 15.000 đồng",
            "database:pricing_rules/2",
        )
        pricing_info = Document(
            "Loại thông tin: PRICING_INFO\nVIP được tính theo chênh lệch so với Standard",
            "database:knowledge_documents/12",
        )
        initial_documents = [base, rule, pricing_info]

        def encode(texts, **kwargs):
            if kwargs.get("prompt") == "query: ":
                question = texts[0]
                if "phụ thu" in question:
                    values = [[0.0, 1.0]]
                elif "PRICING_INFO" in question or "VIP" in question:
                    values = [[0.8, 0.6]]
                else:
                    values = [[1.0, 0.0]]
            else:
                values = []
                for text in texts:
                    if "Giá cơ sở" in text:
                        values.append([1.0, 0.0])
                    elif "Quy tắc giá" in text:
                        values.append([0.0, 1.0])
                    else:
                        values.append([0.8, 0.6])
            return SimpleNamespace(tolist=lambda: values)

        self.encoder.encode.side_effect = encode
        with patch("RAG.pipeline.load_database_documents", return_value=initial_documents), \
                patch("RAG.gemini.urlopen", side_effect=AssertionError("Ingest must not call Gemini")):
            self.pipeline.ingest()
            self.pipeline.ingest()

        chunks = [row[0] for row in self.store.rows.values()]
        self.assertEqual(len(chunks), 3)
        self.assertEqual(
            [chunk.source for chunk in chunks],
            [base.source, rule.source, pricing_info.source],
        )

        with patch.object(GeminiClient, "generate", return_value="Có nguồn [1]."):
            base_result = self.pipeline.ask("Giá cơ sở ghế Standard là bao nhiêu?", top_k=1)
            rule_result = self.pipeline.ask("Có phụ thu cuối tuần không?", top_k=1)
            info_result = self.pipeline.ask("VIP khác Standard thế nào?", top_k=1)
        self.assertEqual(base_result["sources"][0]["source"], base.source)
        self.assertEqual(rule_result["sources"][0]["source"], rule.source)
        self.assertEqual(info_result["sources"][0]["source"], pricing_info.source)

        updated_documents = [base, pricing_info]
        with patch("RAG.pipeline.load_database_documents", return_value=updated_documents):
            self.pipeline.ingest()
        updated_chunks = [row[0] for row in self.store.rows.values()]
        self.assertEqual(len(updated_chunks), 2)
        self.assertEqual(
            [chunk.source for chunk in updated_chunks],
            [base.source, pricing_info.source],
        )

    def test_chunk_offsets_overlap_and_stable_ids(self):
        text = "Đặt vé xem phim tại rạp. " * 20
        chunks = split_documents([Document(text, "policy.txt")], 70, 15)
        self.assertGreater(len(chunks), 1)
        self.assertEqual(chunks[-1].end, len(text))
        self.assertEqual(chunks, split_documents([Document(text, "policy.txt")], 70, 15))
        for chunk in chunks:
            self.assertEqual(chunk.text, text[chunk.start:chunk.end])
            self.assertLessEqual(len(chunk.text), 70)
        for previous, current in zip(chunks, chunks[1:]):
            self.assertEqual(current.start, previous.end - 15)
        with self.assertRaises(ValueError):
            split_documents([Document(text, "x")], 70, 70)

    def test_reload_retrieval_and_citation(self):
        self.seed()
        summary = self.pipeline.ingest(self.data)
        self.assertEqual(summary["documents"], 2)
        self.assertEqual(summary["movie_documents"], 0)
        self.assertEqual(summary["review_documents"], 0)
        self.assertEqual(summary["knowledge_documents"], 0)
        self.assertEqual(summary["embedding_model"], EMBED_MODEL)
        self.encoder.encode.return_value.tolist.return_value = [[1.0, 0.0]]
        with patch.object(GeminiClient, "generate", return_value="Phim Mặt Trời [1]."):
            result = self.pipeline.ask("khoa học viễn tưởng", top_k=1)
        self.assertEqual(result["sources"][0]["source"], "movies.md")
        self.assertIn("Mặt Trời", result["answer"])
        self.assertIn("[1]", result["answer"])

    def test_ingest_reports_database_document_counts(self):
        documents = [
            Document("Phim", "database:movies/1"),
            Document("Review", "database:movie_reviews/2"),
            Document("FAQ", "database:knowledge_documents/5"),
            Document("Giá cơ sở", "database:pricing_base_matrix/11"),
            Document("Quy tắc giá", "database:pricing_rules/2"),
        ]
        self.encoder.encode.return_value.tolist.return_value = [
            [1.0, 0.0], [0.0, 1.0], [1.0, 1.0], [0.5, 0.5], [0.2, 0.8],
        ]
        with patch("RAG.pipeline.load_database_documents", return_value=documents):
            summary = self.pipeline.ingest()

        self.assertEqual(summary["documents"], 5)
        self.assertEqual(summary["chunks"], 5)
        self.assertEqual(summary["movie_documents"], 1)
        self.assertEqual(summary["review_documents"], 1)
        self.assertEqual(summary["knowledge_documents"], 1)
        self.assertEqual(summary["pricing_base_documents"], 1)
        self.assertEqual(summary["pricing_rule_documents"], 1)
        self.assertNotIn("movies_and_reviews", summary)
        self.assertEqual(
            [row[0].source for row in self.store.rows.values()],
            [
                "database:movies/1",
                "database:movie_reviews/2",
                "database:knowledge_documents/5",
                "database:pricing_base_matrix/11",
                "database:pricing_rules/2",
            ],
        )

    def test_pgvector_contract_maps_sources_and_hashes_model(self):
        self.assertEqual(source_type_for_source("database:movies/1"), "MOVIE")
        self.assertEqual(source_type_for_source("database:movie_reviews/2"), "REVIEW")
        self.assertEqual(source_type_for_source("database:knowledge_documents/3"), "KNOWLEDGE")
        self.assertEqual(source_type_for_source("database:pricing_base_matrix/4"), "PRICING")
        self.assertEqual(source_type_for_source("database:pricing_rules/5"), "PRICING")
        self.assertEqual(source_type_for_source("notes.md"), "FILE")
        self.assertNotEqual(content_hash("model-a", "text"), content_hash("model-b", "text"))
        self.assertNotEqual(content_hash("model-a", "text"), content_hash("model-a", "changed"))

    def test_pgvector_store_sync_upserts_deletes_and_commits(self):
        model = EMBED_MODEL
        state = {"model": model, "dimensions": PGVECTOR_DIMENSIONS,
                 "query_prompt": "query: ", "document_prompt": "passage: "}
        unit = {str(index): (1.0 if index == 0 else 0.0)
                for index in range(PGVECTOR_DIMENSIONS)}

        class Cursor:
            def __init__(self):
                self.calls = []

            def execute(self, query, params=None):
                self.calls.append((query, params))

            def fetchall(self):
                return [
                    {"source": "database:movies/1", "chunk_index": 0,
                     "content_hash": content_hash(model, "unchanged")},
                    {"source": "database:movies/9", "chunk_index": 0,
                     "content_hash": content_hash(model, "deleted")},
                ]

            def close(self):
                return None

        class Connection:
            def __init__(self):
                self.cursor_instance = Cursor()
                self.committed = False
                self.rolled_back = False
                self.closed = False

            def cursor(self):
                return self.cursor_instance

            def commit(self):
                self.committed = True

            def rollback(self):
                self.rolled_back = True

            def close(self):
                self.closed = True

        connection = Connection()
        store = PgVectorStore(connect_factory=lambda: connection)
        chunks = [
            Document("unchanged", "database:movies/1"),
            Document("new", "database:pricing_rules/2"),
        ]
        chunks = split_documents(chunks, size=100, overlap=0)
        result = store.sync(chunks, [unit, unit], state)

        self.assertEqual(result, {"new_chunks": 1, "updated_chunks": 0,
                                  "unchanged_chunks": 1, "deleted_chunks": 1})
        self.assertTrue(connection.committed)
        self.assertFalse(connection.rolled_back)
        self.assertTrue(any("ON CONFLICT (source, chunk_index)" in query
                            for query, _ in connection.cursor_instance.calls))
        self.assertTrue(any("::vector" in query for query, _ in connection.cursor_instance.calls))

    def test_pgvector_store_embeds_only_new_or_changed_chunks(self):
        model = EMBED_MODEL
        state = {"model": model, "dimensions": PGVECTOR_DIMENSIONS,
                 "query_prompt": "query: ", "document_prompt": "passage: "}
        unit = {str(index): (1.0 if index == 0 else 0.0)
                for index in range(PGVECTOR_DIMENSIONS)}

        class Cursor:
            def __init__(self):
                self.calls = []

            def execute(self, query, params=None):
                self.calls.append((query, params))

            def fetchall(self):
                return [{"source": "database:movies/1", "chunk_index": 0,
                         "content_hash": content_hash(model, "unchanged")}]

            def close(self):
                return None

        class Connection:
            def __init__(self):
                self.cursor_instance = Cursor()
                self.committed = False

            def cursor(self):
                return self.cursor_instance

            def commit(self):
                self.committed = True

            def rollback(self):
                return None

            def close(self):
                return None

        connection = Connection()
        embedder = Mock()
        embedder.encode.return_value = [unit]
        store = PgVectorStore(connect_factory=lambda: connection)
        chunks = split_documents([
            Document("unchanged", "database:movies/1"),
            Document("new", "database:pricing_rules/2"),
        ], size=100, overlap=0)

        result = store.sync_with_embedder(chunks, embedder, state)

        embedder.encode.assert_called_once_with(["new"])
        self.assertEqual(result["new_chunks"], 1)
        self.assertEqual(result["unchanged_chunks"], 1)
        self.assertTrue(connection.committed)

    def test_pgvector_store_search_uses_cosine_and_model_filter(self):
        unit = {str(index): (1.0 if index == 0 else 0.0)
                for index in range(PGVECTOR_DIMENSIONS)}

        class Cursor:
            def __init__(self):
                self.calls = []

            def execute(self, query, params=None):
                self.calls.append((query, params))

            def fetchone(self):
                return {"count": 1}

            def fetchall(self):
                return [{
                    "source": "database:knowledge_documents/5",
                    "chunk_index": 0,
                    "chunk_content": "FAQ content",
                    "chunk_start": 0,
                    "chunk_end": 11,
                    "score": 0.95,
                }]

            def close(self):
                return None

        class Connection:
            def __init__(self):
                self.cursor_instance = Cursor()

            def cursor(self):
                return self.cursor_instance

            def close(self):
                return None

        connection = Connection()
        store = PgVectorStore(connect_factory=lambda: connection)
        hits = store.search(unit, top_k=2, model=EMBED_MODEL)

        self.assertEqual(len(hits), 1)
        self.assertEqual(hits[0].chunk.source, "database:knowledge_documents/5")
        search_query = connection.cursor_instance.calls[-1][0]
        self.assertIn("embedding <=>", search_query)
        self.assertIn("WHERE embedding_model = %s", search_query)

    def test_pgvector_store_rejects_non_384_vectors(self):
        with self.assertRaisesRegex(ValueError, "384"):
            vector_literal([1.0, 0.0])

    def test_pgvector_store_reports_connection_errors(self):
        store = PgVectorStore(connect_factory=lambda: (_ for _ in ()).throw(
            OSError("connection refused")))
        with self.assertRaisesRegex(ValueError, "Không kết nối được PostgreSQL"):
            store.count()

    def test_reingest_updates_and_removes_knowledge_documents(self):
        initial_documents = [
            Document("FAQ nội dung cũ", "database:knowledge_documents/5"),
            Document("Chính sách còn tồn tại", "database:knowledge_documents/6"),
        ]
        updated_documents = [
            Document("FAQ nội dung mới", "database:knowledge_documents/5"),
        ]
        self.encoder.encode.return_value.tolist.return_value = [[1.0, 0.0], [0.0, 1.0]]
        with patch("RAG.pipeline.load_database_documents", return_value=initial_documents):
            self.pipeline.ingest()

        self.encoder.encode.return_value.tolist.return_value = [[1.0, 0.0]]
        with patch("RAG.pipeline.load_database_documents", return_value=updated_documents):
            self.pipeline.ingest()

        chunks = [row[0] for row in self.store.rows.values()]
        self.assertEqual(len(chunks), 1)
        self.assertEqual(chunks[0].source, "database:knowledge_documents/5")
        self.assertIn("FAQ nội dung mới", chunks[0].text)
        self.assertNotIn("FAQ nội dung cũ", chunks[0].text)
        self.assertNotIn("knowledge_documents/6", [chunk.source for chunk in chunks])

    def test_no_match_does_not_call_gemini(self):
        self.seed()
        self.pipeline.ingest(self.data)
        self.encoder.encode.return_value.tolist.return_value = [[-1.0, -1.0]]
        with patch.object(GeminiClient, "generate") as generate:
            result = self.pipeline.ask("quantumcryptography")
        self.assertEqual(result["answer"], NO_EVIDENCE)
        self.assertEqual(result["sources"], [])
        generate.assert_not_called()

    def test_search_ranks_dense_vectors_and_applies_threshold(self):
        self.seed()
        self.pipeline.ingest(self.data)
        self.encoder.encode.return_value.tolist.return_value = [[0.8, 0.6]]
        with patch.object(GeminiClient, "generate", return_value="Phim Mặt Trời [1].") as generate:
            result = self.pipeline.ask("phim", top_k=1, min_score=0.7)
        generate.assert_called_once()
        self.assertEqual(result["sources"][0]["source"], "movies.md")
        self.assertAlmostEqual(result["sources"][0]["score"], 0.8)
        result = self.pipeline.ask("phim", min_score=0.9)
        self.assertEqual(result["sources"], [])

    def test_reingest_removes_deleted_data_and_failed_ingest_preserves_store(self):
        self.seed()
        self.pipeline.ingest(self.data)
        (self.data / "movies.md").unlink()
        self.encoder.encode.return_value.tolist.return_value = [[0.0, 1.0]]
        self.pipeline.ingest(self.data)
        self.assertEqual(len(self.store.rows), 1)
        self.encoder.encode.return_value.tolist.return_value = [[1.0, 0.0]]
        self.assertEqual(self.pipeline.ask("viễn tưởng")["sources"], [])
        original = dict(self.store.rows)
        self.write("broken.json", "{invalid json")
        with self.assertRaises(ValueError):
            self.pipeline.ingest(self.data)
        self.assertEqual(original, self.store.rows)

    def test_context_budget_and_offsets(self):
        self.seed()
        self.pipeline.ingest(self.data)
        self.encoder.encode.return_value.tolist.return_value = [[1.0, 0.0]]
        with patch.object(GeminiClient, "generate", return_value="Câu trả lời [1].") as generate:
            result = self.pipeline.ask("khoa học", max_context_chars=12)
        source = result["sources"][0]
        self.assertLessEqual(sum(len(s["text"]) for s in result["sources"]), 12)
        original = (self.data / source["source"]).read_text(encoding="utf-8")
        self.assertEqual(source["text"], original[source["start"]:source["end"]])
        self.assertIn(source["text"], generate.call_args.args[2])

    def fake_encoder(self, values):
        encoder = Mock()
        encoder.max_seq_length = 512
        encoder.tokenizer.side_effect = lambda texts, **kwargs: {
            "input_ids": [list(range(len(text.split()) + 2)) for text in texts]
        }
        encoder.encode.return_value.tolist.return_value = values
        encoder.get_embedding_dimension.return_value = 2
        return encoder

    def test_local_embedding_generation_and_model_reload(self):
        self.seed()
        encoder = self.fake_encoder([[1.0, 0.0], [0.0, 1.0]])
        model = "intfloat/multilingual-e5-small"
        with patch("RAG.embeddings.load_sentence_model", return_value=encoder), \
                patch("RAG.gemini.urlopen", side_effect=AssertionError("Ingest must not call Gemini")):
            RAGPipeline(api_key="", store=self.store).ingest(self.data, embedding_model=model)
        self.assertEqual(encoder.encode.call_args.kwargs["prompt"], "passage: ")
        encoder.encode.return_value.tolist.return_value = [[1.0, 0.0]]
        with patch("RAG.embeddings.load_sentence_model", return_value=encoder) as load_model, \
                patch.object(GeminiClient, "generate", return_value="Phim khoa học viễn tưởng [1].") as generate:
            result = self.pipeline.ask("phim", chat_model="test-chat")
        self.assertEqual(result["sources"][0]["source"], "movies.md")
        self.assertEqual(load_model.call_args.args[0], model)
        self.assertEqual(encoder.encode.call_args.kwargs["prompt"], "query: ")
        self.assertTrue(encoder.encode.call_args.kwargs["normalize_embeddings"])
        self.assertEqual(generate.call_args.args[0], "test-chat")
        self.assertIn("movies.md", generate.call_args.args[2])
        encoder.encode.return_value.tolist.return_value = [[1.0, 0.0, 0.0]]
        with patch("RAG.embeddings.load_sentence_model", return_value=encoder):
            with self.assertRaisesRegex(ValueError, "Số chiều"):
                self.pipeline.ask("phim")

    def test_ingest_needs_no_api_key_but_answers_require_it(self):
        self.seed()
        encoder = self.fake_encoder([[1.0, 0.0], [0.0, 1.0]])
        pipeline = RAGPipeline(api_key="", store=self.store)
        with patch("RAG.embeddings.load_sentence_model", return_value=encoder), \
                patch("RAG.gemini.urlopen", side_effect=AssertionError("Must stay local")):
            with patch.object(GeminiClient, "generate") as generate:
                pipeline.ingest(self.data)
                generate.assert_not_called()
            encoder.encode.return_value.tolist.return_value = [[1.0, 0.0]]
            with self.assertRaisesRegex(ValueError, "Thiếu GEMINI_API_KEY"):
                pipeline.ask("phim")

    def test_overlong_text_and_bad_vectors_preserve_store(self):
        self.seed()
        encoder = self.encoder
        with patch("RAG.embeddings.load_sentence_model", return_value=encoder):
            self.pipeline.ingest(self.data)
            original = dict(self.store.rows)
            encoder.max_seq_length = 3
            (self.data / "movies.md").write_text(
                "Phim Mặt Trời mới thuộc thể loại khoa học viễn tưởng.", encoding="utf-8"
            )
            with self.assertRaisesRegex(ValueError, "giới hạn"):
                self.pipeline.ingest(self.data)
            self.assertEqual(original, self.store.rows)
            encoder.max_seq_length = 512
            for bad in ([], [[0.0, 0.0], [0.0, 0.0]], [[float("nan"), 1.0], [1.0, 0.0]]):
                encoder.encode.return_value.tolist.return_value = bad
                with self.assertRaises(ValueError):
                    self.pipeline.ingest(self.data)
                self.assertEqual(original, self.store.rows)

    def test_model_reused_between_queries(self):
        factory = Mock(return_value=self.fake_encoder([[1.0, 0.0]]))
        load_sentence_model.cache_clear()
        self.addCleanup(load_sentence_model.cache_clear)
        with patch.dict(sys.modules, {"sentence_transformers": SimpleNamespace(SentenceTransformer=factory)}):
            first = load_sentence_model("test-model", "cpu", str(self.root), True)
            second = load_sentence_model("test-model", "cpu", str(self.root), True)
        self.assertIs(first, second)
        factory.assert_called_once()
        self.assertFalse(factory.call_args.kwargs["trust_remote_code"])
        self.assertTrue(factory.call_args.kwargs["local_files_only"])

    def test_http_payload_and_connection_errors(self):
        client = GeminiClient(api_key="test-key")
        with patch("RAG.gemini.urlopen") as open_url:
            open_url.return_value.__enter__.return_value = io.BytesIO(json.dumps({
                "candidates": [{"content": {"parts": [
                    {"text": "internal thought", "thought": True}, {"text": "answer [1]"}
                ]}, "finishReason": "STOP"}]
            }).encode())
            self.assertEqual(client.generate("model", "question", "context"), "answer [1]")
            request = open_url.call_args.args[0]
            payload = json.loads(request.data)
            self.assertIn("context", payload["contents"][0]["parts"][0]["text"])
            self.assertIn("systemInstruction", payload)
            self.assertEqual(request.get_header("X-goog-api-key"), "test-key")
            self.assertNotIn("test-key", request.full_url)
            self.assertEqual(request.full_url, client.BASE_URL + "/models/model:generateContent")
        for error in (URLError("offline"), TimeoutError(),
                      HTTPError(client.BASE_URL, 404, "not found", {}, io.BytesIO(b""))):
            with patch("RAG.gemini.urlopen", side_effect=error):
                with self.assertRaises(RuntimeError):
                    client.generate("model", "question", "context")

    def test_empty_data_and_invalid_queries(self):
        with patch("RAG.pipeline.load_database_documents", return_value=[]):
            summary = self.pipeline.ingest()
        self.assertEqual(summary["documents"], 0)
        self.assertEqual(summary["chunks"], 0)
        with self.assertRaises(ValueError):
            self.pipeline.ask("câu hỏi")
        self.seed()
        self.pipeline.ingest(self.data)
        self.encoder.encode.return_value.tolist.return_value = [[1.0, 0.0]]
        for options in ({"top_k": 0}, {"min_score": -1}, {"min_score": float("nan")},
                        {"max_context_chars": 0}):
            with self.assertRaises(ValueError):
                self.pipeline.ask("phim", **options)
        with self.assertRaises(ValueError):
            self.pipeline.ask("  ")

    def test_cli_ingest_ask_json_and_error_exit(self):
        self.seed()
        with redirect_stdout(io.StringIO()), \
                patch("RAG.__main__.RAGPipeline", return_value=self.pipeline):
            self.assertEqual(main(["ingest", "--data", str(self.data)]), 0)
        self.encoder.encode.return_value.tolist.return_value = [[1.0, 0.0]]
        output = io.StringIO()
        with redirect_stdout(output), \
                patch.object(GeminiClient, "generate", return_value="Trả lời Gemini [1].") as generate, \
                patch("RAG.__main__.RAGPipeline", return_value=self.pipeline):
            self.assertEqual(main(["ask", "viễn tưởng", "--json"]), 0)
        result = json.loads(output.getvalue())
        self.assertTrue(result["sources"])
        self.assertEqual(result["answer"], "Trả lời Gemini [1].")
        generate.assert_called_once()
        with redirect_stderr(io.StringIO()), \
                patch("RAG.__main__.RAGPipeline", side_effect=ValueError("database unavailable")):
            self.assertEqual(main(["ask", "question"]), 1)

    def test_cli_defaults_to_local_embeddings_and_gemini_answers(self):
        parser = build_parser()
        self.assertEqual(parser.parse_args(["ingest"]).embedding_model, EMBED_MODEL)
        self.assertEqual(parser.parse_args(["ask", "question"]).chat_model, CHAT_MODEL)

    def test_dotenv_precedence_quotes_and_no_shell_expansion(self):
        primary = self.root / "rag.env"
        secondary = self.root / "project.env"
        primary.write_text('export GEMINI_API_KEY="primary-key" # comment\n'
                           "RAG_CHAT_MODEL='primary-model'\nRAG_EMBED_MODEL=$LITERAL\n", encoding="utf-8")
        secondary.write_text("GEMINI_API_KEY=secondary-key\nRAG_CHAT_MODEL=secondary-model\n"
                             "GOOGLE_API_KEY=fallback-key\nUNRELATED_SECRET=unrelated\n", encoding="utf-8")
        environ = {"RAG_CHAT_MODEL": "shell-model"}
        load_env((primary, secondary), environ)
        self.assertEqual(environ["GEMINI_API_KEY"], "primary-key")
        self.assertEqual(environ["RAG_CHAT_MODEL"], "shell-model")
        self.assertEqual(environ["GOOGLE_API_KEY"], "fallback-key")
        self.assertEqual(environ["RAG_EMBED_MODEL"], "$LITERAL")
        self.assertNotIn("UNRELATED_SECRET", environ)

    def test_missing_key_quota_and_blocked_output_are_clear_without_key_leaks(self):
        with patch("RAG.gemini.urlopen") as open_url:
            with self.assertRaisesRegex(ValueError, "Thiếu GEMINI_API_KEY"):
                GeminiClient(api_key="").generate("model", "question", "context")
            open_url.assert_not_called()
        client = GeminiClient(api_key="secret-test-key")
        error = HTTPError(client.BASE_URL, 429, "secret-test-key", {}, io.BytesIO(b"secret-test-key"))
        with patch("RAG.gemini.urlopen", side_effect=error):
            with self.assertRaisesRegex(RuntimeError, "quota") as failure:
                client.generate("model", "question", "context")
        self.assertNotIn("secret-test-key", str(failure.exception))
        for response in ({"promptFeedback": {"blockReason": "SAFETY"}},
                         {"candidates": []},
                         {"candidates": [{"finishReason": "MAX_TOKENS"}]},
                         {"candidates": [{"content": {"parts": [{"text": "hidden", "thought": True}]}}]}):
            with patch.object(client, "post", return_value=response):
                with self.assertRaises(RuntimeError):
                    client.generate("model", "question", "context")


if __name__ == "__main__":
    unittest.main()
