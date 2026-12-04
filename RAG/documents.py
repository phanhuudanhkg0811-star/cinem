"""Đọc dữ liệu cục bộ và chia đoạn có thể truy ngược về nguồn."""

import hashlib
import csv
import json
from dataclasses import dataclass
from pathlib import Path
from typing import Iterator

SUPPORTED = {".txt", ".md", ".csv", ".json", ".jsonl", ".pdf"}
IGNORED = {".git", ".venv", "venv", "node_modules", "__pycache__", "storage"}


@dataclass(frozen=True)
class Document:
    text: str
    source: str


@dataclass(frozen=True)
class Chunk:
    id: str
    text: str
    source: str
    start: int
    end: int
    chunk_index: int = 0


def _record_text(value: object) -> str:
    if isinstance(value, str):
        return value
    return json.dumps(value, ensure_ascii=False, indent=2)


def _read_file(path: Path, source: str) -> Iterator[Document]:
    suffix = path.suffix.lower()
    if suffix == ".pdf":
        try:
            from pypdf import PdfReader
        except ImportError as exc:
            raise ValueError("Đọc PDF cần cài pypdf trong RAG/requirements.txt") from exc
        pages = PdfReader(path).pages
        extracted = False
        for number, page in enumerate(pages, 1):
            text = page.extract_text() or ""
            if text.strip():
                extracted = True
                yield Document(text, f"{source}#page={number}")
        if not extracted:
            raise ValueError(f"PDF không có văn bản: {source}. Cần OCR trước khi nạp.")
        return
    with path.open(encoding="utf-8-sig", newline="") as handle:
        if suffix == ".csv":
            for number, row in enumerate(csv.DictReader(handle), 2):
                yield Document(_record_text(row), f"{source}#row={number}")
        elif suffix == ".json":
            data = json.load(handle)
            for number, record in enumerate(data if isinstance(data, list) else [data], 1):
                yield Document(_record_text(record), f"{source}#record={number}")
        elif suffix == ".jsonl":
            for number, line in enumerate(handle, 1):
                if line.strip():
                    yield Document(_record_text(json.loads(line)), f"{source}#line={number}")
        else:
            yield Document(handle.read(), source)


def load_documents(data_path: Path) -> list[Document]:
    data_path = data_path.resolve()
    if not data_path.exists():
        raise ValueError(f"Không tìm thấy đường dẫn dữ liệu: {data_path}")
    base = data_path if data_path.is_dir() else data_path.parent
    paths = sorted(data_path.rglob("*")) if data_path.is_dir() else [data_path]
    documents = []
    for path in paths:
        relative = path.relative_to(base)
        if path.is_symlink() or any(part.startswith(".") or part in IGNORED for part in relative.parts):
            continue
        if not path.resolve().is_relative_to(base) or not path.is_file() or path.suffix.lower() not in SUPPORTED:
            continue
        try:
            documents.extend(doc for doc in _read_file(path, relative.as_posix()) if doc.text.strip())
        except (OSError, ValueError, UnicodeError) as exc:
            raise ValueError(f"Không thể đọc {relative}: {exc}") from exc
    if not documents:
        raise ValueError(f"Không có dữ liệu đọc được trong {data_path}.")
    return documents


def split_documents(documents: list[Document], size: int = 1000, overlap: int = 150) -> list[Chunk]:
    if size < 1 or not 0 <= overlap < size:
        raise ValueError("Cần chunk_size > 0 và 0 <= overlap < chunk_size.")
    chunks = []
    for document in documents:
        start = 0
        document_chunk_index = 0
        while start < len(document.text):
            end = min(start + size, len(document.text))
            if end < len(document.text):
                # Ưu tiên ranh giới từ trong nửa sau của đoạn.
                boundary = max(document.text.rfind("\n", start + size // 2, end),
                               document.text.rfind(" ", start + size // 2, end))
                if boundary >= start:
                    end = boundary + 1
            text = document.text[start:end]
            if text.strip():
                key = f"{document.source}\0{start}\0{text}"
                chunk_id = hashlib.sha256(key.encode()).hexdigest()[:20]
                chunks.append(Chunk(chunk_id, text, document.source, start, end,
                                    document_chunk_index))
                document_chunk_index += 1
            if end == len(document.text):
                break
            start = max(start + 1, end - overlap)
    return chunks
