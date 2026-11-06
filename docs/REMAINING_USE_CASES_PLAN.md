# 📋 KẾ HOẠCH TRIỂN KHAI CÁC TÍNH NĂNG CÒN LẠI (UC01 – UC18)
### Hệ thống Đặt vé Xem phim & Quản lý Cụm rạp Cinem (SDP v2.0 & SAD v2.0)
> **Cập nhật ngày:** 06/11/2026  
> **Mục tiêu:** Tổng hợp hiện trạng toàn bộ hệ thống sau khi hoàn thành UC05 (Vé điện tử & Lịch sử) và UC09 (Đánh giá bảo chứng), phân tích chi tiết các tính năng còn thiếu và phân công nhiệm vụ cụ thể cho từng thành viên trong nhóm cho các hạng mục tiếp theo (Thanh toán, AI CinemBot, Soát vé QR và Báo cáo điều hành).

---

## 📊 1. BẢNG TỔNG QUAN TIẾN ĐỘ 18 USE CASE

| UC ID | Tên Use Case | Phân hệ (Bounded Context) | Actor chính | Ưu tiên | Trạng thái hiện tại | Tiến độ |
|:---:|---|---|:---:|:---:|:---:|:---:|
| **UC01** | User Authentication & Profile | `IdentityAccess` | Guest / Customer | High |  **HOÀN THÀNH 100%** (JWT, Google OAuth, Profile) | 100% |
| **UC02** | Search & View Movies | `TheaterCatalog` | Guest / Customer | High |  **HOÀN THÀNH 100%** (Unaccent Search, Catalog, Movie Detail) | 100% |
| **UC03** | Book Ticket & Select Seats | `TicketingReservation` | Customer / Guest | **Critical** |  **HOÀN THÀNH 100%** (Sơ đồ ghế, Redis Lock 5m, Chống đặt trùng) | 100% |
| **UC04** | Process Payment & F&B | `TicketingReservation` & `POS` | Customer / Guest | **Critical** | 🟡 **Đang dở dang** (Đã có F&B Menu & Order; **Thiếu Cổng thanh toán VNPAY/MoMo/VietQR & Trang Checkout**) | 60% |
| **UC05** | View E-ticket & History | `TicketingReservation` | Customer | High |  **HOÀN THÀNH 100%** (Vé QR chữ ký HMAC-SHA256, Lịch sử đặt vé, Cuống vé Cinema Stub, In 1 trang & Xuất PDF) | 100% |
| **UC06** | Chat with CinemBot (RAG Chatbot) | `CustomerEngagement` | Customer / Guest | High | ⚪ **Chưa làm** (Gemini 1.5 Flash + pgvector RAG, Chat Widget) | 0% |
| **UC07** | Read AI Review Summary | `CustomerEngagement` | Customer / Guest | Medium | ⚪ **Chưa làm** (Gemini AI tóm tắt Pros/Cons đánh giá phim) | 0% |
| **UC08** | Group Booking (Contiguous Allocation) | `TicketingReservation` | Customer / Guest | High | ⚪ **Chưa làm** (Thuật toán tìm cụm ghế liền kề thông minh) | 0% |
| **UC09** | Write Verified Review | `CustomerEngagement` | Customer (Đã xem) | Medium |  **HOÀN THÀNH 100%** (Gating vé CHECKED_IN, Bộ lọc từ khóa nhạy cảm, Thống kê phân bổ sao, Mock seed data) | 100% |
| **UC10** | Manage Membership & Points | `CustomerEngagement` | Customer (Member) | Medium |  **HOÀN THÀNH 100%** (Tích lũy 5% điểm, Nâng hạng tự động, Trang MemberProfilePage thẻ kim loại, Đổi ưu đãi, Kho Voucher khả dụng & Nhập voucher thanh toán) | 100% |
| **UC11** | Manage Movie Catalog | `TheaterCatalog` | Cinema Manager / Admin | High |  **HOÀN THÀNH 100%** (Admin CRUD Phim, Thể loại, Định dạng) | 100% |
| **UC12** | Manage Rooms & Seats | `TheaterCatalog` | Cinema Manager / Admin | High |  **HOÀN THÀNH 100%** (Admin CRUD Phòng chiếu, Ma trận ghế vật lý & Seat Studio Visualizer) | 100% |
| **UC13** | Manage Flexible Pricing | `RevenueOptimization` | Cinema Manager | Medium | ⚪ **Chưa làm** (Bảng giá động: Giờ vàng, Cuối tuần, Phòng IMAX/3D) | 0% |
| **UC14** | Schedule Showtimes | `TheaterCatalog` | Cinema Manager | **Critical** |  **HOÀN THÀNH 100%** (Xếp lịch chống xung đột + 15m cleaning buffer) | 100% |
| **UC15** | Scan QR Check-in | `TicketingReservation` | Cinema Staff | High | ⚪ **Chưa làm** (Nhân viên dùng camera quét vé QR vào cửa) | 0% |
| **UC16** | Manage F&B POS | `PointOfSale` | Cinema Staff | High | 🟡 **Đang dở dang** (Đã có API tạo đơn & tra cứu; **Thiếu Màn hình POS Staff**) | 40% |
| **UC17** | AI Showtime Optimization | `RevenueOptimization` | Cinema Manager | Medium | ⚪ **Chưa làm** (Dự báo tỷ lệ lấp đầy & Gợi ý lịch chiếu bằng ML/AI) | 0% |
| **UC18** | Executive Dashboard & RBAC | `IdentityAccess` & `Revenue` | Cinema Manager / Admin | High | ⚪ **Chưa làm** (Dashboard báo cáo doanh thu & Phân quyền Admin) | 0% |

