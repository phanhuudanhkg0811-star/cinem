"""Luồng ingest -> retrieve -> generate có nguồn trích dẫn."""

from pathlib import Path
from datetime import datetime
import logging
import re
from zoneinfo import ZoneInfo

from . import config
from .citations import normalize_citation_groups, validate_citations
from .database import load_database_documents
from .documents import Document, load_documents, split_documents
from .embeddings import SentenceTransformerEmbedder
from .errors import RagUnavailableError
from .gemini import GeminiClient
from .live import LiveDataOrchestrator
from .catalog import build_catalog_source, build_schedule_source, day_window, wants_reviews
from .router import MOVIE_LIST, OTHER, IntentRouter, clarification_text, fold, small_talk_kind
from .smalltalk import CANNED_ONLY, canned_reply, is_safe_reply
from .store import PgVectorStore, SearchHit, source_type_for_source


VN = ZoneInfo("Asia/Ho_Chi_Minh")
LOGGER = logging.getLogger(__name__)
MAX_HISTORY_CHARS = 500
# Turns (user + assistant) given to Gemini as conversation context: the last 10 exchanges.
MAX_HISTORY_MESSAGES = 20


def clean_history(history) -> list[dict]:
    """Keep the last few well-formed {role, content} turns, each truncated."""

    if not isinstance(history, list):
        return []
    turns = []
    for item in history:
        if not isinstance(item, dict):
            continue
        role, content = item.get("role"), item.get("content")
        if role in {"user", "assistant"} and isinstance(content, str) and content.strip():
            turns.append({"role": role, "content": content.strip()[:MAX_HISTORY_CHARS]})
    return turns[-MAX_HISTORY_MESSAGES:]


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


# Sentinel the static prompt asks Gemini to return when the context does not
# answer the message at all.
NO_ANSWER_TOKEN = "NO_ANSWER"
_NO_DATA = re.compile(
    r"(?<!\w)(?:chua|khong)(?: co)? du (?:du lieu|thong tin)"
    r"|(?<!\w)(?:chua|khong) co (?:du lieu|thong tin)"
    r"|(?<!\w)(?:chua|khong) du de (?:tra loi|xac dinh)"
    r"|(?<!\w)khong tim thay (?:du lieu|thong tin)"
    r"|(?<!\w)(?:du lieu|thong tin|nguon)(?: hien tai| hien co)? (?:chua|khong) (?:chua|co|de cap|neu)"
    r"|(?<!\w)(?:khong|chua) duoc de cap"
)
_ONE_CITATION = r"\[\s*\d+(?:\s*,\s*\d+)*\s*\]"
# A run such as "[1], [2] và [3]" is removed as a whole.
_CITATION_TOKEN = re.compile(rf"\s*{_ONE_CITATION}(?:\s*(?:,|;|và|and)?\s*{_ONE_CITATION})*")
_SENTENCE_END = re.compile(r"[.!?](?:\s|$)")
_NO_DATA_MAX_CHARS = 300


def _strip_citations(answer: str) -> str:
    text = _CITATION_TOKEN.sub("", answer)
    text = re.sub(r"\s+([.,;!?])", r"\1", text)
    return " ".join(text.split())


_NO_ANSWER_PREFIX = re.compile(rf"^\W*{NO_ANSWER_TOKEN}\W*", re.IGNORECASE)


def split_no_answer(answer: str) -> tuple[bool, str]:
    """Return (True, chatbot reply after the sentinel) when Gemini answered NO_ANSWER."""

    match = _NO_ANSWER_PREFIX.match(answer or "")
    if not match:
        return False, ""
    return True, answer[match.end():].strip()


def is_no_data_answer(answer: str) -> bool:
    """True when the whole answer only says the data is missing.

    Longer answers that give facts and mention one missing detail are left to
    the normal citation guard.
    """

    text = _strip_citations(answer or "")
    if not text or len(text) > _NO_DATA_MAX_CHARS:
        return False
    if len(_SENTENCE_END.findall(text)) > 2:
        return False
    return bool(_NO_DATA.search(fold(text)))


