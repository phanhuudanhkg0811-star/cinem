# 📋 KẾ HOẠCH TRIỂN KHAI CÁC USE CASE CÒN LẠI (UC02 – UC18)
### Hệ thống Đặt vé Xem phim & Quản lý Rạp chiếu Cinem (SDP v2.0 & SAD v2.0)

> **Mục tiêu:** Tài liệu phân rã chi tiết toàn bộ các tính năng chưa làm của hệ thống **Cinem**, làm căn cứ phân chia công việc (Task Allocation) rõ ràng cho từng thành viên trong team theo từng Sprint (Sprint 2 -> Sprint 4).

---

## 📊 1. BẢNG TỔNG QUAN 18 USE CASE & TRẠNG THÁI HIỆN TẠI

| UC ID | Tên Use Case | Phân hệ / Bounded Context | Actor chính | Ưu tiên | Sprint mục tiêu | Trạng thái hiện tại |
|:---:|---|---|:---:|:---:|:---:|:---:|
| **UC01** | User Authentication & Registration | `IdentityAccess` | Guest / Customer | High | Sprint 2 (R0.1) | 🟡 **Backend Xong 100%**, cần nối Frontend |
| **UC02** | Search & View Movies | `TheaterCatalog` | Guest / Customer | High | Sprint 2 (R0.1) | ⚪ Chưa làm |
| **UC03** | Book Ticket & Select Seats | `TicketingReservation` | Customer / Guest | **Critical** | Sprint 2–3 (R0.1/R0.5) | ⚪ Chưa làm |
| **UC04** | Process Payment & F&B | `TicketingReservation` | Customer / Guest | **Critical** | Sprint 3 (R0.5) | ⚪ Chưa làm |
| **UC05** | View E-ticket & History | `TicketingReservation` | Customer | Medium | Sprint 3 (R0.5) | ⚪ Chưa làm |
| **UC06** | Chat with CinemBot (RAG Chatbot) | `CustomerEngagement` | Customer / Guest | High | Sprint 3 (R0.5) | ⚪ Chưa làm |
| **UC07** | Read AI Review Summary | `CustomerEngagement` | Customer / Guest | Medium | Sprint 3 (R0.5) | ⚪ Chưa làm |
| **UC08** | Group Booking (Contiguous Allocation) | `TicketingReservation` | Customer / Guest | High | Sprint 4 (R0.9) | ⚪ Chưa làm |
| **UC09** | Write Verified Review | `CustomerEngagement` | Customer (Đã xem) | Medium | Sprint 4 (R0.9) | ⚪ Chưa làm |
| **UC10** | Manage Membership & Points | `CustomerEngagement` | Customer (Member) | Medium | Sprint 4 (R0.9) | ⚪ Chưa làm |
| **UC11** | Manage Movie Catalog | `TheaterCatalog` | Cinema Manager | High | Sprint 2 (R0.1) | ⚪ Chưa làm |
| **UC12** | Manage Rooms & Seats | `TheaterCatalog` | Cinema Manager | High | Sprint 2 (R0.1) | ⚪ Chưa làm |
| **UC13** | Manage Flexible Pricing | `RevenueOptimization` | Cinema Manager | Medium | Sprint 4 (R0.9) | ⚪ Chưa làm |
| **UC14** | Schedule Showtimes | `TheaterCatalog` | Cinema Manager | **Critical** | Sprint 2 (R0.1) | ⚪ Chưa làm |
| **UC15** | Scan QR Check-in | `TicketingReservation` | Cinema Staff | High | Sprint 4 (R0.9) | ⚪ Chưa làm |
| **UC16** | Manage F&B POS | `PointOfSale` | Cinema Staff | High | Sprint 4 (R0.9) | ⚪ Chưa làm |
| **UC17** | AI Showtime Optimization | `RevenueOptimization` | Cinema Manager | Medium | Sprint 4 (R0.9) | ⚪ Chưa làm |
| **UC18** | Executive Dashboard & RBAC | `IdentityAccess` & `Revenue` | Cinema Manager / Admin | High | Sprint 4 (R0.9) | ⚪ Chưa làm |