---

## 🎯 2. TỔNG HỢP CHI TIẾT CÁC TÍNH NĂNG CÒN THIẾU & CẦN LÀM

Hiện tại hệ thống đã hoàn thành **8/18 Use Cases** (~44.4%), bao gồm toàn bộ luồng cốt lõi về Danh mục phim, Phòng chiếu, Lịch chiếu, Chọn ghế khóa Redis, Vé điện tử & Lịch sử đặt vé (UC05), cùng Đánh giá bảo chứng (UC09).

Dưới đây là chi tiết phân rã nhiệm vụ của **10 Use Case** còn thiếu hoặc đang dở dang:

---

### NHÓM I: THANH TOÁN, VÉ ĐIỆN TỬ & DỊCH VỤ KHÁCH HÀNG (Sprint 3 - Ưu tiên cao nhất)

#### 1. 🔹 Hoàn thiện UC04: Cổng Thanh Toán Trực Tuyến & Trang Checkout (Critical)
* **Hiện trạng:** Đã xong chọn bắp nước (`FnbSelectionPage.jsx`), áp mã giảm giá (`coupons`), tạo `booking_orders` với trạng thái `PENDING_PAYMENT`.
* **Phần còn thiếu cần làm:**
  1. **Backend (`cinem-backend`):**
     - Xây dựng module `payment` (`com.example.cinem.payment`):
       - Tích hợp cổng thanh toán **VNPAY Sandbox** (sinh URL thanh toán với HMAC-SHA512 checksum).
       - Tích hợp cổng thanh toán **MoMo Sandbox / VietQR** (sinh mã QR thanh toán động kèm mã đơn hàng).
       - Xây dựng **Mock Payment Sandbox** (để ban giám khảo / giảng viên chấm bài hoặc test offline nội bộ chỉ bằng 1 cú click "Thanh toán giả lập thành công").
     - Endpoint xử lý IPN / Webhook callback (`GET/POST /api/v1/payment/callback/{provider}`):
       - Kiểm tra chữ ký an toàn, cập nhật `booking_orders` sang `PAID`.
       - Sinh mã vé `tickets` chính thức và giải phóng Redis lock của suất chiếu.
       - Tự động cộng 5% điểm thưởng tích lũy vào `loyalty_accounts` nếu là khách hàng thành viên (UC10).
       - Gửi email xác nhận đặt vé thành công kèm mã vé qua Spring Mail (SMTP/SendGrid).
  2. **Frontend (`ticket-frontend`):**
     - Xây dựng trang thanh toán chính thức **`CheckoutPage.jsx`** (`/checkout/:orderCode`):
       - Tóm tắt hóa đơn: Danh sách vé (Phim, phòng, ghế), danh sách bắp nước, giảm giá coupon, tổng tiền.
       - Lựa chọn phương thức thanh toán: VNPAY (Thẻ ATM/Visa), Ví MoMo, Quét mã VietQR, hoặc Nút "Thanh toán Thử nghiệm (Mock Success)".
       - Màn hình kết quả thanh toán `BookingSuccessPage.jsx` hiển thị nút xem vé ngay.
