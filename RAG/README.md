# RAG cho Cinem

Đọc dữ liệu → chia đoạn → **SentenceTransformer chạy local** → tìm đoạn liên quan
→ **Gemini API sinh câu trả lời**, kèm nguồn.

Yêu cầu Python **3.10+**. Chạy các lệnh dưới đây từ thư mục **`cinem/`**.
Môi trường đã kiểm tra trên máy này dùng **Python 3.13**.

## Chạy bằng Docker (mặc định)

RAG là service `rag` trong `docker-compose.yml`, chạy cùng toàn bộ hệ thống:

```bash
make up            # docker compose up -d --build
make rag-ingest    # nạp lại dữ liệu khi phim/review/chính sách/giá thay đổi
make logs-rag      # xem log
```

- Image dùng PyTorch bản CPU và **đóng gói sẵn model** `intfloat/multilingual-e5-small`
  nên container không cần tải model khi chạy (`RAG_EMBED_LOCAL_ONLY=true`).
  Lần build đầu mất vài phút, image khoảng 2 GB.
- Container kết nối `postgres:5432` (biến `RAG_DATABASE_URL` do compose đặt) và gọi
  backend tại `http://backend:8080/api`; backend gọi RAG tại `http://rag:8001`.
  Cổng `8001` không mở ra máy host.
- `GEMINI_API_KEY` được đọc từ `cinem/.env`, hoặc từ `RAG/.env` nếu có (ưu tiên `RAG/.env`).
- Lần khởi động đầu, nếu bảng `knowledge_embeddings` còn trống, container tự chạy
  ingest trước khi phục vụ (tắt bằng `RAG_AUTO_INGEST=false`). Sau `make db-seed`
  hoặc khi dữ liệu thay đổi, chạy `make rag-ingest`.
- Sửa code RAG thì build lại: `docker compose up -d --build rag`.

### Dữ liệu luôn mới (tự nạp lại)

Lịch chiếu, giá vé, ghế trống và danh mục phim luôn được đọc trực tiếp từ database/API.
Phần tìm theo nghĩa (review, mô tả phim, chính sách, bảng giá trong `knowledge_embeddings`)
được giữ mới bằng hai cơ chế, cả hai đều dùng ingest tăng dần (chỉ embed đoạn mới hoặc đã đổi):

- **Định kỳ:** server tự ingest lại mỗi `RAG_REINGEST_MINUTES` phút (mặc định 30, `0` để tắt).
- **Khi dữ liệu đổi:** backend gọi `POST /ingest` (header `X-Ingest-Token`) sau khi có review mới,
  phim được thêm/sửa/đổi trạng thái hoặc giá vé thay đổi. Các yêu cầu trong
  `RAG_INGEST_DEBOUNCE_SECONDS` giây (mặc định 30) được gộp thành một lần ingest, nên dữ liệu
  mới vào bot trong khoảng một phút. Endpoint chỉ bật khi đặt `RAG_INGEST_TOKEN`; backend và
  RAG phải dùng cùng một giá trị (compose có sẵn giá trị cho môi trường local).

Hai lần ingest không bao giờ chạy chồng nhau: chúng dùng chung một advisory lock của
PostgreSQL, kể cả lệnh `make rag-ingest` chạy tay (lệnh này chờ lượt đang chạy xong).

### Quyền database của bot (chỉ đọc)

Bot không dùng tài khoản chủ database (`POSTGRES_USER`, là superuser). Nó đăng nhập bằng
tài khoản riêng `cinem_rag`, do service `rag-db-role` tạo (hoặc đặt lại) mỗi lần
`docker compose up`, trước khi `rag` chạy. Quyền của `cinem_rag`
([`sql/rag_db_role.sql`](sql/rag_db_role.sql)):