---

## 👥 2. ĐỀ XUẤT PHÂN CHIA NHÂN SỰ THEO ROLE (Dành cho nhóm 4 – 5 thành viên)

| Thành viên | Role đề xuất | Phạm vi Bounded Context phụ trách chính | Các Use Case đảm nhiệm |
|:---|:---|:---|:---:|
| **Member 1** | **Backend / Fullstack Lead** | `TheaterCatalog` (Phim, Rạp, Suất chiếu) | **UC02, UC11, UC12, UC14** |
| **Member 2** | **Core Backend Engineer** | `TicketingReservation` (Ghế, Lock, Thanh toán) | **UC03, UC04, UC05, UC08** |
| **Member 3** | **Frontend / UI-UX Lead** | Khách hàng & Vận hành (Staff / POS / Admin UI) | **Nối FE UC01, UC15, UC16, UC18** |
| **Member 4** | **AI & Engagement Engineer** | `CustomerEngagement` & `RevenueOptimization` | **UC06, UC07, UC09, UC10, UC13, UC17** |
| *(Member 5 nếu có)* | **QA / Fullstack Support** | Hỗ trợ E2E Testing, Mock Gateway, API Polish | Phối hợp kiểm thử chéo & hỗ trợ UC03, UC04 |

---

## 🛠️ 3. CHI TIẾT PHÂN RÃ NHIỆM VỤ TỪNG USE CASE CHƯA LÀM

---

### GIAI ĐOẠN 1: CÁC USE CASE CẦN LÀM NGAY (Sprint 2 - Release R0.1 Alpha)

#### 🔹 [Hoàn tất] Nối Frontend cho UC01: Authentication & User Profile
* **Độ phức tạp:** 3 Story Points
* **Mô tả:** Backend đã xong (JWT Token Pair, Token Rotation, Google OpenID, `@PreAuth`). Cần tích hợp vào giao diện React hiện có.
* **Frontend:**
  - Viết `src/services/authService.js` gọi các endpoint: `/api/v1/auth/login`, `/register`, `/google`, `/refresh`, `/logout`, `/me`.
  - Cấu hình Axios Interceptor tự động gắn `Authorization: Bearer <accessToken>` và tự động gọi `/refresh` khi gặp lỗi 401.
  - Lưu Access Token trong memory/state (hoặc cookie/localStorage theo chính sách bảo mật).
  - Tích hợp Google OAuth Client ID trên nút bấm Google ở `LoginPage.jsx` & `RegisterPage.jsx`.
* **Người phụ trách:** **Member 3** (Frontend Lead).

---

#### 🔹 UC02: Search & View Movies (Tìm kiếm & Xem chi tiết phim)
* **Độ phức tạp:** 5 Story Points
* **Mô tả:** Cho phép khách hàng tìm kiếm phim mờ (fuzzy search), lọc theo thể loại, định dạng (2D/3D/IMAX), độ tuổi, xem lịch chiếu dạng Film Strip.
* **Database Tables:** `movies`, `genres`, `movie_genres`, `showtimes`, `screening_rooms`.
* **Backend (`com.cinem.catalog`):**
  - Entity: `Movie`, `Genre`.
  - Repository: `MovieRepository` sử dụng PostgreSQL `pg_trgm` GIN index (`idx_movies_title_trgm`) để tìm kiếm tiếng Việt không dấu/có dấu hiệu quả.
  - Service: `MovieCatalogService` (tìm kiếm, phân trang, lấy chi tiết phim kèm trailer, diễn viên, đạo diễn).
  - Controller: `MovieController` (`GET /api/v1/movies`, `GET /api/v1/movies/{id}`, `GET /api/v1/movies/{id}/showtimes`).
* **Frontend:**
  - Component `SearchModal.jsx` gọi API search thực tế thay vì mock data.
  - Trang chi tiết phim `MovieDetailPage.jsx`: Banner backdrop, trailer modal, thanh lịch chiếu cuộn ngang (Film Strip) theo ngày, chọn rạp và suất chiếu.