class RAGPipeline:
    def __init__(self, api_key: str | None = None,
                 store: PgVectorStore | None = None,
                 orchestrator: LiveDataOrchestrator | None = None,
                 router: IntentRouter | None = None):
        self.client = GeminiClient(api_key)
        self.store = store or PgVectorStore()
        self.orchestrator = orchestrator or LiveDataOrchestrator()
        # Known movie titles let the router resolve movie_id directly; stores
        # without a movies table (tests, fakes) fall back to the regex.
        self.router = router or IntentRouter(movie_titles=getattr(self.store, "movie_titles", None))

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

    def refresh_index(self, wait: bool = True, **ingest_options) -> dict | None:
        """Ingest while holding the shared ingest lock.

        Returns the ingest stats, or ``None`` when ``wait`` is off and another
        ingest (CLI, container start, an earlier refresh) is still running.
        """

        lock = getattr(self.store, "ingest_lock", None)
        if lock is None:  # Stores without PostgreSQL (tests, fakes).
            return self.ingest(**ingest_options)
        with lock(wait=wait) as acquired:
            if not acquired:
                return None
            return self.ingest(**ingest_options)

    def ask(self, question: str, top_k: int = config.RETRIEVAL_DEFAULT_TOP_K,
            min_score: float = config.RETRIEVAL_DEFAULT_MIN_SCORE,
            chat_model: str = config.CHAT_MODEL,
            max_context_chars: int = 6000, history: list[dict] | None = None) -> dict:
        """Answer ``question``; ``history`` is the earlier chat as {role, content} turns."""

        if not question.strip():
            raise ValueError("Câu hỏi không được để trống.")
        if top_k < 1 or top_k > config.RETRIEVAL_MAX_TOP_K:
            raise ValueError(f"top_k phải nằm trong khoảng 1-{config.RETRIEVAL_MAX_TOP_K}.")
        if not 0 <= min_score <= 1:
            raise ValueError("min_score phải nằm trong khoảng 0-1.")
        if max_context_chars < 1:
            raise ValueError("max_context_chars phải lớn hơn 0.")
        turns = clean_history(history)
        kind = small_talk_kind(question)
        if kind:
            # Same check the router runs first; done here too so small talk
            # needs no embedding.
            return self._answer_other(question, kind, chat_model, turns)
        embedder = SentenceTransformerEmbedder(config.EMBED_MODEL)
        query = embedder.encode([question], task_type="RETRIEVAL_QUERY")[0]
        decision = self.router.classify(
            question, query=query, embedder=embedder,
            history=[turn["content"] for turn in turns if turn["role"] == "user"],
        )
        # Only pass the conversation when there is one, so single questions keep
        # exactly the same Gemini request as before.
        generate_options = {"history": turns} if turns else {}
        if decision.intent == OTHER:
            return self._answer_other(question, decision.entities.get("other_kind", "chitchat"),
                                      chat_model, turns)
        if decision.intent == "CLARIFICATION":
            return {"question": question, "answer": clarification_text(decision), "sources": []}
        has_movie = any(decision.entities.get(key) for key in ("movie", "movie_id", "showtime_id"))
        if (decision.intent == MOVIE_LIST and decision.entities.get("date")) or (
                decision.intent == "SHOWTIMES" and not has_movie):
            # "Hôm nay chiếu phim nào?", "lịch chiếu tối mai": the real showtimes
            # of that day for every movie, not the movie status.
            day = decision.entities.get("date") or datetime.now(VN).date().isoformat()
            return self._answer_schedule(question, day, chat_model, generate_options)
        if decision.intent == MOVIE_LIST:
            return self._answer_catalog(question, query, top_k, min_score, chat_model,
                                        max_context_chars, generate_options)
        hint = decision.entities.get("search_hint")
        if hint:
            # A follow-up such as "còn phim B thì sao?" searches with the
            # inherited movie/attribute, not with the bare question.
            query = embedder.encode([f"{question} {hint}"], task_type="RETRIEVAL_QUERY")[0]
        if decision.intent in {"DYNAMIC_PRICE", "SHOWTIMES", "SEAT_AVAILABILITY", "MIXED"}:
            live_result = self.orchestrator.execute(decision)
            if live_result.clarification:
                if decision.intent == "MIXED" and "STATIC_RAG" in decision.sub_intents:
                    return self._answer_static(question, query, top_k, min_score, chat_model,
                                               max_context_chars, generate_options)
                return {"question": question, "answer": live_result.clarification, "sources": []}
            if not live_result.sources:
                return {"question": question, "answer": config.NO_EVIDENCE, "sources": []}
            live_sources = list(live_result.sources)
            context = live_result.context
            if decision.intent == "MIXED" and "STATIC_RAG" in decision.sub_intents:
                static_query = decision.entities.get("static_query")
                if static_query:
                    query = embedder.encode([static_query], task_type="RETRIEVAL_QUERY")[0]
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
                    self.client.generate(chat_model, question, context, live=True, **generate_options)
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
        return self._answer_static(question, query, top_k, min_score, chat_model,
                                   max_context_chars, generate_options)

    def _answer_other(self, question: str, kind: str, chat_model: str,
                      turns: list[dict], fallback: str | None = None) -> dict:
        """OTHER intent: Gemini answers as the cinema chatbot, without sources.

        Falls back to a canned reply when Gemini fails or its reply looks like
        it states facts it was never given.
        """

        answer = fallback or canned_reply(kind)
        if kind not in CANNED_ONLY:
            options = {"history": turns} if turns else {}
            try:
                generated = self.client.generate(chat_model, question, "", other=True, **options)
            except (ValueError, RuntimeError, OSError) as error:
                LOGGER.warning("OTHER reply failed (%s); using the fallback reply", error)
                generated = ""
            if is_safe_reply(generated):
                answer = generated.strip()
            elif generated:
                LOGGER.warning("OTHER reply rejected; using the canned reply")
        return {"question": question, "answer": answer, "sources": []}

    def _answer_schedule(self, question: str, day: str, chat_model: str,
                         generate_options: dict | None = None) -> dict:
        """List every movie with bookable showtimes on ``day`` (SHOWTIME_LIST)."""

        window = day_window(day)
        try:
            rows = self.store.showtimes_between(*window) if window else []
        except Exception:  # noqa: BLE001 - the database is the only source for this answer
            LOGGER.warning("Showtimes unavailable for %s", day, exc_info=True)
            return {"question": question, "sources": [],
                    "answer": "Mình chưa tra được lịch chiếu lúc này, bạn thử lại sau ít phút nhé."}
        source, fallback = build_schedule_source(question, day, rows)
        context = (f"[1]\nLoại nguồn: SHOWTIME_LIST\nNguồn: {source['source']}\n"
                   f"Nhãn: {source['label']}\nNội dung: {source['text']}")
        try:
            answer = normalize_citation_groups(
                self.client.generate(chat_model, question, context, live=True, **(generate_options or {}))
            )
            if not validate_citations(answer, 1).valid:
                raise RuntimeError("Gemini trả về citation không hợp lệ.")
        except (ValueError, RuntimeError):
            answer = fallback
        return {"question": question, "answer": answer, "sources": [source]}

    def _answer_catalog(self, question: str, query, top_k: int, min_score: float,
                        chat_model: str, max_context_chars: int,
                        generate_options: dict | None = None) -> dict:
        """Answer list questions from every movie row instead of top-k chunks."""

        generate_options = generate_options or {}
        try:
            rows = self.store.movie_catalog()
        except Exception:  # noqa: BLE001 - fall back to retrieval when the catalog is unreachable
            LOGGER.warning("Movie catalog unavailable; answering MOVIE_LIST from retrieval", exc_info=True)
            return self._answer_static(question, query, top_k, min_score, chat_model,
                                       max_context_chars, generate_options)
        source, fallback = build_catalog_source(question, rows)
        sources = [source]
        context = (f"[1]\nLoại nguồn: MOVIE_LIST\nNguồn: {source['source']}\n"
                   f"Nhãn: {source['label']}\nNội dung: {source['text']}")
        if wants_reviews(question):
            try:
                hits = _select_retrieval_hits(self.store, query, top_k, min_score, config.EMBED_MODEL)
                review_sources, review_context = _format_retrieval_hits(hits, max_context_chars, 2)
            except (ValueError, RagUnavailableError):
                review_sources, review_context = [], ""
            sources.extend(review_sources)
            if review_context:
                context = f"{context}\n\n{review_context}"
        try:
            answer = normalize_citation_groups(
                self.client.generate(chat_model, question, context, live=True, **generate_options)
            )
            if not validate_citations(answer, len(sources)).valid:
                raise RuntimeError("Gemini trả về citation không hợp lệ.")
        except (ValueError, RuntimeError):
            answer = fallback
        return {"question": question, "answer": answer, "sources": sources}

    def _answer_static(self, question: str, query, top_k: int, min_score: float,
                       chat_model: str, max_context_chars: int,
                       generate_options: dict | None = None) -> dict:
        hits = _select_retrieval_hits(self.store, query, top_k, min_score, config.EMBED_MODEL)
        sources, context = _format_retrieval_hits(hits, max_context_chars)
        if not sources:
            # Nothing in the knowledge base is close ("tôi là Thắng"): treat it
            # as OTHER and let Gemini reply as the chatbot instead of an error.
            return self._answer_other(question, "unmatched", chat_model,
                                      (generate_options or {}).get("history") or [])
        answer = normalize_citation_groups(
            self.client.generate(chat_model, question, context, **(generate_options or {}))
        )
        history = (generate_options or {}).get("history") or []
        no_answer, reply = split_no_answer(answer)
        if no_answer:
            # The chunks do not answer the message; Gemini already wrote a
            # chatbot reply after the sentinel. Only if that is missing or looks
            # like it states facts is a separate OTHER request made.
            if is_safe_reply(reply):
                return {"question": question, "answer": reply, "sources": []}
            return self._answer_other(question, "unmatched", chat_model, history)
        if is_no_data_answer(answer):
            # The retrieved chunks do not answer it ("tôi là Thắng", "kể chuyện
            # cười"): reply as the chatbot (OTHER). If that fails, the honest
            # "not enough data" text is shown without its misleading citations.
            return self._answer_other(question, "unmatched", chat_model, history,
                                      fallback=f"{_strip_citations(answer)} {config.HELP_HINT}")
        citation_check = validate_citations(answer, len(sources))
        if citation_check.errors == ("missing_citation",):
            # Gemini cited nothing, so the chunks did not support any answer.
            LOGGER.info("Uncited static answer; answering as OTHER")
            return self._answer_other(question, "unmatched", chat_model, history)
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
