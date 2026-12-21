"""Cấu hình dùng chung, không phụ thuộc thư mục chạy lệnh."""

import os
import re
import shlex
from pathlib import Path

ROOT = Path(__file__).resolve().parent


def load_env(paths: tuple[Path, ...], environ=None) -> None:
    """Shell > file xuất hiện trước; chỉ đọc biến RAG, không thực thi shell."""
    target = os.environ if environ is None else environ
    allowed = {"GEMINI_API_KEY", "GOOGLE_API_KEY", "RAG_EMBED_MODEL", "RAG_CHAT_MODEL",
               "RAG_EMBED_DEVICE", "RAG_EMBED_LOCAL_ONLY", "RAG_DATABASE_URL",
               "POSTGRES_HOST", "POSTGRES_PORT", "POSTGRES_DB", "POSTGRES_USER",
               "POSTGRES_PASSWORD", "CINEM_BACKEND_BASE_URL", "CINEM_BACKEND_TIMEOUT_MS",
               "RAG_REINGEST_MINUTES", "RAG_INGEST_DEBOUNCE_SECONDS", "RAG_INGEST_TOKEN"}
    for path in paths:
        if not path.is_file():
            continue
        for number, line in enumerate(path.read_text(encoding="utf-8-sig").splitlines(), 1):
            line = re.sub(r"^export\s+", "", line.strip())
            if not line or line.startswith("#") or "=" not in line:
                continue
            name, value = line.split("=", 1)
            name = name.strip()
            if name not in allowed or name in target:
                continue
            try:
                # Hỗ trợ dấu nháy và comment, giữ nguyên $VARIABLE, không expand.
                target[name] = " ".join(shlex.split(value, comments=True, posix=True))
            except ValueError:
                raise ValueError(f"Cấu hình {path.name} dòng {number} có dấu nháy không hợp lệ.") from None


load_env((ROOT / ".env", ROOT.parent / ".env"))
EMBED_MODEL = os.getenv("RAG_EMBED_MODEL", "intfloat/multilingual-e5-small")
EMBED_DEVICE = os.getenv("RAG_EMBED_DEVICE", "cpu")
EMBED_CACHE = ROOT / "storage" / "models"
EMBED_LOCAL_ONLY = os.getenv("RAG_EMBED_LOCAL_ONLY", "false").lower() in {"1", "true", "yes"}
CHAT_MODEL = os.getenv("RAG_CHAT_MODEL", "gemini-3.5-flash-lite")
RETRIEVAL_SOURCE_TYPES = ("MOVIE", "REVIEW", "KNOWLEDGE", "PRICING", "FILE")
RETRIEVAL_DEFAULT_TOP_K = 4
RETRIEVAL_MAX_TOP_K = 6
RETRIEVAL_MAX_CHUNKS_PER_SOURCE = 2
RETRIEVAL_DEFAULT_MIN_SCORE = 0.45
BACKEND_BASE_URL = os.getenv("CINEM_BACKEND_BASE_URL", "http://localhost:8080/api")
BACKEND_TIMEOUT_SECONDS = max(0.5, float(os.getenv("CINEM_BACKEND_TIMEOUT_MS", "3000")) / 1000)
ROUTER_MIN_CONFIDENCE = 0.62
ROUTER_MIN_MARGIN = 0.06
ROUTER_TITLE_TTL_SECONDS = 300
# Gemini often answers 503 when overloaded; one quick retry usually succeeds.
GEMINI_TIMEOUT_SECONDS = float(os.getenv("RAG_GEMINI_TIMEOUT_SECONDS", "20"))
GEMINI_RETRIES = int(os.getenv("RAG_GEMINI_RETRIES", "2"))
GEMINI_RETRY_BACKOFF_SECONDS = 0.7
# Whole budget for one Gemini request including retries (Backend waits 60 s
# for the full RAG answer, which may need two Gemini requests).
GEMINI_DEADLINE_SECONDS = float(os.getenv("RAG_GEMINI_DEADLINE_SECONDS", "25"))
# Keep the vector index in step with the database while the server runs:
# a periodic re-ingest (0 disables it) plus POST /ingest, which the Backend
# calls after reviews, movies or prices change. Ingest only embeds changed
# chunks, so an unchanged database costs a few reads.
REINGEST_MINUTES = max(0.0, float(os.getenv("RAG_REINGEST_MINUTES", "30")))
# Changes arriving within this window are folded into one ingest.
INGEST_DEBOUNCE_SECONDS = max(0.0, float(os.getenv("RAG_INGEST_DEBOUNCE_SECONDS", "30")))
# Shared secret for POST /ingest; empty disables the endpoint.
INGEST_TOKEN = os.getenv("RAG_INGEST_TOKEN", "").strip()
HELP_HINT = ("Bạn có thể hỏi mình về phim đang chiếu, lịch chiếu, giá vé, ghế trống "
             "hoặc chính sách đặt và đổi/hoàn vé nhé.")
NO_EVIDENCE = "Xin lỗi, mình chưa có thông tin về vấn đề này. " + HELP_HINT