* **Người phụ trách:** **Member 1**.

---

#### 🔹 UC11: Manage Movie Catalog (Quản lý Danh mục Phim - Admin/Manager)
* **Độ phức tạp:** 5 Story Points
* **Mô tả:** Dành cho Cinema Manager thêm mới, chỉnh sửa, lưu trữ (soft delete/archive) phim, gắn thể loại, cập nhật trạng thái (`NOW_SHOWING`, `COMING_SOON`, `END_OF_SHOWING`).
* **Backend (`com.cinem.catalog`):**
  - Phân quyền: `@PreAuthAdmin` hoặc `@PreAuthStaff`.
  - CRUD DTO: `CreateMovieRequest`, `UpdateMovieRequest`, `MovieResponse`.
  - Hỗ trợ upload ảnh Poster/Backdrop lên Supabase Storage hoặc lưu URL ảnh.
* **Frontend:**
  - Trang quản trị phim `AdminMoviesPage.jsx`: Bảng danh sách phim, tìm kiếm, bộ lọc trạng thái, form modal thêm/sửa phim có preview ảnh và chọn tags thể loại.
* **Người phụ trách:** **Member 1**.

---

#### 🔹 UC12: Manage Rooms & Seats (Quản lý Phòng chiếu & Ma trận Ghế)
* **Độ phức tạp:** 8 Story Points (Lớn)
* **Mô tả:** Quản trị phòng chiếu (2D, 3D, IMAX), thiết kế sơ đồ ma trận ghế vật lý (Standard, VIP, Couple/Sweetbox, lối đi).
* **Database Tables:** `screening_rooms`, `physical_seats`.
* **Backend (`com.cinem.catalog`):**
  - CRUD `screening_rooms` (`name`, `room_type`, `total_seats`, `status`).
  - Batch insert / update `physical_seats` theo sơ đồ tọa độ dòng/cột (`row_index`, `col_index`, `seat_code`, `seat_type`).
* **Frontend:**
  - Trang `AdminRoomsPage.jsx` & Trình thiết kế sơ đồ ghế trực quan (`SeatLayoutEditor.jsx`): Click chuột đổi loại ghế (Standard -> VIP -> Sweetbox -> lối đi), tự động tính tổng số ghế.
* **Người phụ trách:** **Member 1**.

---

#### 🔹 UC14: Schedule Showtimes (Xếp lịch chiếu Phim - Chống xung đột)
* **Độ phức tạp:** 8 Story Points (**Critical**)
* **Mô tả:** Lên lịch chiếu theo phòng và khung giờ. Bắt buộc có thuật toán kiểm tra xung đột phòng chiếu (< 300ms) kèm 15 phút dọn dẹp vệ sinh phòng (`cleaning_buffer = 15m`).
* **Database Tables:** `showtimes`.
* **Backend (`com.cinem.catalog`):**
  - Endpoint: `POST /api/v1/showtimes`, `GET /api/v1/showtimes/calendar`.
  - Thuật toán kiểm tra xung đột: `SELECT count(*) FROM showtimes WHERE room_id = :roomId AND NOT (end_time + interval '15 min' <= :newStart OR start_time >= :newEnd + interval '15 min')`.
  - Báo lỗi rõ ràng nếu bị trùng suất chiếu và gợi ý mốc thời gian trống gần nhất.
* **Frontend:**
  - Giao diện lịch biểu `AdminShowtimesCalendar.jsx`: Xem theo ngày/tuần dạng Timeline trực quan, kéo thả hoặc chọn slot giờ, hiển thị khối màu theo phòng.
* **Người phụ trách:** **Member 1** (phối hợp cùng Member 2).

---

