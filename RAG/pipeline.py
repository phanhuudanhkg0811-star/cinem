"""Luồng ingest -> retrieve -> generate có nguồn trích dẫn."""

from dataclasses import asdict
from pathlib import Path

from . import config
from .database import load_database_documents
from .documents import Document, load_documents, split_documents
from .embeddings import SentenceTransformerEmbedder
from .gemini import GeminiClient
from .store import VectorStore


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
    def __init__(self, index_path: Path = config.DEFAULT_INDEX,
                 api_key: str | None = None):
        self.index_path = Path(index_path)
        self.client = GeminiClient(api_key)

    def ingest(self, data_path: Path | None = None,
               embedding_model: str = config.EMBED_MODEL, chunk_size: int = 1000,
               overlap: int = 150) -> dict:
        # Mặc định lấy dữ liệu nghiệp vụ từ database; file chỉ được nạp khi truyền rõ đường dẫn.
        documents = load_documents(Path(data_path)) if data_path is not None else load_database_documents()
        chunks = split_documents(documents, chunk_size, overlap)
        embedder = SentenceTransformerEmbedder(embedding_model)
        texts = [chunk.text for chunk in chunks]
        store = VectorStore(chunks, embedder.encode(texts), embedder.state())
        store.save(self.index_path)
        return {"documents": len(documents), "chunks": len(chunks),
                **_document_counts(documents), "embedding_model": embedding_model,
                "index": str(self.index_path.resolve())}

    def ask(self, question: str, top_k: int = 4, min_score: float = 0.1,
            chat_model: str = config.CHAT_MODEL,
            max_context_chars: int = 6000) -> dict:
        if not question.strip():
            raise ValueError("Câu hỏi không được để trống.")
        if max_context_chars < 1:
            raise ValueError("max_context_chars phải lớn hơn 0.")
        store = VectorStore.load(self.index_path)
        state = store.embedding
        embedder = SentenceTransformerEmbedder(state["model"], state["query_prompt"],
                                               state["document_prompt"])
        hits = store.search(embedder.encode([question], task_type="RETRIEVAL_QUERY")[0], top_k, min_score)
        sources = []
        remaining = max_context_chars
        for hit in hits:
            if remaining <= 0:
                break
            text = hit.chunk.text[:remaining]
            remaining -= len(text)
            sources.append({"citation": len(sources) + 1, "score": round(hit.score, 6),
                            **asdict(hit.chunk), "text": text,
                            "end": hit.chunk.start + len(text)})
        if not sources:
            answer = config.NO_EVIDENCE
        else:
            context = "\n\n".join(
                f"[{item['citation']}] {item['source']}\n{item['text']}" for item in sources)
            answer = self.client.generate(chat_model, question, context)
        return {"question": question, "answer": answer, "sources": sources}
