"""Luồng ingest -> retrieve -> generate có nguồn trích dẫn."""

from pathlib import Path

from . import config
from .database import load_database_documents
from .documents import Document, load_documents, split_documents
from .embeddings import SentenceTransformerEmbedder
from .gemini import GeminiClient
from .store import PgVectorStore, VectorStore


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
    def __init__(self, index_path: Path | None = None,
                 api_key: str | None = None, store_backend: str | None = None):
        self.index_path = Path(index_path) if index_path is not None else None
        self.client = GeminiClient(api_key)
        if store_backend is None:
            # PostgreSQL is the production/default store. A custom path keeps
            # the JSON backend useful for local file/test workflows.
            store_backend = "pgvector" if self.index_path is None else "json"
        if store_backend not in {"json", "pgvector"}:
            raise ValueError("store_backend must be 'json' or 'pgvector'.")
        if store_backend == "json" and self.index_path is None:
            raise ValueError("JSON store requires an explicit index_path.")
        self.store_backend = store_backend

    def ingest(self, data_path: Path | None = None,
               embedding_model: str = config.EMBED_MODEL, chunk_size: int = 1000,
               overlap: int = 150) -> dict:
        # Mặc định lấy dữ liệu nghiệp vụ từ database; file chỉ được nạp khi truyền rõ đường dẫn.
        documents = load_documents(Path(data_path)) if data_path is not None else load_database_documents()
        chunks = split_documents(documents, chunk_size, overlap)
        embedder = SentenceTransformerEmbedder(embedding_model)
        state = embedder.state()
        if self.store_backend == "pgvector":
            # Compare model-aware hashes before embedding unchanged chunks.
            sync_stats = PgVectorStore().sync_with_embedder(chunks, embedder, state)
            index = "postgresql:knowledge_embeddings"
        else:
            vectors = embedder.encode([chunk.text for chunk in chunks])
            store = VectorStore(chunks, vectors, state)
            store.save(self.index_path)
            sync_stats = {"new_chunks": len(chunks), "unchanged_chunks": 0,
                          "updated_chunks": 0, "deleted_chunks": 0}
            index = str(self.index_path.resolve())
        return {"documents": len(documents), "chunks": len(chunks),
                **_document_counts(documents), "embedding_model": embedding_model,
                **sync_stats, "index": index}

    def ask(self, question: str, top_k: int = 4, min_score: float = 0.1,
            chat_model: str = config.CHAT_MODEL,
            max_context_chars: int = 6000) -> dict:
        if not question.strip():
            raise ValueError("Câu hỏi không được để trống.")
        if max_context_chars < 1:
            raise ValueError("max_context_chars phải lớn hơn 0.")
        if self.store_backend == "pgvector":
            store = PgVectorStore()
            embedder = SentenceTransformerEmbedder(config.EMBED_MODEL)
            query = embedder.encode([question], task_type="RETRIEVAL_QUERY")[0]
            hits = store.search(query, top_k, min_score, model=config.EMBED_MODEL)
        else:
            store = VectorStore.load(self.index_path)
            state = store.embedding
            embedder = SentenceTransformerEmbedder(state["model"], state["query_prompt"],
                                                   state["document_prompt"])
            hits = store.search(embedder.encode([question], task_type="RETRIEVAL_QUERY")[0],
                                top_k, min_score)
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
        if self.store_backend == "pgvector":
            return PgVectorStore().has_data()
        return self.index_path.exists()

    def chunk_count(self) -> int:
        if self.store_backend == "pgvector":
            return PgVectorStore().count()
        return len(VectorStore.load(self.index_path).chunks)