* **Người phụ trách:** **Member 2** (Core Backend) + **Member 3** (Frontend).

---

#### 2. 🔹 UC05: Quản Lý Vé Điện Tử & Lịch Sử Đặt Vé (E-ticket & Booking History) —  HOÀN THÀNH 100%
* **Trạng thái:**  **HOÀN THÀNH 100%** (Sprint 3).
* **Đã hoàn thiện:**
  1. **Backend (`com.example.cinem.ticketing`):**
     - Endpoint `GET /api/v1/bookings/my-orders`: Lấy toàn bộ lịch sử mua vé của tài khoản đang đăng nhập (phân trang, lọc theo trạng thái `PAID`, `CANCELLED`).
     - Endpoint `GET /api/v1/tickets/{ticketUuid}`: Lấy chi tiết vé điện tử kèm mã QR và chữ ký số.
     - Dịch vụ ký và xác thực chữ ký số bí mật `TicketVerificationService` sử dụng HMAC-SHA256 (`Base64(ticketUuid + "|" + showtimeId + "|" + seatCode + "|" + HMAC_SHA256(secretKey))`) để chống làm giả hoặc chỉnh sửa vé.
  2. **Frontend (`ticket-frontend`):**
     - Trang **Lịch sử đặt vé (`BookingHistoryPage.jsx`)** tại đường dẫn `/customer/history`: Xem danh sách đơn vé, phân tab "Sắp chiếu", "Đã xem", "Đã hủy".
     - Component **Cuống vé điện tử (`TicketStub.jsx`)**: Thiết kế giao diện cuống vé rạp chiếu sang trọng (Cinema Ticket Stub), render mã QR động, nhãn phòng chiếu IMAX/2D, loại ghế (Standard, VIP, Sweetbox) và combo bắp nước đi kèm.
     - **Xuất PDF & In ấn chuyên nghiệp:** Khắc phục triệt để lỗi font tiếng Việt, cân chỉnh lệch dòng chữ của `html2canvas` (`adjustedY = y - 3`), và cấu hình `@media print` ràng buộc nghiêm ngặt trong đúng 1 trang giấy mà không bị rớt stub mã QR sang trang 2.
* **Người phụ trách:** **Member 2** (Backend) + **Member 3** (Frontend) — *Đã hoàn thành*.

---

#### 3. 🔹 UC06: Trợ Lý Ảo CinemBot RAG (Google Gemini + PostgreSQL pgvector)
* **Hiện trạng:** Chưa làm. Đã có bảng `knowledge_documents` chứa chính sách rạp, quy định độ tuổi, tích điểm.
* **Phần còn thiếu cần làm:**
  1. **Backend (`com.example.cinem.engagement`):**
     - Kích hoạt extension `vector` trong PostgreSQL.
     - Viết Job mã hóa tài liệu: Đọc các văn bản trong `knowledge_documents`, chia chunk, gọi Google Gemini Embedding API (`text-embedding-004`) để lưu vector 768 chiều vào `knowledge_embeddings`.
     - Viết RAG Service:
       - Khi khách hàng nhắn tin: Tạo embedding cho câu hỏi của khách ➔ Query top 3 chunks có khoảng cách Cosine gần nhất (`ORDER BY embedding <=> query_vector LIMIT 3`).
       - Ghép chunks thành ngữ cảnh (Context) kèm System Prompt chống bịa đặt (Anti-Hallucination) gửi tới mô hình **Gemini 1.5 Flash**.
       - Endpoint SSE / Streaming: `POST /api/v1/chat/message` trả về từng từ (stream token) theo thời gian thực.
  2. **Frontend:**
     - Widget nổi **`CinemBotWidget.jsx`** đặt cố định ở góc dưới cùng bên phải màn hình:
       - Nút bấm biểu tượng CinemBot có hiệu ứng phát sáng.
       - Cửa sổ chat hỗ trợ streaming chữ mượt mà, bong bóng chat, gợi ý câu hỏi nhanh (Prompt chips: *"Quy định đổi vé thế nào?"*, *"Rạp có ưu đãi gì cho thành viên?"*).