#### 🔹 UC03: Book Ticket & Select Seats (Chọn Ghế & Khóa Ghế Redis 5 Phút)
* **Độ phức tạp:** 8 Story Points (**Critical**)
* **Mô tả:** Khách hàng click chọn ghế theo thời gian thực. Hệ thống sử dụng Redis Distributed Lock (`SET lock:showtime:{id}:seat:{id} {sessionId} NX EX 300`) để giữ ghế tối đa 5 phút, tránh 2 người cùng đặt 1 ghế.
* **Database & Cache:** `showtimes`, `physical_seats`, `tickets`, Redis Server.
* **Backend (`com.cinem.ticketing`):**
  - Cấu hình Spring Data Redis.
  - Service: `SeatReservationService`:
    - `holdSeat(showtimeId, seatId, userId/sessionId)`: Gọi Redis atomic lock.
    - `releaseSeat(...)`: Xóa lock khi khách bỏ chọn hoặc hết giờ.
    - `getSeatMapStatus(showtimeId)`: Tổng hợp trạng thái: Đã bán (DB), Đang giữ (Redis), Trống.
  - Fallback: Pessimistic locking trong PostgreSQL (`SELECT ... FOR UPDATE`) nếu Redis gặp sự cố.
* **Frontend:**
  - Trang chọn ghế `SeatBookingPage.jsx`: Màn hình cong 3D, sơ đồ ghế SVG/Grid, màu ghế thời gian thực (Trắng: trống, Vàng: đang giữ bởi người khác, Xanh lá: bạn đang chọn, Đỏ: đã bán).
  - Đồng hồ đếm ngược 5:00 phút ở thanh dưới (Sticky bar), tự động thông báo khi hết hạn giữ ghế.
* **Người phụ trách:** **Member 2**.

---

### GIAI ĐOẠN 2: THANH TOÁN, VÉ ĐIỆN TỬ & TÍNH NĂNG AI (Sprint 3 - Release R0.5 Beta)

#### 🔹 UC04: Process Payment & F&B (Thanh toán Vé & Bắp Nước)
* **Độ phức tạp:** 8 Story Points (**Critical**)
* **Mô tả:** Khách hàng chọn thêm Combo Bắp nước (F&B), nhập thông tin và thanh toán qua Cổng VNPAY / MoMo / VietQR hoặc Mock Sandbox.
* **Database Tables:** `booking_orders`, `tickets`, `fnb_items`, `fnb_orders`, `fnb_order_lines`, `payment_transactions`.
* **Backend (`com.cinem.ticketing` & `com.cinem.pos`):**
  - Service xử lý giao dịch `@Transactional` nghiêm ngặt:
    - Kiểm tra TTL khóa ghế còn ít nhất 60s.
    - Trừ tồn kho bắp nước atomic (`stock_quantity >= qty`).
    - Tạo `payment_transactions` và sinh URL chuyển hướng sang cổng thanh toán (VNPAY IPN hash HMAC-SHA512).
    - Tạo `MockPaymentEngine` để test demo không cần mạng sandbox.
    - Xử lý Webhook / IPN: Đổi trạng thái order sang `PAID`, sinh vé `tickets`, giải phóng Redis lock, gửi email xác nhận.
* **Frontend:**
  - Drawer chọn bắp nước `FnbDrawer.jsx` (đã có khung mẫu, cần kết nối API).
  - Trang Checkout `CheckoutPage.jsx`: Chọn phương thức thanh toán, quét mã QR VietQR / redirect VNPAY, màn hình chờ phản hồi IPN.
* **Người phụ trách:** **Member 2** (phối hợp Member 3).

---

#### 🔹 UC05: View E-ticket & Booking History (Vé Điện Tử Chữ Ký Số & Lịch Sử)
* **Độ phức tạp:** 5 Story Points
* **Mô tả:** Khách hàng xem lại các vé đã mua, xuất vé điện tử dạng cuống vé có mã QR động được ký bằng chữ ký số HMAC-SHA256 để chống làm giả, hỗ trợ tải file PDF / hình ảnh vé.
* **Backend (`com.cinem.ticketing`):**
  - Thuật toán sinh QR payload: `ticket_uuid + "|" + booking_id + "|" + showtime_id + "|" + HMAC_SHA256(secretKey)`.
  - API: `GET /api/v1/bookings/my-orders`, `GET /api/v1/tickets/{ticketUuid}`.
