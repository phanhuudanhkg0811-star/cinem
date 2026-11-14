"""Embeddings cục bộ bằng Sentence Transformers."""

import math
import os
from functools import lru_cache

from . import config

Vector = dict[str, float]


def normalize(vector: Vector) -> Vector:
    if any(not math.isfinite(value) for value in vector.values()):
        raise ValueError("Vector chứa giá trị không hữu hạn.")
    length = math.sqrt(sum(value * value for value in vector.values()))
    return {key: value / length for key, value in vector.items()} if length else {}


@lru_cache(maxsize=2)
def load_sentence_model(model: str, device: str, cache_folder: str, local_files_only: bool):
    """Nạp lười, giữ model trong RAM khi hỏi nhiều câu trong cùng tiến trình."""
    os.environ.setdefault("HF_HOME", str(config.ROOT / "storage" / "huggingface"))
    # HTTP thông thường tránh treo ở bước dựng lại file qua Xet trên một số mạng.
    os.environ.setdefault("HF_HUB_DISABLE_XET", "1")
    try:
        from sentence_transformers import SentenceTransformer
    except ImportError:
        raise RuntimeError(
            "Thiếu sentence-transformers. Kích hoạt RAG/.venv và chạy "
            "python -m pip install -r RAG/requirements.txt."
        ) from None
    try:
        return SentenceTransformer(model, device=device, cache_folder=cache_folder,
                                   local_files_only=local_files_only, trust_remote_code=False)
    except (OSError, ValueError, RuntimeError):
        raise RuntimeError(
            "Không tải được SentenceTransformer. Kiểm tra tên model, thiết bị, cache "
            "RAG/storage/models và kết nối mạng khi tải model lần đầu."
        ) from None


class SentenceTransformerEmbedder:
    def __init__(self, model: str, query_prompt: str | None = None,
                 document_prompt: str | None = None):
        self.model = model
        is_e5 = model.rstrip("/").split("/")[-1].startswith(("multilingual-e5-", "e5-"))
        self.query_prompt = query_prompt if query_prompt is not None else ("query: " if is_e5 else "")
        self.document_prompt = document_prompt if document_prompt is not None else ("passage: " if is_e5 else "")

    @property
    def encoder(self):
        return load_sentence_model(self.model, config.EMBED_DEVICE,
                                   str(config.EMBED_CACHE), config.EMBED_LOCAL_ONLY)

    def encode(self, texts: list[str], task_type: str = "RETRIEVAL_DOCUMENT") -> list[Vector]:
        if task_type not in {"RETRIEVAL_DOCUMENT", "RETRIEVAL_QUERY"}:
            raise ValueError("task_type phải là RETRIEVAL_DOCUMENT hoặc RETRIEVAL_QUERY.")
        if not texts:
            return []
        prompt = self.query_prompt if task_type == "RETRIEVAL_QUERY" else self.document_prompt
        encoder = self.encoder
        prepared = [prompt + text for text in texts]
        # Không âm thầm cắt mất phần cuối của đoạn khi vượt giới hạn token.
        tokens = encoder.tokenizer(prepared, truncation=False, add_special_tokens=True)["input_ids"]
        if any(len(ids) > encoder.max_seq_length for ids in tokens):
            raise ValueError(
                f"Văn bản vượt giới hạn {encoder.max_seq_length} token của model embedding. "
                "Giảm --chunk-size khi ingest hoặc rút ngắn câu hỏi."
            )
        values = encoder.encode(texts, prompt=prompt, batch_size=32, show_progress_bar=True,
                                normalize_embeddings=True, convert_to_numpy=True).tolist()
        if len(values) != len(texts):
            raise ValueError("SentenceTransformer trả về sai số lượng embeddings.")
        vectors = [normalize({str(i): float(value) for i, value in enumerate(row)}) for row in values]
        if any(not vector for vector in vectors):
            raise ValueError("SentenceTransformer trả về vector rỗng hoặc có độ dài bằng 0.")
        if len({len(vector) for vector in vectors}) > 1:
            raise ValueError("SentenceTransformer trả về embeddings khác số chiều.")
        return vectors

    def state(self) -> dict:
        get_dimension = getattr(self.encoder, "get_embedding_dimension", None)
        if not callable(get_dimension):
            get_dimension = self.encoder.get_sentence_embedding_dimension
        return {"model": self.model,
                "dimensions": get_dimension(),
                "query_prompt": self.query_prompt, "document_prompt": self.document_prompt}
