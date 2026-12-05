# UC06 – Chuyển RAG từ index.json sang PostgreSQL + pgvector

**Base branch:** `dev` (`2830959`). **Work branch:** `feat/db-pgvector-rag`. **PR target:** `dev`.

**Mục tiêu:** Lưu chunk + embedding trong PostgreSQL (pgvector, HNSW cosine) thay cho
`RAG/storage/index.json`; mở rộng nguồn tri thức; đóng gói RAG vào Docker Compose; đồng bộ tài liệu.

**Trạng thái theo code hiện tại (05/12/2026):** Phần lõi Database và RAG Python đã được triển khai.
RAG hiện chạy độc lập bằng `python -m RAG serve`, dùng PostgreSQL/pgvector làm vector store duy nhất,
đã có định tuyến giữa static RAG và dữ liệu động từ Backend, citation guard, cùng bộ lọc không index phim
`ARCHIVED`. Phase Docker hóa RAG và job RAG trong CI **chưa được triển khai**. Các mục đánh dấu trong plan
dưới đây phản ánh trạng thái as-built này; phần header `Base branch` vẫn giữ để truy nguyên kế hoạch gốc.

**Quyết định đã chốt**

| Hạng mục | Lựa chọn |
|---|---|
| Embedding model | `intfloat/multilingual-e5-small`, **384 chiều** (giữ như code hiện tại) |
| Nguồn RAG | `movies`, `movie_reviews`, `knowledge_documents` (POLICY/FAQ/THEATER_INFO/PRICING_INFO), giá vé sinh từ `pricing_base_matrix` + `pricing_rules` đang hoạt động |
| Không đưa vào RAG | Suất chiếu, ghế trống (dữ liệu động — để API backend xử lý) |
| Kho vector | Bảng `knowledge_embeddings` trong `cinem_db`, cột `vector(384)`, index HNSW `vector_cosine_ops` |
| Chat model | Gemini (giữ nguyên `RAG/gemini.py`) |

---

## Baseline của kế hoạch gốc (đã được xử lý)

1. ✅ `docker-compose.yml` đã dùng `pgvector/pgvector:pg16`. Migration fail-fast nếu extension
   `vector` không có; không còn fallback text cho vector.
2. ✅ Schema chính thức là `vector(384)`, khớp `intfloat/multilingual-e5-small`; migration từ chối
   tự động xóa embedding cũ nếu bảng đang có dữ liệu.
3. ✅ RAG đọc `movies`, `movie_reviews`, `knowledge_documents`, `pricing_base_matrix` và các
   `pricing_rules` đang hiệu lực; mỗi nhóm có source/type ổn định.
4. ✅ `RAGPipeline` không còn đọc `index.json`. `PgVectorStore` tìm kiếm bằng cosine trong
   PostgreSQL; HTTP server dùng `ThreadingHTTPServer` và mỗi thao tác DB mở kết nối riêng.
5. ✅ Seed/migration đã có FAQ và PRICING_INFO; pricing document được sinh trực tiếp từ bảng giá
   và rule đang hoạt động, không sao chép số tiền vào knowledge document.
6. ✅ Python RAG đã đọc/ghi `knowledge_embeddings` qua `RAG/database.py`, `RAG/store.py` và
   `RAG/pipeline.py`. Phim `ARCHIVED` bị loại khỏi static ingestion; `RAG/tests/` có test tương ứng.

Các mục trên là lịch sử lý do hình thành plan, không còn là TODO của phần lõi UC06. Phần còn thiếu
được ghi rõ ở Phase 3 và Phase 4.

---

## Phase 1 — Database (commit scope `db`) — ✅ Đã triển khai

### 1.1 Đổi image PostgreSQL — ✅ Đã triển khai
- `docker-compose.yml`: `postgres:16-alpine` → `pgvector/pgvector:pg16`.
- Lưu ý: image mới dựa trên Debian (glibc) còn alpine dùng musl → collation khác nhau, index
  text cũ có thể sai thứ tự. **Bắt buộc reset volume**: `make db-reset` → `make db-seed`
  (→ `make db-seed-analytics` nếu cần). Backup trước nếu có dữ liệu tự tạo:
  `docker compose exec -T postgres pg_dump -U cinem_user cinem_db > backup.sql`.