* **Người phụ trách:** **Member 4** (AI Engineer).

---

#### 4. 🔹 UC07: Tóm Tắt Đánh Giá Phim Bằng AI (AI Review Summary)
* **Hiện trạng:** Đã có bảng `review_ai_summaries` và `movie_reviews`.
* **Phần còn thiếu cần làm:**
  1. **Backend:**
     - Viết service gọi Gemini 1.5 Flash phân tích tổng hợp các nhận xét của khán giả đã xem phim.
     - Trả về cấu trúc JSON:
       ```json
       {
         "pros": ["Hình ảnh IMAX choáng ngợp", "Âm thanh sống động"],
         "cons": ["Thời lượng phim hơi dài"],
         "consensus": "94% khán giả đánh giá tích cực, đáng xem ngoài rạp.",
         "sentimentScore": 0.92
       }
       ```
     - Endpoint `GET /api/v1/movies/{id}/ai-summary`.
  2. **Frontend:**
     - Nhúng thẻ **`AiReviewSummary.jsx`** vào trang chi tiết phim `MovieDetailPage.jsx`:
       - Huy hiệu *"Tổng hợp bởi Gemini AI"*.
       - Hai cột Ưu điểm (xanh lá) và Nhược điểm (đỏ) dạng bullet points.
* **Người phụ trách:** **Member 4** (AI Engineer).

---

#### 5. 🔹 Hoàn thiện UC10: Quản Lý Thành Viên & Tích Lũy Điểm Thưởng (Customer Loyalty) —  **HOÀN THÀNH 100%**
* **Hiện trạng:** Đã hoàn thiện toàn diện từ Backend tới Frontend.
* **Đã thực hiện:**
  1. **Backend:**
     - Tự động tích lũy: Cứ mỗi đơn hàng thành công, cộng 5% tổng giá trị (1.000đ = 1 điểm).
     - Nâng hạng tự động: Silver (< 150 điểm), Gold (150 – 500 điểm), Platinum (> 500 điểm).
     - Endpoint `GET /api/v1/loyalty/me`: Xem điểm hiện tại, hạng thành viên, lịch sử biến động điểm.
     - Endpoint `POST /api/v1/loyalty/redeem`: Đổi điểm lấy mã giảm giá vé hoặc bắp nước lưu vào bảng `coupons`.
     - Endpoint `GET /api/v1/fnb/coupons`: Liệt kê mã giảm giá khả dụng của hệ thống và người dùng.
     - Tích hợp áp dụng giảm giá trực tiếp tại `POST /api/v1/bookings`.
  2. **Frontend:**
     - Trang cá nhân **`MemberProfilePage.jsx`**:
       - Thẻ thành viên kim loại (Silver, Gold, Platinum) hiệu ứng shimmer sang trọng.
       - Thanh tiến trình điểm tích lũy nâng hạng tiếp theo.
       - Hệ thống tab: `[🎁 Đổi ưu đãi]`, `[🎟️ Danh sách voucher / Kho voucher]`, `[📜 Lịch sử tích điểm]`.
     - Trang thanh toán **`FnbSelectionPage.jsx`**:
       - Tích hợp ô nhập mã voucher thủ công và tab `[Danh sách voucher]` chọn 1 chạm.
* **Người phụ trách:** **Member 4** (Backend) + **Member 3** (Frontend).

---

### NHÓM II: NÂNG CAO TRẢI NGHIỆM ĐẶT VÉ & VẬN HÀNH RẠP (Sprint 4)

