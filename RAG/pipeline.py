"""Luồng ingest -> retrieve -> generate có nguồn trích dẫn."""

from pathlib import Path
import logging

from . import config
from .citations import normalize_citation_groups, validate_citations
from .database import load_database_documents
from .documents import Document, load_documents, split_documents
from .embeddings import SentenceTransformerEmbedder
from .errors import RagUnavailableError
from .gemini import GeminiClient
from .live import LiveDataOrchestrator
from .router import IntentRouter, clarification_text
from .store import PgVectorStore, SearchHit, source_type_for_source


LOGGER = logging.getLogger(__name__)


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


def _hit_source_type(hit: SearchHit) -> str:
    return hit.source_type or source_type_for_source(hit.source)


def _first_prefixed_line(text: str, prefix: str) -> str | None:
    for line in text.splitlines():
        if line.startswith(prefix):
            value = line[len(prefix):].strip()
            if value:
                return value
    return None


def _friendly_source_label(hit: SearchHit) -> str:
    source_type = _hit_source_type(hit)
    if source_type == "MOVIE":
        title = _first_prefixed_line(hit.text, "Phim: ")
        return f"Phim: {title}" if title else "Thông tin phim"
    if source_type == "REVIEW":
        title = _first_prefixed_line(hit.text, "Đánh giá phim: ")
        return f"Đánh giá phim: {title}" if title else "Đánh giá khán giả"
    if source_type == "KNOWLEDGE":
        title = _first_prefixed_line(hit.text, "Tiêu đề: ")
        category = _first_prefixed_line(hit.text, "Loại thông tin: ")
        if title and category:
            return f"{category}: {title}"
        if title:
            return title
        return "FAQ và chính sách Cinem"
    if source_type == "PRICING":
        return "Chính sách và quy tắc giá vé"
    file_source = hit.source.split("#", 1)[0].replace("\\", "/")
    return f"Tài liệu: {Path(file_source).name or hit.source}"


def _select_retrieval_hits(store: PgVectorStore, query, top_k: int,
                           min_score: float, model: str) -> list[SearchHit]:
    # One store call returns at most RETRIEVAL_MAX_CHUNKS_PER_SOURCE hits for
    # each source type, so a dense source cannot crowd out the others.
    hits = store.search(
        query,
        top_k=config.RETRIEVAL_MAX_CHUNKS_PER_SOURCE,
        min_score=min_score,
        source_types=config.RETRIEVAL_SOURCE_TYPES,
        model=model,
    )
    hits = sorted(hits, key=lambda item: (-item.score, item.source, item.chunk_index))
    return hits[:top_k]


def _format_retrieval_hits(hits: list[SearchHit], max_context_chars: int,
                           citation_start: int = 1) -> tuple[list[dict], str]:
    context_entries = []
    remaining = max_context_chars
    for hit in hits:
        if remaining <= 0:
            break
        text = hit.text[:remaining]
        if not text:
            break
        remaining -= len(text)
        context_entries.append((hit, text))

    sources = []
    context_parts = []
    for citation, (hit, text) in enumerate(context_entries, start=citation_start):
        source_type = _hit_source_type(hit)
        label = _friendly_source_label(hit)
        sources.append({
            "citation": citation,
            "source_type": source_type,
            "source": hit.source,
            "label": label,
            "chunk_id": hit.chunk_id,
            "chunk_index": hit.chunk_index,
            "chunk_start": hit.chunk_start,
            "chunk_end": hit.chunk_end,
            "score": round(hit.score, 6),
            "text": text,
            "start": hit.chunk_start,
            "end": hit.chunk_start + len(text),
        })
        context_parts.append(
            f"[{citation}]\nLoại nguồn: {source_type}\nNguồn: {hit.source}\n"
            f"Nhãn: {label}\nNội dung: {text}"
        )
    return sources, "\n\n".join(context_parts)