### 1.2 Migration mới `supabase/migrations/20261203000000_rag_pgvector_384.sql` — ✅ Đã triển khai
- `CREATE EXTENSION IF NOT EXISTS vector;` — **không** bọc `EXCEPTION`: thiếu pgvector phải báo lỗi rõ.
- `DROP TABLE IF EXISTS knowledge_embeddings;` (bảng hiện rỗng, kiểu sai, không ai dùng).
- Tạo lại:

  ```sql
  CREATE TABLE knowledge_embeddings (
      id              BIGSERIAL PRIMARY KEY,
      source_type     VARCHAR(20)  NOT NULL
                      CHECK (source_type IN ('MOVIE','REVIEW','KNOWLEDGE','PRICING','FILE')),
      source          VARCHAR(255) NOT NULL,   -- vd: database:movie_reviews/57
      chunk_index     INT          NOT NULL,
      chunk_start     INT          NOT NULL,
      chunk_end       INT          NOT NULL,
      chunk_content   TEXT         NOT NULL,
      content_hash    CHAR(64)     NOT NULL,   -- sha256(model + chunk_content)
      embedding       vector(384)  NOT NULL,
      embedding_model VARCHAR(100) NOT NULL,
      created_at      TIMESTAMPTZ  NOT NULL DEFAULT CURRENT_TIMESTAMP,
      CONSTRAINT uk_knowledge_embeddings_chunk UNIQUE (source, chunk_index)
  );
  CREATE INDEX idx_knowledge_embeddings_hnsw
      ON knowledge_embeddings USING hnsw (embedding vector_cosine_ops);
  CREATE INDEX idx_knowledge_embeddings_source_type ON knowledge_embeddings (source_type);
  ```
- Không dùng khóa ngoại tới `movies`/`movie_reviews` vì một bảng phục vụ nhiều nguồn
  (kể cả giá vé sinh tự động, file); việc xóa vector mồ côi do bước đồng bộ ở 2.3 đảm nhận.
- `initial_schema.sql` **không sửa** (migration đã chạy thì không sửa).

### 1.3 Seed nội dung tri thức (`supabase/seeds/demo-data.sql`) — ✅ Đã triển khai
- Thêm 4–6 dòng **FAQ** dựa trên tính năng đã có: quên vé/QR không quét được (UC15),
  phương thức thanh toán, đặt vé nhóm (UC08), đổi điểm Cinem Rewards (UC10), đặt bắp nước (UC16).
- Thêm 1–2 dòng **PRICING_INFO** chỉ mô tả *quy tắc* bằng lời (vd. giờ cao điểm, ghế VIP/Sweetbox),
  **không ghi số tiền** — số tiền lấy từ bảng giá ở 2.2 để không lệch khi admin đổi giá.
- ⚠️ Nội dung FAQ/PRICING_INFO cần nhóm duyệt lại cho đúng nghiệp vụ.

**Kiểm tra Phase 1 hiện tại**
- `make db-check-rag-pgvector` xác nhận extension, kiểu `vector(384)` và HNSW trên Compose PostgreSQL.
- Khi volume cũ tồn tại, phải chạy reset/migration theo hướng dẫn; init script Docker không tự chạy lại
  trên volume đã khởi tạo.

---

## Phase 2 — RAG Python (commit scope `be`) — ✅ Đã triển khai

### 2.1 `RAG/store.py` → `PgVectorStore` — ✅ Đã triển khai
- Bỏ `VectorStore` JSON (`save`/`load`). Dùng `psycopg` sẵn có; vector truyền dạng chuỗi
  `'[0.01,-0.03,…]'::vector` → **không thêm dependency**.
- Embedder hiện vẫn giữ `Vector = dict[str, float]` để tương thích API nội bộ; `PgVectorStore` kiểm tra
  đủ 384 chiều, giá trị hữu hạn và chuyển vector có thứ tự thành literal pgvector khi ghi/truy vấn.
  Store cũng chấp nhận `list`/`tuple` ở biên dữ liệu.