* **Frontend:**
  - Trang lịch sử đặt vé `BookingHistoryPage.jsx`.
  - Component cuống vé `TicketStub.jsx`: Hiển thị chi tiết rạp, phim, ghế, combo bắp nước, render QR code (`qrcode.react`), nút bấm xuất file PDF (`jspdf`, `html2canvas`).
* **Người phụ trách:** **Member 2**.

---

#### 🔹 UC06: Chat with CinemBot (RAG Chatbot Hỗ Trợ Khách Hàng)
* **Độ phức tạp:** 8 Story Points (High-tech)
* **Mô tả:** Chatbot thông minh giải đáp chính sách rạp, giá vé, lịch chiếu, phim hot bằng kỹ thuật RAG (Retrieval-Augmented Generation) kết hợp Google Gemini 1.5 Flash và PostgreSQL `pgvector`.
* **Database Tables:** `knowledge_documents`, `knowledge_embeddings` (vector 768 chiều, HNSW index).
* **Backend (`com.cinem.engagement`):**
  - Tích hợp Gemini Embedding API (`text-embedding-004`) để mã hóa tài liệu chính sách/FAQ.
  - Tìm kiếm tương đồng vector Cosine trong PostgreSQL: `ORDER BY embedding <=> query_vector LIMIT 3`.
  - Xây dựng Anti-hallucination Prompt kết hợp ngữ cảnh retrieved chunks gửi qua Gemini 1.5 Flash Chat API.
  - Streaming SSE / Webhook phản hồi câu trả lời cho khách hàng.
* **Frontend:**
  - Widget nổi `CinemBotWidget.jsx` ở góc màn hình: Chat bubble, typing indicator, streaming text effect, gợi ý câu hỏi nhanh (Prompt chips).
* **Người phụ trách:** **Member 4**.

---

#### 🔹 UC07: Read AI Review Summary (Tóm Tắt Đánh Giá Phim Bằng AI)
* **Độ phức tạp:** 5 Story Points
* **Mô tả:** Hệ thống tự động tổng hợp toàn bộ đánh giá của những người đã thực sự xem phim để rút ra Ưu điểm (Pros), Nhược điểm (Cons) và Đánh giá đồng thuận (Consensus) bằng AI.
* **Database Tables:** `movie_ai_summaries`, `movie_reviews`.
* **Backend (`com.cinem.engagement`):**
  - Scheduled Job (cron chạy lúc 02:00 AM hoặc trigger on-demand khi có > 10 reviews mới).
  - Thu thập reviews của phim, prompt Gemini trả về JSON có cấu trúc: `{ pros: [], cons: [], consensus: "", score: 8.5 }`.
  - Lưu vào bảng `movie_ai_summaries`.
* **Frontend:**
  - Widget `AiReviewSummary.jsx` trong trang chi tiết phim: Huy hiệu Gemini AI, 2 cột Ưu/Nhược điểm dạng bullet point màu xanh/đỏ sang trọng.
* **Người phụ trách:** **Member 4**.

---

### GIAI ĐOẠN 3: NÂNG CAO, VẬN HÀNH RẠP & TỐI ƯU DOANH THU (Sprint 4 - Release R0.9 RC)

#### 🔹 UC08: Group Booking - Contiguous Allocation (Đặt Vé Nhóm Tự Động Tìm Ghế Liền Nhau)
* **Độ phức tạp:** 5 Story Points
* **Mô tả:** Cho phép khách hàng đi theo nhóm (3–6 người) tự động tìm và giữ các cụm ghế liền kề nhau gần trung tâm màn hình nhất chỉ với 1 click.
* **Backend (`com.cinem.ticketing`):**
  - Thuật toán Center-Seeking Contiguous Seat Allocation: Duyệt qua từng hàng ghế từ hàng trung tâm, tìm chuỗi ghế trống liên tiếp có độ dài N, tính khoảng cách Manhattan đến tọa độ vàng trung tâm phòng.
  - Khóa toàn bộ cụm ghế bằng Redis Lua Script (All-or-Nothing).
