"""HTTP server nhẹ (stdlib) cho RAGPipeline để backend/web gọi qua REST."""

from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
import hmac
import json
import logging
import threading
from urllib.parse import parse_qs, urlsplit

from . import config
from .embeddings import SentenceTransformerEmbedder
from .errors import RagUnavailableError
from .pipeline import RAGPipeline
from .refresh import IndexRefresher


LOGGER = logging.getLogger(__name__)
UNAVAILABLE_MESSAGE = "CinemBot tạm thời chưa sẵn sàng. Bạn vui lòng thử lại sau."
FAILURE_MESSAGE = "CinemBot gặp lỗi khi tạo câu trả lời. Bạn vui lòng thử lại sau."


def make_handler(pipeline: RAGPipeline, refresher: IndexRefresher | None = None,
                 ingest_token: str | None = None):
    token = config.INGEST_TOKEN if ingest_token is None else ingest_token

    class RAGRequestHandler(BaseHTTPRequestHandler):
        def _send_json(self, status: int, payload: dict) -> None:
            body = json.dumps(payload, ensure_ascii=False).encode("utf-8")
            self.send_response(status)
            self.send_header("Content-Type", "application/json; charset=utf-8")
            self.send_header("Content-Length", str(len(body)))
            self.end_headers()
            self.wfile.write(body)

        def do_GET(self) -> None:
            if self.path.rstrip("/") == "/health":
                try:
                    chunk_count = pipeline.chunk_count()
                except (OSError, RuntimeError, ValueError):
                    LOGGER.exception("RAG health check failed")
                    self._send_json(503, {"status": "error", "error": UNAVAILABLE_MESSAGE})
                    return
                self._send_json(200 if chunk_count > 0 else 503, {
                    "status": "ok" if chunk_count > 0 else "not_ready",
                    "store": "pgvector",
                    "has_data": chunk_count > 0,
                    "chunk_count": chunk_count,
                })
                return
            self._send_json(404, {"error": "Không tìm thấy endpoint."})

        def _handle_ingest(self) -> None:
            """POST /ingest: the Backend reports changed data; refresh soon (202)."""

            # Disabled unless a token is configured; the token is a shared secret
            # between the Backend and RAG on the internal Docker network.
            if not token or refresher is None:
                self._send_json(404, {"error": "Không tìm thấy endpoint."})
                return
            supplied = self.headers.get("X-Ingest-Token", "")
            if not hmac.compare_digest(supplied.encode("utf-8"), token.encode("utf-8")):
                self._send_json(403, {"error": "Không có quyền yêu cầu nạp lại dữ liệu."})
                return
            # The reason comes as ?reason=... (a chunked request body has no
            # Content-Length) or in a small JSON body.
            query = parse_qs(urlsplit(self.path).query)
            reason = (query.get("reason") or ["backend"])[0].strip()[:60] or "backend"
            try:
                length = int(self.headers.get("Content-Length", "0") or 0)
            except ValueError:
                length = 0
            if 0 < length <= 4096:
                try:
                    data = json.loads(self.rfile.read(length).decode("utf-8"))
                    if isinstance(data, dict) and isinstance(data.get("reason"), str):
                        reason = data["reason"].strip()[:60] or reason
                except (UnicodeDecodeError, json.JSONDecodeError):
                    pass
            scheduled = refresher.request(reason)
            self._send_json(202, {"status": "scheduled" if scheduled else "already_scheduled"})

        def do_POST(self) -> None:
            if urlsplit(self.path).path.rstrip("/") == "/ingest":
                self._handle_ingest()
                return
            if self.path.rstrip("/") != "/ask":
                self._send_json(404, {"error": "Không tìm thấy endpoint."})
                return

            try:
                length = int(self.headers.get("Content-Length", "0"))
            except ValueError:
                self._send_json(400, {"error": "Content-Length không hợp lệ."})
                return

            if length <= 0 or length > 65536:
                self._send_json(400, {"error": "Payload không hợp lệ hoặc quá lớn."})
                return

            try:
                raw = self.rfile.read(length).decode("utf-8")
                data = json.loads(raw)
            except (UnicodeDecodeError, json.JSONDecodeError):
                self._send_json(400, {"error": "JSON không hợp lệ."})
                return

            if not isinstance(data, dict):
                self._send_json(400, {"error": "Body phải là JSON object."})
                return

            question = data.get("question", "")
            if not isinstance(question, str) or not question.strip():
                self._send_json(400, {"error": "Câu hỏi không được để trống."})
                return

            history = data.get("history")
            if history is not None and not isinstance(history, list):
                self._send_json(400, {"error": "history phải là danh sách {role, content}."})
                return

            top_k = data.get("top_k", config.RETRIEVAL_DEFAULT_TOP_K)
            min_score = data.get("min_score", config.RETRIEVAL_DEFAULT_MIN_SCORE)
            try:
                top_k = int(top_k)
                min_score = float(min_score)
            except (TypeError, ValueError):
                self._send_json(400, {"error": "top_k hoặc min_score không hợp lệ."})
                return

            try:
                if not 1 <= top_k <= config.RETRIEVAL_MAX_TOP_K or not 0 <= min_score <= 1:
                    self._send_json(400, {
                        "error": f"top_k phải nằm trong khoảng 1-{config.RETRIEVAL_MAX_TOP_K} "
                                 "và min_score trong khoảng 0-1."
                    })
                    return
                result = pipeline.ask(question, top_k=top_k, min_score=min_score, history=history)
                self._send_json(200, result)
            except RagUnavailableError:
                # Details (hosts, users, configuration) stay in the server log.
                LOGGER.exception("RAG dependency unavailable")
                self._send_json(503, {"error": UNAVAILABLE_MESSAGE})
            except ValueError as exc:
                self._send_json(400, {"error": str(exc)})
            except (OSError, RuntimeError):
                LOGGER.exception("RAG answer generation failed")
                self._send_json(502, {"error": FAILURE_MESSAGE})

        def log_message(self, format: str, *args) -> None:
            # Keep server output concise; errors still surface via HTTP status.
            return

    return RAGRequestHandler


def _warm_up_embedder() -> None:
    """Load the embedding model now so the first question is not slowed by it."""

    try:
        SentenceTransformerEmbedder(config.EMBED_MODEL).encode(["khởi động"], task_type="RETRIEVAL_QUERY")
        LOGGER.info("Embedding model loaded")
    except Exception:  # The first request will load it (and report errors) instead.
        LOGGER.warning("Embedding warm-up failed", exc_info=True)


def serve(host: str = "127.0.0.1", port: int = 8001) -> None:
    logging.basicConfig(level=logging.INFO, format="%(asctime)s %(levelname)s %(name)s: %(message)s")
    pipeline = RAGPipeline()
    threading.Thread(target=_warm_up_embedder, name="embedder-warmup", daemon=True).start()
    refresher = IndexRefresher(pipeline)
    refresher.start()
    server = ThreadingHTTPServer((host, port), make_handler(pipeline, refresher))
    print(f"RAG HTTP server đang chạy tại http://{host}:{port} (store=postgresql:knowledge_embeddings)")
    print(f"Tự nạp lại dữ liệu: mỗi {config.REINGEST_MINUTES:g} phút"
          if config.REINGEST_MINUTES > 0 else "Tự nạp lại dữ liệu định kỳ: tắt", flush=True)
    print("POST /ingest: " + ("bật" if config.INGEST_TOKEN else "tắt (chưa đặt RAG_INGEST_TOKEN)"), flush=True)
    try:
        server.serve_forever()
    finally:
        refresher.stop()
        server.server_close()