| Bảng | Quyền |
| --- | --- |
| `movies`, `movie_genres`, `genres`, `movie_reviews`, `knowledge_documents`, `pricing_base_matrix`, `pricing_rules`, `showtimes`, `screening_rooms` | Chỉ đọc (`SELECT`) |
| `knowledge_embeddings` (chỉ mục tìm kiếm của chính bot) | Đọc và ghi, để ingest |
| Mọi bảng khác (`users`, `booking_orders`, `payment_transactions`, `bot_chat_messages`...) | Không có quyền, kể cả đọc |

Bot cũng không tạo, sửa hay xóa bảng được. Mỗi câu SQL bị dừng sau 30 giây.
Mật khẩu là `RAG_DB_PASSWORD` trong `.env` (chỉ chữ và số; compose có giá trị mặc định cho
local). Container `rag` không nhận mật khẩu của chủ database.

```bash
make rag-db-check   # thử sửa/xóa/DROP bằng tài khoản bot, phải bị chặn hết
make rag-db-role    # đặt lại quyền, ví dụ sau khi đổi RAG_DB_PASSWORD
```

Khi đang phát triển RAG, có thể chạy trên máy thay cho container để khỏi build lại:
cài theo mục dưới, thêm `RAG_BASE_URL=http://host.docker.internal:8001` vào
`cinem/.env`, chạy `docker compose up -d backend`, rồi `make dev-rag` (lệnh này
dừng container `rag` và chạy server tại `0.0.0.0:8001`). Xóa dòng đó và chạy
`docker compose up -d` để quay về container.

## Cài đặt (chạy trên máy, không dùng Docker)

```bash
python -m venv RAG/.venv
# PowerShell: RAG\.venv\Scripts\Activate.ps1
# Bash:       source RAG/.venv/bin/activate
python -m pip install -r RAG/requirements.txt
```

Nếu đã có `RAG/.venv`, chỉ cần kích hoạt và cài/cập nhật requirements.
Tất cả lệnh `python` bên dưới dùng môi trường ảo này.
Sentence Transformers dùng PyTorch làm backend mặc định để thực hiện các phép
tính của model đã huấn luyện và tạo vector. Cấu hình hiện tại chạy trên CPU,
không yêu cầu GPU. PyTorch được cài tự động cùng `sentence-transformers`.
Sentence Transformers tải model từ Hugging Face lần đầu, sau đó tạo embeddings
trên máy. Weights lưu trong `RAG/storage/models`, cache hỗ trợ mặc định cũng nằm
trong `RAG/storage/`. Không cần API key để tạo embeddings.

## API key trong `.env`

Chương trình tự đọc `RAG/.env` và `cinem/.env`, không phụ thuộc thư mục hiện hành.
Bạn đã có `GEMINI_API_KEY` trong `RAG/.env` thì dùng trực tiếp. Cấu hình mẫu:

```dotenv
GEMINI_API_KEY=your_gemini_api_key_here
RAG_EMBED_MODEL=intfloat/multilingual-e5-small
RAG_EMBED_DEVICE=cpu
RAG_EMBED_LOCAL_ONLY=false
RAG_CHAT_MODEL=gemini-3.5-flash-lite
POSTGRES_HOST=localhost
POSTGRES_PORT=5433
POSTGRES_DB=cinem_db
POSTGRES_USER=cinem_user
POSTGRES_PASSWORD=your_local_database_password
```

Xem [`RAG/.env.example`](.env.example). Ưu tiên: **môi trường shell > RAG/.env >
cinem/.env** cho cùng một biến. Chấp nhận `GOOGLE_API_KEY` nếu chưa có
`GEMINI_API_KEY`. Hỗ trợ dòng `export`, dấu nháy đơn/đôi và comment; không thực thi
shell, không nội suy `$VARIABLE`, không hỗ trợ giá trị nhiều dòng.
API key chỉ dùng khi Gemini sinh câu trả lời, không dùng ở bước embedding,
không lưu vào chỉ mục. `.env` đã được
Git bỏ qua. Sau khi sửa `.env`, khởi động lại tiến trình Python.

## Nạp phim và đánh giá từ database