* **Frontend:**
  - Nút bấm toggle "Đặt vé nhóm", chọn số lượng người (3, 4, 5, 6), tự động highlight chùm ghế tối ưu trên sơ đồ ghế.
* **Người phụ trách:** **Member 2**.

---

#### 🔹 UC09: Write Verified Review (Đánh Giá Phim Dành Riêng Cho Người Đã Mua Vé)
* **Độ phức tạp:** 3 Story Points
* **Mô tả:** Chỉ những tài khoản đã mua vé và đã check-in vào rạp xem phim mới được phép chấm điểm (1–10 sao) và viết nhận xét; tích hợp bộ lọc từ ngữ thô tục.
* **Database Tables:** `movie_reviews`, `tickets`, `booking_orders`.
* **Backend (`com.cinem.engagement`):**
  - Kiểm tra điều kiện: Tồn tại `tickets` với `status = 'CHECKED_IN'` của `user_id` tương ứng với `movie_id`.
  - Bộ lọc Regex / từ điển cấm từ ngữ nhạy cảm.
* **Frontend:**
  - Modal viết review, hiển thị badge "Khán giả đã xem" màu xanh ngọc bên cạnh tên người đánh giá.
* **Người phụ trách:** **Member 4**.

---

#### 🔹 UC10: Manage Membership & Points (Quản lý Điểm Thưởng & Hạng Thành Viên)
* **Độ phức tạp:** 5 Story Points
* **Mô tả:** Tích lũy 5% giá trị đơn hàng thành điểm thưởng, phân cấp hạng thành viên (Silver, Gold, Platinum), đổi điểm lấy voucher bắp nước hoặc giảm giá vé.
* **Database Tables:** `loyalty_accounts`, `loyalty_transactions`.
* **Backend (`com.cinem.engagement`):**
  - Tự động cộng điểm sau khi thanh toán thành công (UC04).
  - API xem điểm, lịch sử biến động điểm, API áp dụng mã giảm giá / đổi voucher.
* **Frontend:**
  - Trang cá nhân `MemberProfilePage.jsx`: Thẻ thành viên điện tử (hạng Silver/Gold/Platinum), thanh tiến trình nâng hạng, danh sách voucher khả dụng.
* **Người phụ trách:** **Member 4**.

---

#### 🔹 UC13: Manage Flexible Pricing (Bảng Giá Động & Quy Tắc Phụ Thu)
* **Độ phức tạp:** 5 Story Points
* **Mô tả:** Quản lý quy tắc giá vé linh hoạt: Giá gốc + Phụ thu phòng (IMAX, 3D) + Phụ thu loại ghế (VIP, Sweetbox) + Khung giờ vàng (18h-22h) + Cuối tuần (T7, CN) - Giảm giá ngày hội thành viên.
* **Database Tables:** `pricing_rules`.
* **Backend (`com.cinem.revenue`):**
  - Rule Engine tính giá vé theo showtime & seat: `PriceCalculationService.calculateTicketPrice(showtime, seat)`.
  - API CRUD quy tắc giá cho Manager (`@PreAuthAdmin`).
* **Frontend:**
  - Giao diện quản lý bảng giá `AdminPricingRulesPage.jsx`: Bảng cấu hình mức phụ thu và giảm giá theo từng điều kiện.
* **Người phụ trách:** **Member 4** (phối hợp Member 1).

---