#### 6. 🔹 UC08: Đặt Vé Nhóm Tự Động Tìm Ghế Liền Kề (Group Booking - Contiguous Allocation)
* **Hiện trạng:** Chưa làm. Khách mua vé nhóm đang phải tự tìm và bấm từng ghế.
* **Phần còn thiếu cần làm:**
  1. **Backend:**
     - Viết thuật toán `findContiguousSeats(showtimeId, groupSize)`:
       - Duyệt qua ma trận ghế từ hàng trung tâm (hàng C/D/E) ra ngoài.
       - Tìm dãy N ghế trống liên tiếp (`is_active = true`, chưa bị bán và chưa bị khóa trên Redis).
       - Tính khoảng cách Manhattan nhỏ nhất tới tâm màn hình.
     - Endpoint: `POST /api/v1/showtimes/{id}/seats/auto-allocate` trả về danh sách seatIds tối ưu nhất và khóa ngay vào Redis.
  2. **Frontend:**
     - Thêm thanh công cụ "Đặt vé nhóm" tại `SeatSelectionPage.jsx`: Khách chọn số người (3, 4, 5, 6) ➔ Bấm "Tìm ghế đẹp nhất" ➔ Hệ thống tự động highlight chùm ghế liền nhau.
* **Người phụ trách:** **Member 2** (Core Backend).

---

#### 7. 🔹 UC09: Đánh Giá Phim Dành Riêng Cho Người Mua Vé Thực (Verified Reviews) —  HOÀN THÀNH 100%
* **Trạng thái:**  **HOÀN THÀNH 100%** (Sprint 3).
* **Đã hoàn thiện:**
  1. **Backend (`com.example.cinem.engagement`):**
     - Endpoint `POST /api/v1/movies/{id}/reviews`: Gating bảo chứng bắt buộc `user_id` phải có vé xem phim đó với trạng thái `CHECKED_IN` (loại bỏ hoàn toàn review rác và seeding ảo).
     - Bộ lọc từ ngữ nhạy cảm (Profanity Filter) với từ điển tiếng Việt tích hợp trực tiếp, ngăn chặn nhận xét thô tục hoặc spam.
     - Endpoint `GET /api/v1/movies/{id}/reviews` và `GET /api/v1/movies/{id}/reviews/eligibility`: Kiểm tra điều kiện viết nhận xét và trả về danh sách phân trang kèm thống kê phân bổ sao.
     - Migration `20261106000000_add_movie_rating_stats.sql`: Thêm cột `rating_average` và `review_count` vào bảng `movies`, tự động tính toán lại mỗi khi có review mới.
  2. **Frontend (`ticket-frontend`):**
     - Form viết nhận xét **`MovieReviewForm.jsx`**: Cho phép khán giả đủ điều kiện chọn 1–5 sao và nhập nội dung đánh giá.
     - Component **`MovieReviewsSection.jsx`** và **`MovieReviewList.jsx`**: Hiển thị bảng tổng kết điểm số trung bình to bản, các thanh phần trăm mức sao (5★, 4★, 3★, 2★, 1★), và huy hiệu bảo chứng màu xanh ngọc `"✓ Khán giả đã xem tại rạp"`.
     - **Mock Data & Offline Fallback:** Tích hợp bộ mock data 21 lượt đánh giá tiếng Việt chân thực cho 5 phim (`Dune 2`, `Conan`, `Mai`, `Exhuma`, `Kung Fu Panda 4`) trong `mockData.js` và `reviewService.js`, cho phép trải nghiệm UI và gửi review thử nghiệm mượt mà ngay cả khi backend offline.
* **Người phụ trách:** **Member 4** (Backend) + **Member 1** / **Member 3** (Frontend) — *Đã hoàn thành*.

---