class RAGPipeline:
    def __init__(self, api_key: str | None = None,
                 store: PgVectorStore | None = None,
                 orchestrator: LiveDataOrchestrator | None = None,
                 router: IntentRouter | None = None):
        self.client = GeminiClient(api_key)
        self.store = store or PgVectorStore()
        self.orchestrator = orchestrator or LiveDataOrchestrator()
        self.router = router or IntentRouter()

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

    def ask(self, question: str, top_k: int = config.RETRIEVAL_DEFAULT_TOP_K,
            min_score: float = config.RETRIEVAL_DEFAULT_MIN_SCORE,
            chat_model: str = config.CHAT_MODEL,
            max_context_chars: int = 6000) -> dict:
        if not question.strip():
            raise ValueError("Câu hỏi không được để trống.")
        if top_k < 1 or top_k > config.RETRIEVAL_MAX_TOP_K:
            raise ValueError(f"top_k phải nằm trong khoảng 1-{config.RETRIEVAL_MAX_TOP_K}.")
        if not 0 <= min_score <= 1:
            raise ValueError("min_score phải nằm trong khoảng 0-1.")
        if max_context_chars < 1:
            raise ValueError("max_context_chars phải lớn hơn 0.")
        embedder = SentenceTransformerEmbedder(config.EMBED_MODEL)
        query = embedder.encode([question], task_type="RETRIEVAL_QUERY")[0]
        decision = self.router.classify(question, query=query, embedder=embedder)
        if decision.intent == "CLARIFICATION":
            return {"question": question, "answer": clarification_text(decision), "sources": []}
        if decision.intent in {"DYNAMIC_PRICE", "SHOWTIMES", "SEAT_AVAILABILITY", "MIXED"}:
            live_result = self.orchestrator.execute(decision)
            if live_result.clarification:
                if decision.intent == "MIXED" and "STATIC_RAG" in decision.sub_intents:
                    return self._answer_static(question, query, top_k, min_score, chat_model, max_context_chars)
                return {"question": question, "answer": live_result.clarification, "sources": []}
            if not live_result.sources:
                return {"question": question, "answer": config.NO_EVIDENCE, "sources": []}
            live_sources = list(live_result.sources)
            context = live_result.context
            if decision.intent == "MIXED" and "STATIC_RAG" in decision.sub_intents:
                try:
                    static_hits = _select_retrieval_hits(
                        self.store, query, top_k, min_score, config.EMBED_MODEL
                    )
                    static_sources, static_context = _format_retrieval_hits(
                        static_hits, max_context_chars, len(live_sources) + 1
                    )
                except (ValueError, RagUnavailableError):
                    # Live facts are still useful without the static part.
                    static_sources, static_context = [], ""
                live_sources.extend(static_sources)
                if static_context:
                    context = f"{context}\n\n{static_context}"
            try:
                answer = normalize_citation_groups(
                    self.client.generate(chat_model, question, context, live=True)
                )
                citation_check = validate_citations(answer, len(live_sources))
                if not citation_check.valid:
                    raise RuntimeError("Gemini trả về citation không hợp lệ.")
            except (ValueError, RuntimeError):
                # Backend facts remain usable when Gemini is unavailable or
                # returns citations outside the final context.
                answer = live_result.fallback_answer
            if live_result.notes:
                # Parts of a multi-part question that still need input.
                answer = " ".join([answer, *live_result.notes])
            return {"question": question, "answer": answer, "sources": live_sources}
        return self._answer_static(question, query, top_k, min_score, chat_model, max_context_chars)

    def _answer_static(self, question: str, query, top_k: int, min_score: float,
                       chat_model: str, max_context_chars: int) -> dict:
        hits = _select_retrieval_hits(self.store, query, top_k, min_score, config.EMBED_MODEL)
        sources, context = _format_retrieval_hits(hits, max_context_chars)
        if not sources:
            return {"question": question, "answer": config.NO_EVIDENCE, "sources": []}
        answer = normalize_citation_groups(self.client.generate(chat_model, question, context))
        citation_check = validate_citations(answer, len(sources))
        if not citation_check.valid:
            # Never expose an answer that cites a source outside the final
            # context, or presents factual content without a citation.
            LOGGER.warning(
                "Gemini answer rejected by citation guard: %s",
                ", ".join(citation_check.errors),
            )
            return {"question": question, "answer": config.NO_EVIDENCE, "sources": []}
        return {"question": question, "answer": answer, "sources": sources}

    def chunk_count(self) -> int:
        return self.store.count()
