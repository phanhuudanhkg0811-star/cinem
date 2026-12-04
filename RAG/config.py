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
               "POSTGRES_PASSWORD", "CINEM_BACKEND_BASE_URL", "CINEM_BACKEND_TIMEOUT_MS"}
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
RETRIEVAL_CANDIDATE_MULTIPLIER = 3
BACKEND_BASE_URL = os.getenv("CINEM_BACKEND_BASE_URL", "http://localhost:8080/api")
BACKEND_TIMEOUT_SECONDS = max(0.5, float(os.getenv("CINEM_BACKEND_TIMEOUT_MS", "3000")) / 1000)
ROUTER_MIN_CONFIDENCE = 0.62
ROUTER_MIN_MARGIN = 0.06
NO_EVIDENCE = "Không tìm thấy thông tin phù hợp trong dữ liệu đã lập chỉ mục."