#### 8. 🔹 UC13: Bảng Giá Động & Quy Tắc Phụ Thu Linh Hoạt (Flexible Pricing Engine)
* **Hiện trạng:** Đã có bảng `pricing_rules`. Suất chiếu đang tính giá cố định `base_price`.
* **Phần còn thiếu cần làm:**
  1. **Backend (`com.example.cinem.revenue`):**
     - Xây dựng `PricingCalculationService`:
       $$\text{Giá vé} = \text{Base Price} + \text{Phụ thu loại phòng (IMAX/3D)} + \text{Phụ thu loại ghế (VIP/Sweetbox)} + \text{Phụ thu Giờ vàng (18h–22h)} + \text{Phụ thu Cuối tuần}$$
     - Endpoint CRUD quy tắc giá cho Manager: `GET/POST/PUT/DELETE /api/v1/pricing/rules`.
  2. **Frontend:**
     - Trang quản trị bảng giá **`AdminPricingRulesPage.jsx`**: Bảng danh sách quy tắc giá, cấu hình mức phụ thu theo từng loại phòng/ghế/khung giờ.
* **Người phụ trách:** **Member 4** (Backend) + **Member 3** (Frontend).

---

#### 9. 🔹 UC15: Ứng Dụng Quét Mã QR Soát Vé Tại Rạp (Staff QR Check-in)
* **Hiện trạng:** Chưa làm.
* **Phần còn thiếu cần làm:**
  1. **Backend (`com.example.cinem.ticketing`):**
     - Endpoint `POST /api/v1/tickets/checkin` (yêu cầu quyền `ROLE_STAFF`):
       - Nhận payload mã QR từ camera ➔ Giải mã và đối chiếu chữ ký HMAC-SHA256.
       - Kiểm tra thời gian: Chỉ cho phép check-in trước giờ chiếu tối đa 30 phút và sau giờ chiếu tối đa 20 phút.
       - Đổi trạng thái vé từ `ISSUED` sang `CHECKED_IN`, ghi nhận `checked_in_by` và `checked_in_at`.
       - Ngăn chặn quét trùng (trả về lỗi ngay nếu vé đã check-in trước đó).
  2. **Frontend:**
     - Xây dựng trang chuyên dụng cho nhân viên **`StaffCheckinPage.jsx`** (`/staff/checkin`):
       - Tích hợp camera quét mã QR tự động qua thư viện `@yudiel/react-qr-scanner`.
       - Giao diện phản hồi trực quan tức thì:
         - **Hợp lệ:** Màn hình viền xanh + Âm thanh "Ting" + Hiển thị số ghế và danh sách bắp nước khách cần nhận.
         - **Không hợp lệ / Đã dùng:** Màn hình rung viền đỏ + Âm thanh cảnh báo.
* **Người phụ trách:** **Member 3** (Frontend Lead) + **Member 2** (Backend).

---

#### 10. 🔹 Hoàn thiện UC16: Màn Hình Bán Bắp Nước POS Tại Quầy (Staff F&B POS)
* **Hiện trạng:** Đã có backend API `POST /api/v1/fnb/orders` và `GET /api/v1/fnb/orders/{receiptCode}`.
* **Phần còn thiếu cần làm:**
  1. **Frontend:**
     - Xây dựng giao diện POS cảm ứng cho nhân viên **`StaffPosPage.jsx`** (`/staff/pos`):
       - Các nút bấm sản phẩm bắp nước kích thước lớn, dễ chạm trên màn hình cảm ứng hoặc máy tính bảng POS.
       - Giỏ hàng bên phải, tính tiền nhanh, chọn hình thức thanh toán (Tiền mặt / Thẻ / Quét QR).
       - Tab **"Trả đơn Pre-order"**: Nhập số điện thoại hoặc mã biên nhận để tìm đơn bắp nước khách đã đặt trước và bấm nút "Đã giao hàng".
       - Hỗ trợ in phiếu biên lai giao hàng nhanh.
* **Người phụ trách:** **Member 3** (Frontend Lead).

---

