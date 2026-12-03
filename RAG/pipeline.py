"""Luồng ingest -> retrieve -> generate có nguồn trích dẫn."""

from pathlib import Path

from . import config
from .database import load_database_documents
from .documents import Document, load_documents, split_documents
from .embeddings import SentenceTransformerEmbedder
from .gemini import GeminiClient
from .store import PgVectorStore


def _document_counts(documents: list[Document]) -> dict[str, int]:
    counts = {
        "movie_documents": 0,
        "review_documents": 0,
        "knowledge_documents": 0,
        "pricing_base_documents": 0,
        "pricing_rule_documents": 0,
    }
    for document in documents:
        if document.source.startswith("database:movies/"):
            counts["movie_documents"] += 1
        elif document.source.startswith("database:movie_reviews/"):
            counts["review_documents"] += 1
        elif document.source.startswith("database:knowledge_documents/"):
            counts["knowledge_documents"] += 1
        elif document.source.startswith("database:pricing_base_matrix/"):
            counts["pricing_base_documents"] += 1
        elif document.source.startswith("database:pricing_rules/"):
            counts["pricing_rule_documents"] += 1
    return counts


class RAGPipeline:
    def __init__(self, api_key: str | None = None,
                 store: PgVectorStore | None = None):
        self.client = GeminiClient(api_key)
        self.store = store or PgVectorStore()

    def ingest(self, data_path: Path | None = None,
               embedding_model: str = config.EMBED_MODEL, chunk_size: int = 1000,
               overlap: int = 150) -> dict:
        # Mặc định lấy dữ liệu nghiệp vụ từ database; file chỉ được nạp khi truyền rõ đường dẫn.
        documents = load_documents(Path(data_path)) if data_path is not None else load_database_documents()
        chunks = split_documents(documents, chunk_size, overlap)
        embedder = SentenceTransformerEmbedder(embedding_model)
        state = embedder.state()
        # Compare model-aware hashes before embedding unchanged chunks.
        sync_stats = self.store.sync_with_embedder(chunks, embedder, state)
        return {"documents": len(documents), "chunks": len(chunks),
                **_document_counts(documents), "embedding_model": embedding_model,
                **sync_stats, "index": "postgresql:knowledge_embeddings"}

    def ask(self, question: str, top_k: int = 4, min_score: float = 0.1,
            chat_model: str = config.CHAT_MODEL,
            max_context_chars: int = 6000) -> dict:
        if not question.strip():
            raise ValueError("Câu hỏi không được để trống.")
        if max_context_chars < 1:
            raise ValueError("max_context_chars phải lớn hơn 0.")
        embedder = SentenceTransformerEmbedder(config.EMBED_MODEL)
        query = embedder.encode([question], task_type="RETRIEVAL_QUERY")[0]
        hits = self.store.search(query, top_k, min_score, model=config.EMBED_MODEL)
        sources = []
        remaining = max_context_chars
        for hit in hits:
            if remaining <= 0:
                break
            text = hit.chunk.text[:remaining]
            remaining -= len(text)
            sources.append({"citation": len(sources) + 1, "score": round(hit.score, 6),
                            "id": hit.chunk.id, "source": hit.chunk.source,
                            "start": hit.chunk.start, "end": hit.chunk.start + len(text),
                            "text": text})
        if not sources:
            answer = config.NO_EVIDENCE
        else:
            context = "\n\n".join(
                f"[{item['citation']}] {item['source']}\n{item['text']}" for item in sources)
            answer = self.client.generate(chat_model, question, context)
        return {"question": question, "answer": answer, "sources": sources}

    def has_data(self) -> bool:
        return self.store.has_data()

    def chunk_count(self) -> int:
        return self.store.count()