#### 🔹 UC15: Scan QR Check-in (Nhân Viên Quét Mã QR Soát Vé Tại Cửa)
* **Độ phức tạp:** 5 Story Points
* **Mô tả:** Nhân viên rạp dùng camera điện thoại / webcam quét mã QR vé điện tử của khách; hệ thống xác thực chữ ký số HMAC-SHA256 và kiểm tra khung giờ vào cửa (-30 phút đến +20 phút sau giờ chiếu) trong dưới 1 giây.
* **Backend (`com.cinem.ticketing`):**
  - Endpoint: `POST /api/v1/tickets/checkin` (yêu cầu role `ROLE_STAFF`).
  - Kiểm tra chữ ký HMAC, trạng thái vé `ISSUED` ➔ đổi thành `CHECKED_IN`, lưu nhân viên soát và thời gian.
  - Báo lỗi ngay lập tức nếu vé đã qua sử dụng (chống gian lận quét trùng).
* **Frontend:**
  - Trang quét vé dành cho nhân viên `StaffCheckinPage.jsx` tích hợp thư viện camera `@yudiel/react-qr-scanner`.
  - Phản hồi thị giác tức thì: Khung xanh + âm thanh Ting (Hợp lệ) / Khung đỏ rung + âm cảnh báo (Không hợp lệ / Đã dùng). Hiển thị kèm danh sách bắp nước khách cần nhận.
* **Người phụ trách:** **Member 3** (Frontend Lead) + **Member 2** (Backend).

---

#### 🔹 UC16: Manage F&B POS (Hệ Thống Bán Bắp Nước Tại Quầy Dành Cho Nhân Viên)
* **Độ phức tạp:** 5 Story Points
* **Mô tả:** Màn hình POS cảm ứng trực quan cho nhân viên bán bắp nước tại quầy hoặc trả combo mà khách đã đặt trước online.
* **Database Tables:** `fnb_items`, `fnb_orders`, `fnb_order_lines`.
* **Backend (`com.cinem.pos`):**
  - API tạo đơn hàng F&B tại quầy, xuất biên lai, trừ tồn kho tức thời.
  - API tìm kiếm đơn pre-order của khách qua mã đơn hàng / số điện thoại và đánh dấu "Đã giao hàng".
* **Frontend:**
  - Màn hình POS `StaffPosPage.jsx`: Các ô sản phẩm lớn dễ chạm cảm ứng, thanh giỏ hàng bên phải, hỗ trợ in hóa đơn nhanh và chuyển tab "Trả đơn online".
* **Người phụ trách:** **Member 3** (Frontend Lead).

---

#### 🔹 UC17: AI Showtime Optimization (Tối Ưu Hóa Suất Chiếu Bằng Machine Learning)
* **Độ phức tạp:** 5 Story Points
* **Mô tả:** Phân tích dữ liệu lịch sử đặt vé, thể loại phim và tỷ lệ lấp đầy rạp để đưa ra dự đoán và gợi ý khung giờ vàng cho các phim ăn khách nhằm tối đa hóa doanh thu.
* **Backend (`com.cinem.revenue`):**
  - Service thống kê occupancy rate theo từng thể loại phim và khung giờ trong 30 ngày gần nhất.
  - Sử dụng Gemini API phân tích và xuất đề xuất lịch chiếu tối ưu cho tuần tiếp theo.
* **Frontend:**
  - Tab "Gợi ý AI" trong trang Xếp lịch chiếu của Manager, hiển thị biểu đồ nhiệt (Heatmap) dự báo nhu cầu khán giả.
* **Người phụ trách:** **Member 4**.

---

#### 🔹 UC18: Executive Dashboard & RBAC (Báo Cáo Doanh Thu & Quản Trị Người Dùng)
* **Độ phức tạp:** 5 Story Points
* **Mô tả:** Dashboard phân tích kinh doanh thời gian thực (Doanh thu vé, bắp nước, tỷ lệ lấp đầy phòng, top phim doanh thu cao nhất) và quản lý phân quyền nhân viên / khách hàng.
* **Database Tables:** `revenue_reports`, `users`, `booking_orders`.
* **Backend (`com.cinem.revenue` & `com.cinem.identity`):**
  - API tổng hợp KPIs theo ngày/tuần/tháng: `GET /api/v1/admin/analytics/dashboard`.
  - API quản lý tài khoản người dùng: Khóa/mở khóa tài khoản, đổi role (`ROLE_CUSTOMER`, `ROLE_STAFF`, `ROLE_ADMIN`).