#### 11. 🔹 UC17: AI Showtime Optimization (Tối Ưu Hóa Suất Chiếu Bằng AI)
* **Hiện trạng:** Chưa làm.
* **Phần còn thiếu cần làm:**
  1. **Backend:**
     - Service phân tích tỷ lệ lấp đầy (Occupancy Rate) theo thể loại phim, ngày trong tuần và khung giờ.
     - Prompt Gemini phân tích và đưa ra khuyến nghị lịch chiếu tối ưu cho tuần tới.
  2. **Frontend:**
     - Tab "Gợi ý AI" trong trang Xếp lịch chiếu `AdminShowtimesPage.jsx`: Hiển thị biểu đồ nhiệt (Heatmap) và các gợi ý thông minh từ AI (ví dụ: *"Nên tăng thêm 2 suất IMAX cho phim Dune vào tối Thứ 6"*).
* **Người phụ trách:** **Member 4** (AI Engineer).

---

#### 12. 🔹 UC18: Executive Dashboard & Quản Trị Người Dùng (Admin Analytics & RBAC)
* **Hiện trạng:** Chưa làm.
* **Phần còn thiếu cần làm:**
  1. **Backend:**
     - Endpoint `GET /api/v1/admin/analytics/dashboard`: Thống kê tổng doanh thu vé, doanh thu F&B, tỷ lệ lấp đầy rạp, biểu đồ doanh thu theo 7 ngày gần nhất, top 5 phim ăn khách nhất.
     - Module quản lý người dùng: `GET /api/v1/admin/users`, `PUT /api/v1/admin/users/{id}/role` (phân quyền `ROLE_STAFF`, `ROLE_ADMIN`), `PUT /api/v1/admin/users/{id}/status` (Khóa/Mở khóa tài khoản).
  2. **Frontend:**
     - Trang tổng quan **`AdminDashboardPage.jsx`** (`/admin/dashboard`):
       - Các thẻ KPI (Tổng doanh thu, Số vé đã bán, Tỷ lệ lấp đầy rạp, Đơn bắp nước).
       - Biểu đồ đường doanh thu và biểu đồ tròn tỷ trọng thể loại phim sử dụng thư viện `recharts`.
     - Trang quản lý người dùng **`AdminUsersPage.jsx`** (`/admin/users`): Bảng danh sách tài khoản, bộ lọc role, modal đổi quyền và nút khóa tài khoản nhanh.
* **Người phụ trách:** **Member 3** (Frontend) + **Member 4** (Backend).

---

#### 13. 🔹 Nâng cấp UC12: Trình Thiết Kế Ma Trận Ghế Trực Quan (Seat Matrix Visualizer)
* **Trạng thái:**  **HOÀN THÀNH 100%**.
* **Đã hoàn thiện:**
  - Bổ sung xem nhanh sơ đồ ghế trực tiếp (`RoomMatrixPreview.jsx`) ngay trong bảng danh sách phòng chiếu tại `AdminRoomsPage.jsx`.
  - Nâng cấp `SeatLayoutEditor.jsx` với 2 chế độ: Chế độ Xoay vòng (Click to Cycle: Standard ➔ VIP ➔ Sweetbox ➔ Lối đi ➔ Standard) và Chế độ Cọ tô (Brush Painter kèm kéo rê chuột drag-to-paint).
  - Bổ sung các mẫu bố trí nhanh (Hàng giữa VIP, Hàng cuối Sweetbox, Đặt lại chuẩn) và nút tô nhanh từng hàng ghế.
* **Người phụ trách:** **Member 1** (Hoàn thành).

---

## 👥 3. BẢNG PHÂN CHIA NHIỆM VỤ THEO THÀNH VIÊN (TEAM ALLOCATION)