- `search(query_vector, top_k, min_score, model)`:

  ```sql
  SELECT source, chunk_content, chunk_start, chunk_end,
         1 - (embedding <=> %(q)s::vector) AS score
  FROM knowledge_embeddings
  WHERE embedding_model = %(model)s
  ORDER BY embedding <=> %(q)s::vector
  LIMIT %(k)s;
  ```
  Lọc theo `embedding_model`, `source_type`, `top_k` và `min_score`; trả lỗi rõ ràng nếu bảng chưa ingest
  hoặc không có vector phù hợp với model cấu hình.
- Kết nối mở theo từng request (`psycopg.connect`), dùng lại `_connection_settings()` từ `database.py`.

### 2.2 `RAG/database.py` — thêm nguồn — ✅ Đã triển khai
- Giữ `movies`, `movie_reviews` (gán `source_type` MOVIE/REVIEW).
- Thêm `knowledge_documents` → `"Danh mục: {category}\nTiêu đề: {title}\n{content}"`, source
  `database:knowledge_documents/{id}`, type KNOWLEDGE.
- Thêm bảng giá: đọc `pricing_base_matrix` (room_type × seat_type → amount) và các `pricing_rules`
  `is_active` còn hiệu lực → sinh 1 tài liệu "Bảng giá vé cơ bản" + 1 tài liệu/quy tắc, type PRICING.
  (Đọc cột thực tế của `pricing_rules` sau migration `20261106000001_flexible_pricing.sql` khi code.)
- `Document` thêm trường `source_type`.

### 2.3 `RAG/pipeline.py` — ingest thành đồng bộ tăng dần — ✅ Đã triển khai
- Đọc tài liệu → chunk → tính `content_hash` từng chunk.
- So với DB: chunk có `(source, chunk_index, content_hash)` trùng thì **bỏ qua, không encode lại**;
  chunk mới/đổi thì encode rồi upsert; chunk có `source` không còn tồn tại thì `DELETE`.
- Toàn bộ ghi DB trong **một transaction** → lỗi giữa chừng không làm hỏng dữ liệu đang dùng.
- Kết quả trả về: số tài liệu theo loại, số chunk mới/giữ nguyên/xóa.
- `ask()`: không còn load file; encode câu hỏi (model đã `lru_cache`) → `PgVectorStore.search` → Gemini.

### 2.4 CLI & server — ✅ Đã triển khai
- `RAG/__main__.py`: bỏ `--index`; `--data` vẫn nạp file nhưng ghi vào bảng với type FILE.
- `RAG/server.py`: health check trả trạng thái theo kết nối DB và `chunk_count`; HTTP server dùng
  `ThreadingHTTPServer`, mỗi request dùng pipeline/store và kết nối DB riêng.
- `RAG/config.py`: bỏ `DEFAULT_INDEX`; giữ `EMBED_CACHE` cho model.

### 2.5 Tests `RAG/tests/` — ✅ Phần unit/regression đã triển khai
- Bộ test hiện tại bao phủ vector literal, source/type, đồng bộ tăng dần, pricing documents,
  citation guard, router static/live, HTTP error contract và bộ lọc phim `ARCHIVED`.
- Integration test thật với Postgres chỉ chạy khi có `RAG_TEST_DATABASE_URL`; nếu không có biến này
  thì test được skip để CI không phụ thuộc database ngoài.

**Kiểm tra Phase 2 hiện tại**
- `python -m pytest RAG/tests` hoặc `python -m unittest discover -s RAG/tests -v`.
- `python -m RAG ingest` lần đầu tạo snapshot từ database; lần chạy lại chỉ encode chunk mới/thay đổi
  và xóa chunk stale.
- `python -m RAG ask ... --json` trả `question`, `answer`, `sources`; static answer bị từ chối nếu
  citation không hợp lệ hoặc không có evidence.
- Hỏi thử: "Vé có hoàn tiền không?", "Khán giả nói gì về Mai?", "Ghế VIP phòng IMAX bao nhiêu tiền?",
  "Con 10 tuổi xem Exhuma được không?" → có citation đúng nguồn.
- `EXPLAIN` truy vấn tìm kiếm: với ~50 dòng planner có thể chọn Seq Scan (đúng, vì bảng nhỏ);
  để chứng minh HNSW hoạt động: `SET enable_seqscan = off;` rồi `EXPLAIN` → thấy `Index Scan using idx_knowledge_embeddings_hnsw`.

---