* **Frontend:**
  - Trang Dashboard `AdminDashboardPage.jsx`: Các thẻ chỉ số (KPI cards), biểu đồ đường doanh thu (`recharts`), biểu đồ tròn thể loại phim, bảng quản lý người dùng với phân quyền nhanh.
* **Người phụ trách:** **Member 3** (phối hợp Member 4).

---

## 🗓️ 4. BẢNG PHÂN CÔNG THEO TUẦN (SPRINT TIMELINE)

```mermaid
gantt
    title KẾ HOẠCH TRIỂN KHAI THEO SPRINT CHO TEAM
    dateFormat  YYYY-MM-DD
    section Sprint 2 (Đến 07/11)
    Nối Frontend Auth (UC01)              :active, sp2_1, 2026-11-04, 2026-11-07
    UC02 Tìm kiếm & Chi tiết Phim         :active, sp2_2, 2026-11-04, 2026-11-07
    UC11 Quản lý Phim (Admin)             :sp2_3, 2026-11-04, 2026-11-07
    UC12 Quản lý Phòng & Ghế              :sp2_4, 2026-11-04, 2026-11-07
    UC14 Xếp lịch chiếu chống xung đột    :sp2_5, 2026-11-05, 2026-11-07
    UC03 Prototype Khóa ghế Redis         :sp2_6, 2026-11-05, 2026-11-07
    section Sprint 3 (08/11 – 21/11)
    UC03 Hoàn thiện Chọn ghế thời gian thực :sp3_1, 2026-11-08, 2026-11-13
    UC04 Cổng thanh toán & Bắp nước       :sp3_2, 2026-11-10, 2026-11-18
    UC05 Vé điện tử QR & Xuất PDF         :sp3_3, 2026-11-14, 2026-11-19
    UC06 CinemBot RAG (Gemini + pgvector) :sp3_4, 2026-11-08, 2026-11-17
    UC07 Tóm tắt Review bằng AI           :sp3_5, 2026-11-16, 2026-11-21
    section Sprint 4 (22/11 – 05/12)
    UC08 Đặt vé nhóm ghế liền nhau        :sp4_1, 2026-11-22, 2026-11-27
    UC09 Đánh giá người mua vé thực       :sp4_2, 2026-11-24, 2026-11-29
    UC10 Điểm thưởng thành viên           :sp4_3, 2026-11-25, 2026-11-30
    UC13 Bảng giá động & Phụ thu          :sp4_4, 2026-11-27, 2026-12-02
    UC15 Camera Quét mã QR vào cửa        :sp4_5, 2026-11-22, 2026-11-28
    UC16 Màn hình POS Bắp nước            :sp4_6, 2026-11-25, 2026-12-01
    UC17 Gợi ý lịch chiếu tối ưu AI       :sp4_7, 2026-11-29, 2026-12-04
    UC18 Dashboard KPI & RBAC             :sp4_8, 2026-11-28, 2026-12-05
```

---

## 📌 5. QUY TẮC PHỐI HỢP KHI LÀM VIỆC NHÓM (Bắt buộc)

1. **Đặt tên nhánh:** Phải theo định dạng: `<type>/<scope>-<short-description>`
   - Ví dụ: `feat/be-movie-catalog`, `feat/fe-seat-selection`, `feat/ai-cinembot-rag`
2. **Quy tắc Commit:** Luôn dùng tiếng Anh chuẩn Conventional Commits: `<type>(<scope>): <message>`
   - Ví dụ: `feat(be): add redis distributed lock for seat holding`, `feat(fe): add 3d seat map grid`
3. **Tiêu chuẩn hoàn thành PR (Definition of Done):**
   - Không được push thẳng lên `main` hoặc `dev`.
   - Tất cả PR vào `dev` phải vượt qua tự động 2 bước CI:
     1. Frontend: `npm run lint` & `npm run build`
     2. Backend: `./mvnw compile test-compile -B`