| Thành viên | Role chính | Use Cases đã hoàn thành | Use Cases phụ trách tiếp theo | Nhiệm vụ trọng tâm các giai đoạn tới |
|:---|:---|:---:|:---:|:---|
| **Member 1** | **Backend / Catalog Lead** | `UC02`, `UC11`, `UC14`, `UC12` | **Hỗ trợ Code review, Optimize Catalog** | Tối ưu API Catalog; hỗ trợ thiết kế database và review code hệ thống. |
| **Member 2** | **Core Backend Engineer** | `UC03` (Redis Lock & Seat Map), `UC05` (E-ticket & History) | **UC04 (Payment Core), UC08, UC15 (BE)** | Tích hợp cổng thanh toán VNPAY/MoMo + Mock Gateway; Thuật toán tìm cụm vé nhóm; API kiểm tra soát vé camera QR. |
| **Member 3** | **Frontend / UI-UX Lead** | `UC01` (Auth UI), `UC02, UC03 (FE)`, `UC05` (Ticket Stub & PDF) | **UC04 (Checkout UI), UC15 (Scan UI), UC16, UC18** | Xây dựng CheckoutPage & Payment Sandbox, StaffCheckinPage (quét camera), StaffPosPage, AdminDashboard. |
| **Member 4** | **AI & Business Logic Engineer** | `UC09` (Verified Reviews & Moderation) | **UC06, UC07, UC10, UC13, UC17, UC18 (BE)** | Tích hợp Gemini 1.5 Flash + pgvector RAG cho CinemBot; AI Review Summary; Tích lũy điểm thành viên; Bảng giá động; Dashboard Analytics APIs. |

---

## 🗓️ 4. TIMELINE TRIỂN KHAI CHI TIẾT (SPRINT 3 & SPRINT 4)

```mermaid
gantt
    title LỘ TRÌNH TRIỂN KHAI CÁC TÍNH NĂNG CÒN LẠI
    dateFormat  YYYY-MM-DD
    
    section Đã hoàn thành (Done)
    UC05 Vé điện tử QR HMAC & Lịch sử đặt vé       :done, p3, 2026-11-04, 2026-11-06
    UC09 Đánh giá phim người mua vé thực           :done, p10, 2026-11-04, 2026-11-06
    Nâng cấp Sơ đồ ma trận ghế UC12               :done, p14, 2026-11-04, 2026-11-05

    section Sprint 3 (Thanh Toán & AI)
    UC04 Tích hợp Cổng VNPAY / MoMo / Mock Gateway  :active, p1, 2026-11-06, 2026-11-13
    UC04 Xây dựng Trang Checkout & Thanh toán FE   :active, p2, 2026-11-08, 2026-11-14
    UC06 RAG CinemBot (Gemini + pgvector)          :p4, 2026-11-07, 2026-11-16
    UC07 Tóm tắt Đánh giá phim bằng AI             :p5, 2026-11-14, 2026-11-18
    UC10 Tích điểm thành viên & Trang Profile      :p6, 2026-11-15, 2026-11-20
    
    section Sprint 4 (Vận Hành & Tối Ưu Doanh Thu)
    UC08 Đặt vé nhóm ghế liền nhau                :p7, 2026-11-21, 2026-11-26
    UC15 Camera quét QR soát vé vào cửa (Staff)    :p8, 2026-11-22, 2026-11-28
    UC16 Màn hình POS Bắp nước tại quầy (Staff)    :p9, 2026-11-24, 2026-11-30
    UC13 Bảng giá động & Phụ thu linh hoạt         :p11, 2026-11-27, 2026-12-02
    UC17 Gợi ý lịch chiếu tối ưu AI                :p12, 2026-11-29, 2026-12-03
    UC18 Dashboard Báo cáo Doanh thu & Quản lý User:p13, 2026-11-28, 2026-12-05
```

---

## 📌 5. QUY TẮC PHỐI HỢP & DEFINITION OF DONE (DoD)

1. **Git Branching:** Luôn rẽ nhánh từ `dev`: `<type>/<scope>-<tên-ngắn-gọn>` (ví dụ: `feat/be-vnpay-payment`, `feat/fe-checkout-page`, `feat/ai-cinembot-rag`).
2. **Conventional Commits:** Bắt buộc tuân thủ `<type>(<scope>): <mô tả>` bằng tiếng Anh (ví dụ: `feat(be): integrate vnpay sandbox payment url generator`).
3. **CI/CD Quality Gate:** Mỗi PR trước khi merge vào `dev` bắt buộc phải tự động pass:
   - Frontend: `npm run lint` & `npm run build` không lỗi.
   - Backend: `./mvnw compile test-compile` không lỗi.
   - Tuyệt đối không commit file `.env` hoặc secret key của dịch vụ thanh toán lên GitHub.
