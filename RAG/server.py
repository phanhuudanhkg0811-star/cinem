"""HTTP server nhẹ (stdlib) cho RAGPipeline để backend/web gọi qua REST."""

from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
import json
from pathlib import Path
import threading

from . import config
from .pipeline import RAGPipeline


def make_handler(pipeline: RAGPipeline, lock: threading.Lock):
    class RAGRequestHandler(BaseHTTPRequestHandler):
        def _send_json(self, status: int, payload: dict) -> None:
            body = json.dumps(payload, ensure_ascii=False).encode("utf-8")
            self.send_response(status)
            self.send_header("Content-Type", "application/json")
            self.send_header("Content-Length", str(len(body)))
            self.end_headers()
            self.wfile.write(body)

        def do_GET(self) -> None:
            if self.path.rstrip("/") == "/health":
                try:
                    has_data = pipeline.has_data()
                except (OSError, RuntimeError, ValueError) as exc:
                    self._send_json(503, {"status": "error", "error": str(exc)})
                    return
                self._send_json(200 if has_data else 503, {
                    "status": "ok" if has_data else "not_ready",
                    "store": pipeline.store_backend,
                    "has_data": has_data,
                })
                return
            self._send_json(404, {"error": "Không tìm thấy endpoint."})

        def do_POST(self) -> None:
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

            top_k = data.get("top_k", 4)
            min_score = data.get("min_score", 0.1)
            try:
                top_k = max(1, min(10, int(top_k)))
                min_score = float(min_score)
            except (TypeError, ValueError):
                self._send_json(400, {"error": "top_k hoặc min_score không hợp lệ."})
                return

            try:
                if not pipeline.has_data():
                    self._send_json(503, {
                        "error": "Chưa có dữ liệu RAG. Hãy chạy 'python -m RAG ingest' trước."
                    })
                    return
                with lock:
                    result = pipeline.ask(question, top_k=top_k, min_score=min_score)
                self._send_json(200, result)
            except FileNotFoundError:
                self._send_json(503, {
                    "error": "Chưa có chỉ mục RAG. Hãy chạy 'python -m RAG ingest' trước."
                })
            except ValueError as exc:
                self._send_json(400, {"error": str(exc)})
            except (OSError, RuntimeError) as exc:
                self._send_json(502, {"error": str(exc)})

        def log_message(self, format: str, *args) -> None:
            # Keep server output concise; errors still surface via HTTP status.
            return

    return RAGRequestHandler


def serve(index_path: Path = config.DEFAULT_INDEX, host: str = "127.0.0.1",
          port: int = 8001, store_backend: str | None = None) -> None:
    pipeline = RAGPipeline(index_path, store_backend=store_backend)
    lock = threading.Lock()
    server = ThreadingHTTPServer((host, port), make_handler(pipeline, lock))
    print(f"RAG HTTP server đang chạy tại http://{host}:{port} (index={pipeline.index_path})")
    try:
        server.serve_forever()
    finally:
        server.server_close()
