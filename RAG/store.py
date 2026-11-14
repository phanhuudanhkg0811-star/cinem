"""Lưu chỉ mục JSON và xếp hạng bằng cosine similarity."""

import json
import math
import os
import tempfile
from dataclasses import asdict, dataclass
from pathlib import Path

from .documents import Chunk
from .embeddings import Vector

INDEX_VERSION = 2


@dataclass(frozen=True)
class SearchHit:
    chunk: Chunk
    score: float


class VectorStore:
    def __init__(self, chunks: list[Chunk], vectors: list[Vector], embedding: dict):
        if not chunks or len(chunks) != len(vectors):
            raise ValueError("Chỉ mục phải có dữ liệu và số vector phải bằng số đoạn.")
        self.chunks = chunks
        self.vectors = vectors
        self.embedding = embedding
        if not isinstance(embedding, dict) or (
            not isinstance(embedding.get("model"), str) or not embedding["model"].strip()
        ):
            raise ValueError("Chỉ mục SentenceTransformer thiếu tên embedding model.")
        if (
            not isinstance(embedding.get("dimensions"), int) or embedding["dimensions"] < 1
            or not isinstance(embedding.get("query_prompt"), str)
            or not isinstance(embedding.get("document_prompt"), str)
        ):
            raise ValueError("Chỉ mục thiếu số chiều hoặc prompt của embedding model; hãy ingest lại.")
        if any(not isinstance(vector, dict) or
               any(not isinstance(value, (float, int)) or not math.isfinite(value)
                   for value in vector.values()) for vector in vectors):
            raise ValueError("Vector trong chỉ mục không hợp lệ.")
        if any(
            len(vector) != embedding["dimensions"] for vector in vectors
        ):
            raise ValueError("Các vector trong chỉ mục khác số chiều.")

    def search(self, query: Vector, top_k: int = 4, min_score: float = 0.1) -> list[SearchHit]:
        if top_k < 1 or not math.isfinite(min_score) or not 0 <= min_score <= 1:
            raise ValueError("Cần top_k > 0 và 0 <= min_score <= 1.")
        if not query:
            return []
        if len(query) != len(self.vectors[0]):
            raise ValueError("Số chiều embedding đã thay đổi; hãy lập lại chỉ mục.")
        hits = []
        for chunk, vector in zip(self.chunks, self.vectors):
            score = sum(weight * vector.get(term, 0) for term, weight in query.items())
            score = max(-1.0, min(1.0, score))
            if score > 0 and score >= min_score:
                hits.append(SearchHit(chunk, score))
        return sorted(hits, key=lambda hit: (-hit.score, hit.chunk.id))[:top_k]

    def save(self, path: Path) -> None:
        path.parent.mkdir(parents=True, exist_ok=True)
        payload = {"version": INDEX_VERSION, "embedding": self.embedding,
                   "chunks": [asdict(chunk) for chunk in self.chunks], "vectors": self.vectors}
        # Thay thế nguyên tử: lỗi ghi không làm hỏng chỉ mục đang có.
        temporary = None
        try:
            with tempfile.NamedTemporaryFile(mode="w", encoding="utf-8", dir=path.parent,
                                             suffix=".tmp", delete=False) as handle:
                temporary = Path(handle.name)
                json.dump(payload, handle, ensure_ascii=False, allow_nan=False)
            os.replace(temporary, path)
        finally:
            if temporary is not None:
                temporary.unlink(missing_ok=True)

    @classmethod
    def load(cls, path: Path) -> "VectorStore":
        if not path.is_file():
            raise ValueError(f"Chưa có chỉ mục {path}. Chạy lệnh ingest trước.")
        try:
            data = json.loads(path.read_text(encoding="utf-8"))
            if data["version"] != INDEX_VERSION:
                raise ValueError("Phiên bản chỉ mục không được hỗ trợ; hãy ingest lại.")
            return cls([Chunk(**item) for item in data["chunks"]], data["vectors"], data["embedding"])
        except (KeyError, TypeError, ValueError) as exc:
            raise ValueError(f"Chỉ mục không hợp lệ: {exc}") from exc