Luồng ingest lấy dữ liệu trực tiếp từ PostgreSQL: thông tin phim, thể loại, mô tả,
điểm trung bình và từng đánh giá có nội dung. Mặc định kết nối database local do
Docker Compose mở tại `localhost:5433`. Các biến `POSTGRES_*` phải trùng với file
`cinem/.env` mà Docker Compose sử dụng; có thể đặt riêng `RAG_DATABASE_URL` nếu
dùng PostgreSQL/Supabase ở nơi khác. Không đưa thông tin đăng nhập vào Git.

Ingest mặc định đọc năm nhóm dữ liệu:

- `movies`
- `movie_reviews`
- `knowledge_documents`
- `pricing_base_matrix`
- `pricing_rules` đang `is_active = TRUE` và chưa hết `effective_to`

```bash
docker compose up -d postgres
python -m RAG ingest
python -m RAG ask "Khán giả nhận xét gì về phim?" --top-k 5
python -m RAG chat
```

Ingest ghi các chunk và vector vào bảng PostgreSQL `knowledge_embeddings`.
Ứng dụng không tạo hoặc đọc file vector cục bộ; PostgreSQL/pgvector là vector store duy nhất.
Mỗi phim, knowledge document, dòng giá cơ sở và rule giá hợp lệ là một tài liệu; mỗi
đánh giá có nội dung là một tài liệu riêng. Không lấy tên, email hay ID người dùng.
Đánh giá rỗng không được embedding. Khi dữ liệu phim/review/knowledge document/pricing
thay đổi, chạy lại `python -m RAG ingest` để đồng bộ; dữ liệu đã xóa cũng bị loại khỏi
bảng vector. Hash của mỗi chunk phụ thuộc vào model và nội dung, nên chunk không đổi
được nhận diện ổn định và model khác sẽ được embedding lại.
`cinem/docs/` không còn là nguồn mặc định. Nếu cần nạp file riêng vào kho vector,
có thể truyền rõ `--data <đường-dẫn>`; chế độ mặc định vẫn luôn lấy dữ liệu từ database.

Chỉ số trung bình được truy vấn từ database để giữ đúng giá trị. Embedding dùng
để tìm mô tả và nội dung nhận xét theo ý nghĩa; không thay thế phép tính SQL cho
các câu hỏi cần số liệu chính xác như đếm đánh giá hoặc tính trung bình.

## Knowledge documents

Khi ingest từ PostgreSQL, mỗi dòng hợp lệ trong `knowledge_documents` được chuyển
thành một Document gồm tiêu đề, loại thông tin và nội dung. Metadata không được
đưa trực tiếp vào text embedding; nguồn ổn định có dạng
`database:knowledge_documents/{id}`.

Trong `knowledge_embeddings`, `source_type` được suy ra từ prefix ổn định:

| Prefix source | source_type |
| --- | --- |
| `database:movies/` | `MOVIE` |
| `database:movie_reviews/` | `REVIEW` |
| `database:knowledge_documents/` | `KNOWLEDGE` |
| `database:pricing_base_matrix/` | `PRICING` |
| `database:pricing_rules/` | `PRICING` |
| file tùy chọn | `FILE` |

## Pricing documents

Pricing được tạo trực tiếp từ các bảng Backend, không sao chép vào
`knowledge_documents`:

- `pricing_base_matrix`: mỗi dòng tạo một Document có source
  `database:pricing_base_matrix/{id}`.
- `pricing_rules`: chỉ các dòng `is_active = TRUE` được nạp, mỗi dòng có source
  `database:pricing_rules/{id}`.

Document giữ loại phòng, loại ghế, số tiền, nhóm rule, điều kiện, khoảng hiệu lực
và priority. Backend đánh giá ngày/giờ của suất chiếu khi báo giá: trong cùng một
nhóm điều kiện, rule khớp có priority cao nhất được chọn; nếu bằng priority thì id
nhỏ hơn được chọn. Rule `CUSTOMER_TYPE` là giảm giá, các nhóm còn lại là phụ thu.
Rule `FIXED` cộng/trừ số tiền cố định, rule `PERCENT` tính trên cùng subtotal ban
đầu (không tính phần trăm lũy kế); giá cuối cùng được làm tròn đến 1.000 đồng và
không thấp hơn 0 đồng.
Rule active nhưng chưa đến ngày hiệu lực vẫn được giữ và Document ghi rõ trạng thái
tại ngày ingest để hỗ trợ câu hỏi về lịch áp dụng sắp tới. Rule đã hết hạn hoặc
inactive không được đưa vào nguồn RAG hiện hành.

