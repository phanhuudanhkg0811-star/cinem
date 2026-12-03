"""CLI: python3 -m RAG ingest | ask | chat."""

import argparse
import json
import sys
from pathlib import Path

from . import config
from .pipeline import RAGPipeline
from .server import serve


def build_parser() -> argparse.ArgumentParser:
    parser = argparse.ArgumentParser(description="RAG hỏi đáp dữ liệu phim và đánh giá từ PostgreSQL")
    subparsers = parser.add_subparsers(dest="command", required=True)
    ingest = subparsers.add_parser("ingest", help="Đọc phim và đánh giá từ PostgreSQL rồi thay thế chỉ mục")
    ingest.add_argument("--data", type=Path, help="Tùy chọn: nạp file/thư mục thay cho database")
    ingest.add_argument("--embedding-model", default=config.EMBED_MODEL)
    ingest.add_argument("--chunk-size", type=int, default=1000)
    ingest.add_argument("--overlap", type=int, default=150)
    ask = subparsers.add_parser("ask", help="Hỏi một câu")
    ask.add_argument("question")
    chat = subparsers.add_parser("chat", help="Hỏi liên tục; mỗi câu độc lập")
    serve_cmd = subparsers.add_parser("serve", help="Chạy HTTP API server cho backend/web")
    serve_cmd.add_argument("--host", default="127.0.0.1")
    serve_cmd.add_argument("--port", type=int, default=8001)
    for command in (ingest, ask, chat, serve_cmd):
        command.add_argument("--index", type=Path, default=config.DEFAULT_INDEX)
        command.add_argument("--store", choices=("pgvector", "json"),
                             help="Kho vector; mặc định pgvector với index mặc định và JSON với đường dẫn tùy chọn")
    for command in (ask, chat):
        command.add_argument("--chat-model", default=config.CHAT_MODEL)
        command.add_argument("--top-k", type=int, default=4)
        command.add_argument("--min-score", type=float, default=0.1)
        command.add_argument("--max-context-chars", type=int, default=6000)
        command.add_argument("--json", action="store_true", help="Xuất kết quả dạng JSON")
    return parser


def display(result: dict, as_json: bool) -> None:
    if as_json:
        print(json.dumps(result, ensure_ascii=False, indent=2))
        return
    print(result["answer"])
    for source in result["sources"]:
        print(f"  [{source['citation']}] {source['source']} "
              f"(ký tự {source['start']}:{source['end']}, score={source['score']:.3f})")


def main(argv: list[str] | None = None) -> int:
    args = build_parser().parse_args(argv)
    try:
        pipeline = RAGPipeline(args.index, store_backend=args.store)
        if args.command == "ingest":
            result = pipeline.ingest(args.data, embedding_model=args.embedding_model,
                                     chunk_size=args.chunk_size, overlap=args.overlap)
            print(json.dumps(result, ensure_ascii=False, indent=2))
        elif args.command == "serve":
            serve(index_path=args.index, host=args.host, port=args.port,
                  store_backend=args.store)
        else:
            options = {"top_k": args.top_k, "min_score": args.min_score,
                       "chat_model": args.chat_model,
                       "max_context_chars": args.max_context_chars}
            if args.command == "ask":
                display(pipeline.ask(args.question, **options), args.json)
            else:
                print("Nhập câu hỏi; /exit để thoát. Mỗi câu được tra cứu độc lập.", file=sys.stderr)
                while True:
                    try:
                        question = input("Bạn: ").strip()
                    except EOFError:
                        break
                    if question.lower() in {"/exit", "/quit"}:
                        break
                    if question:
                        display(pipeline.ask(question, **options), args.json)
    except (OSError, ValueError, RuntimeError) as exc:
        print(f"Lỗi: {exc}", file=sys.stderr)
        return 1
    except KeyboardInterrupt:
        return 130
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