## Phase 3 — Docker hóa RAG (commit scope `be`) — ⏳ Chưa triển khai

- Dự kiến khi triển khai: `RAG/Dockerfile`: `python:3.11-slim`; cài PyTorch **bản CPU**
  (`--index-url https://download.pytorch.org/whl/cpu`) trước, rồi `pip install -r requirements.txt`;
  `CMD python -m RAG serve --host 0.0.0.0 --port 8001`.
- Chưa có `RAG/Dockerfile`, `.dockerignore` hoặc service `rag` trong `docker-compose.yml`. Compose hiện
  chỉ chạy PostgreSQL/Redis/Backend/Frontend; RAG HTTP server phải khởi động riêng bằng CLI.
- Khi triển khai, `docker-compose.yml` sẽ thêm service `rag`:
  - `env_file: .env`; `POSTGRES_HOST=postgres`, `POSTGRES_PORT=5432`.
  - Volume `rag_models` → thư mục cache model (tải e5-small một lần).
  - `depends_on: postgres (service_healthy)`; healthcheck gọi `GET /health`.
  - `backend`: thêm `RAG_BASE_URL=http://rag:8001`, `depends_on: rag`.
- `Makefile`: `rag-ingest` (`docker compose run --rm rag python -m RAG ingest`), `dev-rag` (chạy ngoài Docker).
- `.env.example` gốc: thêm `GEMINI_API_KEY` (giá trị mẫu, không phải key thật).

**Kiểm tra Phase 3 khi triển khai**
- `make db-reset && make db-seed && docker compose up -d --build && make rag-ingest`.
- Backend trong container gọi được RAG qua `http://rag:8001`; chat từ frontend trả lời có citation.

---

## Phase 4 — CI & tài liệu (commit scope `docs` / `chore`) — 🟡 Đã làm một phần

- ✅ Đã cập nhật: `RAG/README.md`, `docs/design/architecture.md` và `docs/TEAM_TASK_ALLOCATION.md`
  theo pgvector 384, model local và các nguồn hiện tại.
- ⏳ Chưa cập nhật đồng bộ: `.github/workflows/ci-dev.yml` chưa có job RAG; `docs/REMAINING_USE_CASES_PLAN.md`
  vẫn ghi UC06 là 0%; Makefile hiện có kiểm tra pgvector nhưng chưa có `rag-ingest`/`dev-rag`.
- ⏳ `AGENTS.md` và tài liệu triển khai Docker chỉ nên cập nhật sau khi Phase 3 thực sự được xây dựng;
  không ghi `rag` là service Compose khi code hiện tại chưa có service đó.

---

## Các mốc commit chính đã có trong implementation

1. `feat(db): add pgvector 384-dimensional embedding storage`
2. `feat(be): add PostgreSQL vector store for RAG`
3. `feat(be): route RAG pipeline through PostgreSQL vector storage`
4. `feat(be): add incremental pgvector RAG synchronization`
5. `refactor(be): complete PostgreSQL RAG cutover`
6. `feat(rag): add hybrid routing for live backend data`
7. `fix(rag): exclude archived movies from static ingestion`

Phase 3 Docker hóa và job RAG trong CI chưa có commit tương ứng; không đánh dấu hoàn thành chỉ dựa trên
plan cũ.

## Ước lượng ban đầu

Các con số dưới đây là ước lượng tại thời điểm lập kế hoạch, không phải thời gian còn lại.

| Phase | Thời gian |
|---|---|
| 1 Database | 1,5–2 giờ |
| 2 RAG Python | 4–5 giờ |
| 3 Docker | 2–3 giờ (build lần đầu ~10 phút do tải PyTorch) |
| 4 CI + tài liệu | 1–1,5 giờ |
| **Tổng** | **~9–11 giờ** |

Nếu thiếu thời gian: cắt Phase 3 trước (RAG vẫn chạy ngoài Docker), sau đó cắt CI.

## Ngoài phạm vi (làm sau)

- Backend Java tự gọi embed khi có review mới (hiện tại: chạy `make rag-ingest`, chỉ encode phần thay đổi).
- Streaming SSE cho chat; Java `CinemBotRagService` như mô tả ở `engagement/README.md`.
- Hỗ trợ nhiều cụm rạp (schema hiện là một rạp).