## Hỏi đáp

```bash
python -m RAG ingest
python -m RAG ask "Quên mang vé thì sao?"
python -m RAG ask "Thứ 3 có luôn được giảm giá không?"
python -m RAG ask "Ghế VIP có giá cao hơn ghế Standard không?"
python -m RAG ask "Phim nào được khán giả khen diễn xuất?" --top-k 3
python -m RAG ask "Điểm trung bình của phim là bao nhiêu?" --json
curl http://127.0.0.1:8001/health
```

Kết quả `ingest` trả về thống kê đồng bộ `new_chunks`, `unchanged_chunks`,
`updated_chunks` và `deleted_chunks`. Pipeline đọc dữ liệu gốc rồi tạo hoặc đồng bộ
vector trong PostgreSQL. Các lần ingest tính hash trước, chỉ embed chunk mới hoặc đã thay đổi, rồi
commit upsert/xóa trong một transaction.

Mặc định dùng [`intfloat/multilingual-e5-small`](https://huggingface.co/intfloat/multilingual-e5-small)
với Sentence Transformers, vector 384 chiều, chuẩn hóa L2 và cosine similarity.
Model hỗ trợ tiếng Việt; tự thêm `passage: ` cho tài liệu và `query: ` cho câu hỏi
theo hướng dẫn model. ID model được lưu cùng từng vector trong PostgreSQL; truy vấn
chỉ tìm trong các vector cùng model. Model được giữ trong RAM trong cùng tiến trình,
tránh nạp lại ở mỗi câu trong `chat`.

Giới hạn E5 là 512 token mỗi input, kể cả prefix và token đặc biệt. Nếu vượt giới
hạn, chương trình báo lỗi và yêu cầu giảm `--chunk-size` hoặc rút ngắn câu hỏi,
không âm thầm bỏ phần văn bản cuối. `--chunk-size` vẫn tính theo ký tự.
Câu trả lời được sinh bằng Gemini với context truy xuất và chỉ dẫn trích nguồn;
chỉ câu hỏi và các đoạn được chọn mới được gửi đến Gemini.

PostgreSQL dùng `pgvector` với HNSW và toán tử cosine `<=>`. Nếu database chưa có
`knowledge_embeddings` hoặc chưa có vector phù hợp với model đang cấu hình, chương
trình báo rõ rằng cần chạy ingest. Không so sánh vector của hai model khác nhau.
Chương trình không tự đổi model khi có lỗi.

`--chunk-size` và `--overlap` điều khiển việc chia các văn bản dài. Các lệnh
`ingest`, `ask`, `chat` và `serve` đều dùng PostgreSQL/pgvector.
Ứng dụng không còn JSON vector store cục bộ.

## Cấu hình model

Có thể đổi model bằng `.env` hoặc tham số CLI:

```bash
python -m RAG ingest --embedding-model intfloat/multilingual-e5-small
python -m RAG ask "Có phim khoa học viễn tưởng nào?" --chat-model gemini-3.5-flash-lite
```

`RAG_EMBED_MODEL` nhận ID model Sentence Transformers hoặc đường dẫn model cục bộ.
Prefix E5 được nhận diện theo tên model; model khác dùng prompt rỗng theo mặc định.
Với model khác yêu cầu instruction riêng, cần cấu hình `query_prompt` và
`document_prompt` trong `SentenceTransformerEmbedder` tương ứng trước khi ingest.
`RAG_EMBED_DEVICE` mặc định `cpu`, có thể đổi thành `mps`/`cuda` nếu máy hỗ trợ.

Sau khi tải model thành công, đặt `RAG_EMBED_LOCAL_ONLY=true` trong `.env` để chỉ
nạp model từ cache, không kiểm tra/tải model qua mạng. Bước `ingest` chạy local,
không cần Gemini API key. Bước hỏi đáp dùng Gemini để sinh câu trả lời, cần
API key trong `.env` và kết nối mạng.

Gemini client chỉ dùng `generateContent` để trả lời. Xem
[text generation](https://ai.google.dev/gemini-api/docs/text-generation).
Model sinh câu trả lời mặc định là
[`gemini-3.5-flash-lite`](https://ai.google.dev/gemini-api/docs/models/gemini-3.5-flash-lite).

Lỗi thiếu key, key không hợp lệ, model không tồn tại, phản hồi bị chặn và vượt quota
được báo trên stderr; CLI trả mã lỗi 1. HTTP 429: kiểm tra quota/rate limit trong
Google AI Studio rồi thử lại. Ingest lỗi giữ dữ liệu vector hiện tại, không tự retry API.

## Dùng từ Python

```python
from RAG import RAGPipeline

rag = RAGPipeline()
rag.ingest()
result = rag.ask("Có phim nào?", top_k=3)
print(result["answer"])
for source in result["sources"]:
    print(source["citation"], source["source"], source["score"])
```

Kết quả có `question`, `answer`, `sources`. Mỗi nguồn có số trích dẫn,
ID đoạn, đường dẫn, văn bản, khoảng ký tự `[start:end]` và điểm cosine.
`--min-score` mặc định `0.45`; điểm là độ tương đồng, không phải xác suất đúng.
Không có đoạn đạt ngưỡng thì câu hỏi được xử lý như intent `OTHER`: Gemini trả lời
với vai CinemBot, không kèm nguồn và không được nêu số liệu.
`--max-context-chars` mặc định `6000`, giới hạn tổng văn bản nguồn đưa vào câu trả lời.
Ngưỡng tương đồng cần điều chỉnh theo dữ liệu; LLM vẫn cần được kiểm tra với nguồn.
Điểm cosine E5 thường khá cao ngay cả giữa đoạn ít liên quan, nên ngưỡng `0.45`
không đủ để xác định câu hỏi có thể trả lời hay không; cần hiệu chỉnh trên bộ câu hỏi
thực tế và kiểm tra nội dung nguồn.
Lệnh CLI `chat` tra cứu từng câu độc lập. Qua HTTP `/ask`, backend gửi kèm `history`
(tối đa 20 tin gần nhất) để router hiểu câu hỏi nối tiếp như "phim đó", "suất đó".

`PgVectorStore` lưu nội dung chunk, source, source_type, hash, model và vector trong
`knowledge_embeddings`. Truy vấn dùng cosine `<=>` và lọc theo `embedding_model`.
Unit test dùng fake store cho pipeline và mock connection cho `PgVectorStore`; không
phụ thuộc vào file vector cục bộ.

### Kiểm tra citation

Sau khi Gemini trả lời, pipeline kiểm tra mọi citation dạng `[n]` với danh sách
nguồn cuối cùng đã gửi trong context. Citation sai định dạng, nằm ngoài khoảng
`[1]` đến `[N]`, hoặc câu trả lời có nguồn nhưng không có citation đều bị loại.
Một citation được phép xuất hiện lại nếu cùng nguồn hỗ trợ nhiều câu; các chunk
trùng nhau vẫn bị loại trước khi đánh số citation. Khi citation không hợp lệ, API
trả thông báo thiếu dữ liệu và `sources: []`, vì vậy Gemini không thể làm xuất
hiện nguồn giả như `[99]` trong kết quả cuối.

Các kịch bản tối thiểu cần kiểm tra:

- `Con 10 tuổi xem Exhuma được không?` → `MOVIE` và `KNOWLEDGE`.
- `Ghế VIP phòng IMAX bao nhiêu tiền và vì sao?` → `PRICING` và `KNOWLEDGE`.
- `Khán giả khen chê phim Mai thế nào?` → ưu tiên `REVIEW`.
- `Mã QR không quét được thì sao?` → `KNOWLEDGE` và citation đúng FAQ.
- Câu hỏi không có dữ liệu → `sources: []`, trả lời kiểu `OTHER` (không nêu số liệu).
- Gemini giả lập trả `[5]` khi chỉ có 2 nguồn → kết quả an toàn, `sources: []`.

Chạy toàn bộ test bằng:

```bash
python -m unittest discover -s RAG/tests -v
```

## Các file Python

| File | Vai trò |
| --- | --- |
| `config.py` | Model, cache model và tự nạp `.env` |
| `documents.py` | Biểu diễn document, chia đoạn; hỗ trợ file khi truyền rõ `--data` |
| `database.py` | Đọc phim/thể loại/review/knowledge/pricing từ PostgreSQL, không lấy thông tin tài khoản |
| `pricing.py` | Chuyển bảng giá Backend thành Document có source ổn định |
| `embeddings.py` | SentenceTransformer local, cache model, kiểm tra token |
| `store.py` | `PgVectorStore` với pgvector/HNSW |
| `citations.py` | Kiểm tra citation của câu trả lời với nguồn cuối cùng |
| `gemini.py` | HTTP client Gemini chỉ sinh câu trả lời |
| `pipeline.py` | Điều phối ingest, hỏi đáp và nguồn trích dẫn |
| `__main__.py` | CLI `ingest`, `ask`, `chat`, `serve` |
| `router.py` | Phân loại intent, trích thực thể, xử lý câu hỏi nối tiếp |
| `live.py` | Gọi API backend cho lịch chiếu, ghế trống, báo giá |
| `catalog.py` | Danh mục phim và lịch chiếu theo ngày từ database |
| `smalltalk.py` | Câu trả lời cho xã giao và câu hỏi ngoài lề (intent `OTHER`) |
| `server.py` | HTTP API `/ask`, `/health`, `/ingest` cho backend |
| `refresh.py` | Tự nạp lại dữ liệu định kỳ và khi backend báo dữ liệu thay đổi |
| `Dockerfile`, `docker-entrypoint.sh` | Image Docker và lệnh khởi động (tự ingest khi index trống) |
| `sql/rag_db_role.sql`, `sql/apply-rag-role.sh` | Tạo tài khoản DB chỉ đọc `cinem_rag` cho bot |
| `sql/check_rag_role.sql` | Kiểm tra tài khoản bot không sửa được database (`make rag-db-check`) |
| `tests/test_rag.py` | Kiểm thử pipeline, nạp `.env` và mock Gemini |

## Kiểm thử

```bash
python -m unittest discover -s RAG/tests -v
```

Unit tests không tải model, không gọi mạng; SentenceTransformer và Gemini được
mock. Có kiểm tra ingest chạy local không gọi Gemini, hỏi đáp cần API key,
và Gemini nhận đúng các đoạn nguồn được truy xuất.

## Retrieval contract

Retrieval chỉ dùng các nhóm `MOVIE`, `REVIEW`, `KNOWLEDGE`, `PRICING` và `FILE`.
`top_k` là số chunk cuối cùng đưa vào Gemini; tối đa 6 chunk và tối đa 2 chunk
cho mỗi nhóm nguồn. Chunk dưới `min_score` mặc định `0.45` bị loại, chunk trùng
`(source, chunk_index)` chỉ giữ một lần. Suất chiếu và ghế trống không phải nguồn RAG.

Pipeline lấy candidate riêng theo từng nhóm nguồn, áp dụng giới hạn đa dạng, gộp,
xếp hạng lại theo score, cắt theo `max_context_chars`, rồi mới đánh số citation.
API response giữ metadata kỹ thuật (`source_type`, `source`, `chunk_index`,
`chunk_start`, `chunk_end`, `score`, `text`) và thêm `label` thân thiện cho frontend.
