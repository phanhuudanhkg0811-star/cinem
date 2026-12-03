# RAG cho Cinem

Đọc dữ liệu → chia đoạn → **SentenceTransformer chạy local** → tìm đoạn liên quan
→ **Gemini API sinh câu trả lời**, kèm nguồn.

Yêu cầu Python **3.10+**. Chạy các lệnh dưới đây từ thư mục **`cinem/`**.
Môi trường đã kiểm tra trên máy này dùng **Python 3.13**.

## Cài đặt

```bash
python3.13 -m venv RAG/.venv
source RAG/.venv/bin/activate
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

Ingest mặc định ghi các chunk và vector vào bảng PostgreSQL
`knowledge_embeddings`; `RAG/storage/index.json` không còn là vector store của ứng dụng.
Mỗi phim, knowledge document, dòng giá cơ sở và rule giá hợp lệ là một tài liệu; mỗi
đánh giá có nội dung là một tài liệu riêng. Không lấy tên, email hay ID người dùng.
Đánh giá rỗng không được embedding. Khi dữ liệu phim/review/knowledge document/pricing
thay đổi, chạy lại `python -m RAG ingest` để đồng bộ; dữ liệu đã xóa cũng bị loại khỏi
bảng vector. Hash của mỗi chunk phụ thuộc vào model và nội dung, nên chunk không đổi
được nhận diện ổn định và model khác sẽ được embedding lại.
`cinem/docs/` không còn là nguồn mặc định. Nếu cần nạp file riêng cho một bộ chỉ mục,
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
inactive không được đưa vào index hiện hành.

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
`updated_chunks` và `deleted_chunks`. Lần đầu chuyển đổi không import
`index.json`; pipeline đọc lại dữ liệu gốc từ PostgreSQL rồi tạo vector mới.
Các lần ingest sau tính hash trước, chỉ embed chunk mới hoặc đã thay đổi, rồi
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

`--chunk-size` và `--overlap` điều khiển việc chia các văn bản dài. CLI không còn
nhận `--index`: `ingest`, `ask`, `chat` và `serve` đều dùng PostgreSQL/pgvector.
JSON `VectorStore` chỉ còn là abstraction nội bộ cho unit test và workflow Python
cục bộ có truyền rõ `index_path`, không phải kho vector production.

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
Google AI Studio rồi thử lại. Ingest lỗi giữ chỉ mục cũ, không tự retry API.

## Dùng từ Python

```python
from RAG import RAGPipeline

rag = RAGPipeline(store_backend="pgvector")
rag.ingest()
result = rag.ask("Có phim nào?", top_k=3)
print(result["answer"])
for source in result["sources"]:
    print(source["citation"], source["source"], source["score"])
```

Kết quả có `question`, `answer`, `sources`. Mỗi nguồn có số trích dẫn,
ID đoạn, đường dẫn, văn bản, khoảng ký tự `[start:end]` và điểm cosine.
`--min-score` mặc định `0.1`; điểm là độ tương đồng, không phải xác suất đúng.
Không có đoạn đạt ngưỡng thì trả thông báo thiếu dữ liệu và không gọi LLM.
`--max-context-chars` mặc định `6000`, giới hạn tổng văn bản nguồn đưa vào câu trả lời.
Ngưỡng tương đồng cần điều chỉnh theo dữ liệu; LLM vẫn cần được kiểm tra với nguồn.
Điểm cosine E5 thường khá cao ngay cả giữa đoạn ít liên quan, nên ngưỡng `0.1`
không đủ để xác định câu hỏi có thể trả lời hay không; cần hiệu chỉnh trên bộ câu hỏi
thực tế và kiểm tra nội dung nguồn.
`chat` tra cứu từng câu độc lập, chưa lưu lịch sử hội thoại.

`PgVectorStore` lưu nội dung chunk, source, source_type, hash, model và vector trong
`knowledge_embeddings`. Truy vấn dùng cosine `<=>` và lọc theo `embedding_model`.
`VectorStore` JSON vẫn được giữ cho unit test/file workflow cục bộ; chế độ này duyệt
toàn bộ vector và không dùng HNSW.

## Các file Python

| File | Vai trò |
| --- | --- |
| `config.py` | Model, cache model và tự nạp `.env` |
| `documents.py` | Biểu diễn document, chia đoạn; hỗ trợ file khi truyền rõ `--data` |
| `database.py` | Đọc phim/thể loại/review/knowledge/pricing từ PostgreSQL, không lấy thông tin tài khoản |
| `pricing.py` | Chuyển bảng giá Backend thành Document có source ổn định |
| `embeddings.py` | SentenceTransformer local, cache model, kiểm tra token |
| `store.py` | `PgVectorStore` với pgvector/HNSW và JSON store tương thích ngược |
| `gemini.py` | HTTP client Gemini chỉ sinh câu trả lời |
| `pipeline.py` | Điều phối ingest, hỏi đáp và nguồn trích dẫn |
| `__main__.py` | CLI `ingest`, `ask`, `chat` |
| `tests/test_rag.py` | Kiểm thử pipeline, nạp `.env` và mock Gemini |

## Kiểm thử

```bash
python -m unittest discover -s RAG/tests -v
```

Unit tests không tải model, không gọi mạng; SentenceTransformer và Gemini được
mock. Có kiểm tra ingest chạy local không gọi Gemini, hỏi đáp cần API key,
và Gemini nhận đúng các đoạn nguồn được truy xuất.
