# 📋 KẾ HOẠCH TRIỂN KHAI & THEO DÕI TIẾN ĐỘ HỆ THỐNG (UC01 – UC19)
### Hệ thống Đặt vé Xem phim & Quản lý Cụm rạp Cinem (SDP v2.0 & SAD v2.0)
> **Cập nhật ngày:** 13/12/2026
> **Mục tiêu:** Cập nhật hiện trạng thực tế toàn bộ hệ thống sau khi hoàn thành thêm **UC10 (Hội viên & Điểm thưởng)**, **UC13 (Bảng giá động linh hoạt)**, **UC17 (AI Showtime Optimization)**, cải tiến **UC05 (Phân loại vé & Tra cứu khách vãng lai)** và **Hệ thống gửi Email vé/bắp nước**. UC06 và UC07 đã có code path trong repo nhưng vẫn cần release/acceptance evidence riêng trước khi đánh dấu hoàn tất như các UC đã release-gate.

> **Role mapping:** “Cinema Manager” is a business actor label. The current
> codebase has no separate manager role; admin-protected operations, including
> UC17, require `ROLE_ADMIN`. The seeded `manager@cinem.vn` account is
> `ROLE_STAFF` and is not an authorized UC17 actor.

---

## 📊 1. BẢNG TỔNG QUAN TIẾN ĐỘ 19 USE CASE

| UC ID | Tên Use Case | Phân hệ (Bounded Context) | Actor chính | Ưu tiên | Trạng thái hiện tại | Tiến độ |
|:---:|---|---|:---:|:---:|:---:|:---:|
| **UC01** | User Authentication & Profile | `IdentityAccess` | Guest / Customer | High | 🟢 **HOÀN THÀNH 100%** (JWT, Google OAuth, Profile, Avatar, Đổi mật khẩu) | 100% |
| **UC02** | Search & View Movies | `TheaterCatalog` | Guest / Customer | High | 🟢 **HOÀN THÀNH 100%** (Unaccent Search, Catalog phim đang/sắp chiếu, Movie Detail) | 100% |
| **UC03** | Book Ticket & Select Seats | `TicketingReservation` | Customer / Guest | **Critical** | 🟢 **HOÀN THÀNH 100%** (Sơ đồ ghế trực quan, Redis Lock 5m, Chống đặt trùng) | 100% |
| **UC04** | Process Payment & F&B | `TicketingReservation` & `POS` | Customer / Guest | **Critical** | 🟢 **HOÀN THÀNH 100%** (Cổng VNPAY Sandbox HMAC-SHA512, Mock Fallback Sandbox 00/24, IPN Webhook, Trang thanh toán `/payment/mock-checkout` & `/payment/callback`) | 100% |
| **UC05** | View E-ticket & History | `TicketingReservation` | Customer / Guest | High | 🟢 **HOÀN THÀNH 100%** (Vé QR chữ ký HMAC-SHA256, Lịch sử đặt vé Chưa xem/Đã xem, Cuống vé Cinema Stub, In 1 trang & PDF, Tra cứu đơn khách vãng lai) | 100% |
| **UC06** | Chat with CinemBot (RAG Chatbot) | `CustomerEngagement` | Customer / Guest | High | 🟡 **Đã có implementation** (RAG backend/frontend, pgvector và Gemini; còn release/acceptance evidence) | — |
| **UC07** | Read AI Review Summary | `CustomerEngagement` | Customer / Guest | Medium | 🟡 **Đã có implementation** (review summary backend/frontend và fallback; còn release/acceptance evidence) | — |
| **UC08** | Group Booking (Contiguous Allocation) | `TicketingReservation` | Customer / Guest | High | 🟢 **HOÀN THÀNH 100%** (Thuật toán sliding window quét từ tâm rạp ra ngoài, chấm điểm góc nhìn, tránh ghế lẻ, lock Redis 5 phút, UI đặt vé nhóm 2–8 người) | 100% |
| **UC09** | Write Verified Review | `CustomerEngagement` | Customer (Đã xem) | Medium | 🟢 **HOÀN THÀNH 100%** (Gating vé CHECKED_IN, Bộ lọc từ khóa nhạy cảm tiếng Việt, Thống kê phân bổ sao, Huy hiệu bảo chứng) | 100% |
| **UC10** | Manage Membership & Points | `CustomerEngagement` | Customer (Member) | Medium | 🟢 **HOÀN THÀNH 100%** (Tích lũy 5% điểm, Nâng hạng Silver/Gold/Platinum, Thẻ kim loại shimmer, Đổi ưu đãi, Kho Voucher cá nhân & Áp mã 1 chạm) | 100% |
| **UC11** | Manage Movie Catalog | `TheaterCatalog` | Cinema Manager / Admin | High | 🟢 **HOÀN THÀNH 100%** (Admin CRUD Phim, Thể loại, Định dạng 2D/3D/IMAX, Trạng thái) | 100% |
| **UC12** | Manage Rooms & Seats | `TheaterCatalog` | Cinema Manager / Admin | High | 🟢 **HOÀN THÀNH 100%** (Admin CRUD Phòng chiếu, Ma trận ghế vật lý & Seat Studio Visualizer chế độ Cycle/Brush) | 100% |
| **UC13** | Manage Flexible Pricing | `RevenueOptimization` | Cinema Manager | Medium | 🟢 **HOÀN THÀNH 100%** (Bảng giá động: Phụ thu phòng IMAX/3D, loại ghế VIP/Sweetbox, Giờ vàng 18h–22h, Cuối tuần, Kiểm tra xung đột & UI Admin Pricing) | 100% |
| **UC14** | Schedule Showtimes | `TheaterCatalog` | Cinema Manager | **Critical** | 🟢 **HOÀN THÀNH 100%** (Xếp lịch chống xung đột + 15m cleaning buffer, Đổi trạng thái suất chiếu) | 100% |
| **UC15** | Scan QR Check-in | `TicketingReservation` | Cinema Staff | High | 🟢 **HOÀN THÀNH 100%** (Quét QR HMAC bằng camera + nhập mã tay, khóa dòng chống quét trùng, cửa sổ -30/+20 phút, audit log, `StaffCheckinPage` `/staff/checkin`) | 100% |
| **UC16** | Manage F&B POS | `PointOfSale` | Cinema Staff | High | 🟢 **HOÀN THÀNH 100%** (Quầy giao nhận bắp nước Staff `/staff/fnb`, Quét QR vé/nhập mã FNB-xxxx, 1-click fulfill, Khóa dòng chống nhận trùng & Lịch sử giao món) | 100% |
| **UC17** | AI Showtime Optimization | `RevenueOptimization` | Cinema Manager → `ROLE_ADMIN` | Medium | 🟢 **HOÀN THÀNH 100%** (P0–P7: implementation, live E2E, rollback, evidence và release gate) | 100% |
| **UC18** | Executive Dashboard & RBAC | `IdentityAccess` & `Revenue` | Cinema Manager / Admin | High | 🟢 **HOÀN THÀNH 100%** (Dashboard doanh thu `/admin/dashboard` + Quản lý người dùng & phân quyền `/admin/users`) | 100% |
| **UC19** | Manage Promotions & Discounts (F17) | `RevenueOptimization` & `POS` | Cinema Manager / Admin | High | 🟢 **HOÀN THÀNH 100%** (`/admin/promotions`, CRUD chiến dịch khuyến mãi & voucher, giới hạn lượt dùng nguyên tử, kênh áp dụng, lịch trình, tạm ngưng & audit log) | 100% |

### 📈 TỔNG KẾT TỶ LỆ HOÀN THÀNH
* **17 / 19 Use Cases đã hoàn thành 100%:** `UC01`, `UC02`, `UC03`, `UC04`, `UC05`, `UC08`, `UC09`, `UC10`, `UC11`, `UC12`, `UC13`, `UC14`, `UC15`, `UC16`, `UC17`, `UC18`, `UC19` (**89.5%** số lượng UC).
* **2 / 19 Use Cases còn lại:** 2 tính năng AI (`UC06`, `UC07`).
* **Ước tính tiến độ toàn dự án hiện tại:** **~94% khối lượng công việc**.

---

## 🎯 2. CHI TIẾT CÁC TÍNH NĂNG VỪA HOÀN THÀNH (SPRINT 3 UPDATE)

### 1. 🔹 UC10: Quản Lý Thành Viên & Tích Lũy Điểm Thưởng (Customer Loyalty) — 🟢 HOÀN THÀNH 100%
* **Backend (`com.example.cinem.engagement`):**
  - Thực thể `LoyaltyAccount`, `PointTransaction`, `Coupon`.
  - Tự động tích lũy: Cứ mỗi đơn hàng thanh toán thành công, hệ thống tự động tích lũy 5% tổng giá trị (1.000 VNĐ = 1 điểm thưởng) qua `LoyaltyService.accruePointsForBooking`.
  - Nâng hạng tự động: `SILVER` (< 150 điểm), `GOLD` (150 – 500 điểm), `PLATINUM` (> 500 điểm).
  - API đổi điểm lấy mã giảm giá vé hoặc bắp nước: `POST /api/v1/loyalty/redeem`.
  - API danh sách mã giảm giá khả dụng: `GET /api/v1/loyalty/me/coupons` và `GET /api/v1/fnb/coupons`.
* **Frontend (`ticket-frontend`):**
  - Trang hồ sơ hội viên **`MemberProfilePage.jsx`** (`/customer/member`):
    - Thẻ thành viên kim loại với hiệu ứng ánh kim (Silver / Gold / Platinum).
    - Thanh tiến trình tích điểm trực quan hiển thị số điểm cần để nâng hạng kế tiếp.
    - Tab `[🎁 Đổi ưu đãi]`: Đổi điểm lấy voucher giảm 20k, 50k, miễn phí bắp nước.
    - Tab `[🎟️ Kho Voucher]`: Danh sách voucher cá nhân đang sở hữu kèm nút sao chép mã.
    - Tab `[📜 Lịch sử điểm]`: Biến động cộng/trừ điểm minh bạch.
  - Tích hợp vào quy trình thanh toán vé (`FnbSelectionPage.jsx`): Cho phép nhập mã trực tiếp hoặc chọn nhanh 1-chạm từ kho voucher khả dụng.

---

### 2. 🔹 UC13: Bảng Giá Động & Quy Tắc Phụ Thu Linh Hoạt (Flexible Pricing Engine) — 🟢 HOÀN THÀNH 100%
* **Backend (`com.example.cinem.revenue`):**
  - Thực thể `PricingRule` và migration `20261106000001_flexible_pricing.sql`.
  - Dịch vụ tính giá độc lập `TicketPriceCalculator` & `PricingCalculationService`:
    $$\text{Giá vé} = \text{Giá gốc suất chiếu} + \text{Phụ thu định dạng phòng (IMAX/3D)} + \text{Phụ thu loại ghế (VIP/Sweetbox)} + \text{Phụ thu Giờ vàng (18h–22h)} + \text{Phụ thu Cuối tuần}$$
  - Cơ chế kiểm tra xung đột quy tắc giá (Conflict Detection) và sắp xếp độ ưu tiên `priority`.
  - Tích hợp tính giá tự động vào sơ đồ ghế `GET /api/v1/showtimes/{id}/seats` và tạo đơn `POST /api/v1/bookings`.
  - API quản trị quy tắc giá đầy đủ: `GET/POST/PUT/DELETE /api/v1/pricing/rules` và API ước tính giá `POST /api/v1/pricing/estimate`.
* **Frontend (`ticket-frontend`):**
  - Trang quản trị bảng giá **`AdminPricingRulesPage.jsx`** (`/admin/pricing`):
    - Danh sách quy tắc giá động, lọc theo trạng thái kích hoạt.
    - Modal tạo/chỉnh sửa quy tắc với đầy đủ điều kiện: Loại phòng, loại ghế, khung giờ vàng, các ngày trong tuần (T2–CN), ngày lễ, mức phụ thu cố định hoặc theo phần trăm (%).
    - Công cụ mô phỏng giá vé thử nghiệm (Pricing Simulator) tức thì cho nhân viên quản lý.

---

### 3. 🔹 Nâng cấp UC05 & POS: Lọc Vé Phân Loại, Tra Cứu Khách & Gửi Email — 🟢 HOÀN THÀNH 100%
* **Lọc phân loại vé:**
  - Sửa lỗi truy vấn trạng thái `UPCOMING` / `WATCHED` trong `BookingOrderRepository` dựa trên mốc thời gian bắt đầu chiếu `showtime.startTime` so với thời gian hiện tại.
  - Phân tab mượt mà: "Tất cả", "Chưa xem" (Upcoming), "Đã xem" (Watched), "Đã hủy" (Cancelled).
* **Popup Tra cứu đơn khách vãng lai ([`GuestOrderLookupModal.jsx`](file:///d:/cinem/ticket-frontend/src/components/ticket/GuestOrderLookupModal.jsx)):**
  - Modal nổi chính giữa màn hình với nền tối mờ cao cấp (`backdrop-filter: blur(8px)`).
  - Cho phép khách vãng lai tra cứu nhanh cả Vé xem phim (`CNM-...`) và Đơn bắp nước (`FNB-...`) bằng mã đơn + email đặt hàng.
* **Phiếu nhận bắp nước điện tử ([`FnbReceiptModal.jsx`](file:///d:/cinem/ticket-frontend/src/components/ticket/FnbReceiptModal.jsx)):**
  - Giao diện Cuống vé Concession sang trọng có răng cưa khuyết mép, mã nhận món to rõ, QR code đọc tại máy quét quầy, danh sách từng món và hướng dẫn nhận phần ăn.
* **Email Thông báo tự động (`EmailService.java`):**
  - Tích hợp Spring Mail gửi email HTML chuyên nghiệp khi đặt vé thành công hoặc đặt bắp nước online độc lập.

---

## 🎯 3. CHI TIẾT CÁC HẠNG MỤC CÒN THIẾU CẦN LÀM (THEO THỨ TỰ ƯU TIÊN)

```mermaid
flowchart TD
    subgraph Sprint3["GIAI ĐOẠN 1: THANH TOÁN & BÁN LẺ (Ưu tiên cao nhất)"]
        UC04["UC04: Cổng thanh toán VNPAY / MoMo / Mock Gateway & Trang Checkout"]
        UC15["UC15: Ứng dụng quét QR soát vé Camera (Staff Check-in)"]
        UC16["UC16: Màn hình POS bán bắp nước tại quầy (Staff POS)"]
    end

    subgraph Sprint4["GIAI ĐOẠN 2: AI ASSISTANT & VÉ NHÓM (Ưu tiên cao)"]
        UC06["UC06: Trợ lý ảo CinemBot RAG (Gemini + pgvector)"]
        UC07["UC07: Tóm tắt Đánh giá phim bằng AI (Pros/Cons)"]
        UC08["UC08: Đặt vé nhóm tự động phân bổ ghế liền kề"]
    end

    subgraph Sprint5["GIAI ĐOẠN 3: BÁO CÁO & TỐI ƯU HÓA (Hoàn thiện)"]
        UC18["UC18: Dashboard Báo cáo Doanh thu & Phân quyền Admin"]
        UC17["UC17: AI Showtime Optimization (Gợi ý lịch chiếu tối ưu)"]
    end

    Sprint3 --> Sprint4 --> Sprint5
```

---

### GIAI ĐOẠN 1: THANH TOÁN, SOÁT VÉ & BÁN HÀNG TẠI QUẦY (Sprint 3)

#### 1. ✅ UC04: Cổng Thanh Toán & Trang Checkout Chính Thức (Critical)
* **Hiện trạng (100%):** Đã triển khai giỏ hàng bắp nước, voucher, lưu đơn `booking_orders`, gửi email, VNPAY Sandbox, MoMo/VietQR, Mock Payment và callback/IPN có xác thực chữ ký.
* **Các phần đã triển khai:**
  1. **Backend (`com.example.cinem.payment`):**
     - Module sinh URL thanh toán **VNPAY Sandbox** (HMAC-SHA512).
     - Module sinh mã QR **MoMo Sandbox / VietQR** chuyển khoản ngân hàng.
     - Xây dựng **Mock Payment Sandbox** (để giảng viên/giám khảo test offline 1 cú click là thanh toán thành công ngay mà không cần tài khoản ngân hàng thật).
     - Endpoint Callback / IPN (`GET/POST /api/v1/payment/callback/{provider}`): Xác thực chữ ký số, chuyển trạng thái đơn sang `PAID`, giải phóng lock Redis, kích hoạt mã vé chính thức.
  2. **Frontend (`ticket-frontend`):**
     - Trang thanh toán chính thức **`CheckoutPage.jsx`** (`/checkout/:orderCode`): Tóm tắt đơn hàng (vé + bắp nước + voucher), đồng hồ đếm ngược 5 phút giữ ghế, chọn cổng thanh toán (VNPAY, MoMo, VietQR, Mock Pay).
     - Trang kết quả **`BookingSuccessPage.jsx`**: Thông báo thành công, nút xem vé ngay, hướng dẫn check-in.
* **Phụ trách:** **Member 2** (Backend) + **Member 3** (Frontend).

#### 2. 🔹 UC15: Ứng Dụng Quét Mã QR Soát Vé Tại Rạp (Staff QR Check-in) — 🟢 HOÀN THÀNH 100%
* **Hiện trạng (100%):** Đã hoàn thành. Contract thực tế:
  - `POST /api/v1/tickets/checkin` `{qrPayload, gateId?}` và `POST /api/v1/tickets/manual-checkin` `{ticketCode, gateId?}` (`@PreAuthStaff` = STAFF + ADMIN).
  - Mọi kết quả nghiệp vụ trả HTTP 200 với `outcome`: `ADMITTED`, `ALREADY_USED`, `TOO_EARLY`, `TOO_LATE`, `INVALID_QR`, `NOT_FOUND`, `TICKET_CANCELLED`, `SHOWTIME_CANCELLED`, `ORDER_NOT_PAID`.
  - Vé bị khóa dòng (`PESSIMISTIC_WRITE`): nhiều cổng quét cùng lúc chỉ cho vào một lần. Mọi lượt quét được ghi `audit_logs`.
  - Cửa sổ soát vé cấu hình qua `CHECKIN_EARLY_MINUTES` / `CHECKIN_LATE_MINUTES` (mặc định 30 / 20).
  - Camera chỉ mở trên `localhost` hoặc HTTPS (dùng tunnel HTTPS khi test bằng điện thoại).
* **Phạm vi ban đầu:**
  1. **Backend (`com.example.cinem.ticketing`):**
     - Endpoint `POST /api/v1/tickets/checkin` (yêu cầu role `ROLE_STAFF` hoặc `ROLE_ADMIN`):
       - Nhận chuỗi payload mã QR từ camera ➔ Giải mã và xác thực chữ ký HMAC-SHA256 (`TicketSecurityService`).
       - Kiểm tra thời gian: Chỉ cho phép check-in trước giờ chiếu tối đa 30 phút và sau giờ chiếu tối đa 20 phút.
       - Cập nhật vé sang `CHECKED_IN`, lưu `checked_in_at` và `checked_in_by`.
       - Chống quét trùng (báo lỗi vé đã vào cửa nếu quét lần 2).
  2. **Frontend (`ticket-frontend`):**
     - Trang quét vé dành cho nhân viên **`StaffCheckinPage.jsx`** (`/staff/checkin`):
       - Mở camera thiết bị quét mã QR tự động bằng `@yudiel/react-qr-scanner` hoặc `html5-qrcode`.
       - Giao diện phản hồi trực quan tức thì:
         - **Hợp lệ:** Màn hình viền xanh + Âm thanh "Ting" + Thông tin phim, số ghế và danh sách bắp nước khách cần nhận.
         - **Không hợp lệ / Đã dùng:** Màn hình rung viền đỏ + Âm thanh cảnh báo.
* **Phụ trách:** **Member 2** (Backend) + **Member 3** (Frontend).

#### 3. ✅ UC16: Màn Hình POS Bán Bắp Nước Tại Quầy (Staff F&B POS)
* **Hiện trạng (100%):** Đã triển khai API tạo/tra cứu đơn, cập nhật `FULFILLED`, QR Concession và giao diện trạm giao nhận Staff tại `/staff/fnb`.
* **Các phần đã triển khai:**
  1. **Frontend (`ticket-frontend`):**
     - Trang trạm giao nhận Staff **`StaffFnbPage.jsx`** (`/staff/fnb`):
       - Tab **"Giao bắp nước"**: quét QR hoặc nhập mã `FNB-...` để tra cứu đơn, khách hàng, vé, suất chiếu và các món cần giao.
       - Nút "Xác nhận đã giao món" gọi `POST /api/v1/staff/fnb/orders/{receiptCode}/fulfill`; giao diện hiển thị trạng thái đã giao và người thực hiện.
       - Lịch sử giao nhận và khóa dòng database chống xác nhận trùng.
* **Phụ trách:** **Member 3** (Frontend Lead).

---

### GIAI ĐOẠN 2: TRỢ LÝ AI & ĐẶT VÉ NHÓM (Sprint 4)

#### 4. 🔹 UC06: Trợ Lý Ảo CinemBot RAG (Google Gemini `RAG_CHAT_MODEL` + pgvector)
* **Hiện trạng:** Đã có implementation backend/frontend, pgvector ingest/search và fallback khi Gemini không khả dụng; còn release/acceptance evidence riêng.
* **Các phần đã triển khai / cần xác nhận:**
  1. **Backend (`com.example.cinem.engagement`):**
     - Bật extension `vector` trên PostgreSQL (`CREATE EXTENSION IF NOT EXISTS vector`).
     - RAG ingest hiện chạy ở service Python: đọc các nguồn phim, review, knowledge và pricing từ PostgreSQL, chunking, dùng `intfloat/multilingual-e5-small` local (384 chiều), rồi upsert vào `knowledge_embeddings`.
     - RAG Search Service truy vấn cosine similarity (`ORDER BY embedding <=> query_vector LIMIT k`) từ pgvector, ghép context có citation và gửi tới Gemini để sinh câu trả lời.
     - Endpoint Server-Sent Events (SSE): `POST /api/v1/chat/message` streaming phản hồi theo thời gian thực.
  2. **Frontend:**
     - Widget nổi **`CinemBotWidget.jsx`** ở góc dưới cùng bên phải: Bong bóng chat, hiệu ứng gõ chữ streaming, gợi ý câu hỏi nhanh (Prompt chips).
  3. **Còn lại:** Chạy và lưu release/acceptance evidence cho flow thật.
* **Phụ trách:** **Member 4** (AI Engineer).

#### 5. 🔹 UC07: Tóm Tắt Đánh Giá Phim Bằng AI (AI Review Summary)
* **Hiện trạng:** Đã có implementation backend/frontend, Gemini enrichment và deterministic fallback; còn release/acceptance evidence riêng.
* **Các phần đã triển khai / cần xác nhận:**
  1. **Backend:** Service gọi Gemini theo `GEMINI_SUMMARY_MODEL` (mặc định `gemini-2.5-flash`) để phân tích tổng hợp các nhận xét của khán giả, trích xuất cấu trúc JSON gồm: `pros` (Ưu điểm), `cons` (Nhược điểm), `consensus` (Đồng thuận chung), `sentimentScore`.
  2. **Frontend:** Thẻ component **`AiReviewSummary.jsx`** nhúng vào đầu trang chi tiết phim `MovieDetailPage.jsx`.
  3. **Còn lại:** Chạy và lưu release/acceptance evidence cho flow thật.
* **Phụ trách:** **Member 4** (AI Engineer).

#### 6. ✅ UC08: Đặt Vé Nhóm Tự Động Phân Bổ Ghế Liền Kề (Group Booking - Contiguous Allocation)
* **Hiện trạng (100%):** Đã triển khai thuật toán tìm cụm ghế liền kề, endpoint auto-allocation, Redis auto-lock và UI đặt vé nhóm 2–8 người.
* **Các phần đã triển khai:**
  1. **Backend:** Thuật toán `findContiguousSeats(showtimeId, groupSize)`: Quét ma trận ghế từ hàng trung tâm ra ngoài, tìm dãy N ghế trống liên tiếp chưa bị khóa/đặt, khoảng cách tới tâm màn hình nhỏ nhất. Endpoint `POST /api/v1/showtimes/{id}/seats/auto-allocate`.
  2. **Frontend:** Thêm bảng chọn "Đặt vé nhóm" tại `SeatSelectionPage.jsx` (Chọn 3–8 người ➔ Bấm "Tìm ghế đẹp nhất" ➔ Tự động highlight chùm ghế).
* **Phụ trách:** **Member 2** (Core Backend).

---

### GIAI ĐOẠN 3: BÁO CÁO ĐIỀU HÀNH & TỐI ƯU HÓA AI (Sprint 5)

#### 7. 🔹 UC18: Executive Dashboard & Quản Trị Người Dùng (Admin Analytics & RBAC)
* **Hiện trạng (100% — hoàn thành):** Dashboard doanh thu (`GET /api/v1/admin/analytics/dashboard`, trang `/admin/dashboard`) và Quản lý người dùng & phân quyền (`GET/PUT /api/v1/admin/users`, trang `/admin/users`) đều đã xong.
* **Nhiệm vụ cần làm:**
  1. **Backend:** ✅ Endpoint thống kê `GET /api/v1/admin/analytics/dashboard` (doanh thu vé, doanh thu F&B, tỷ lệ lấp đầy, biểu đồ 7 ngày gần nhất, top phim ăn khách) và ✅ Quản trị người dùng `GET/PUT /api/v1/admin/users`.
  2. **Frontend:** ✅ Trang **`AdminDashboardPage.jsx`** (KPI cards, biểu đồ `recharts`); ✅ **`AdminUsersPage.jsx`** (quản lý phân quyền role, khóa tài khoản).
* **Phụ trách:** **Member 3** (Frontend) + **Member 4** (Backend).

#### 8. 🔹 UC17: AI Showtime Optimization (Tối Ưu Hóa Suất Chiếu Bằng AI)
* **Hiện trạng (100%):** Đã hoàn tất implementation, live E2E, failure/rollback testing, evidence package và P7 release gate.
* **Đã hoàn thành:** FastAPI forecast service và deterministic CP-SAT optimizer dự báo nhu cầu, tự chọn số lượng và phân bổ proposal theo các rule của UC14; deterministic Greedy chỉ là fallback. Java backend cung cấp API, Apply transaction rollback và tích hợp proposal vào lịch chiếu; frontend hiển thị proposal/heatmap, cho phép bỏ chọn và áp dụng suất chiếu.
* **Vai trò của Gemini:** Gemini chỉ tạo phần giải thích bằng ngôn ngữ tự nhiên cho proposal. Gemini không quyết định phim, phòng hoặc thời gian chiếu; proposal được tạo bởi forecast service và CP-SAT optimizer.
* **Đã xác minh:** Admin `ROLE_ADMIN` propose/apply production path, persistence vào PostgreSQL qua UC14, locked/cap/format/time/overlap rules, failure responses và all-or-nothing rollback. Daily cap dùng final-state `max(1, floor(N / 2))` theo ngày Vietnam, không có single-movie exception; dữ liệu history là simulated/demo data.
* **Phụ trách:** **Member 4** (AI Engineer).

---

## ✅ 4. CHECKLIST KIỂM TRA TIẾN ĐỘ CHI TIẾT (PROGRESS CHECKLIST)

Dưới đây là checklist chi tiết để nhóm kiểm tra và đánh dấu tiến độ công việc:

### 🟢 Nhóm đã hoàn thành 100% (Done)
- [x] **UC01: Xác thực & Hồ sơ cá nhân**
  - [x] Đăng ký, đăng nhập bằng JWT Access + Refresh token
  - [x] Đăng nhập nhanh bằng Google OAuth2
  - [x] Xem và cập nhật thông tin cá nhân, avatar, đổi mật khẩu
- [x] **UC02: Danh mục phim & Tìm kiếm**
  - [x] Lọc phim đang chiếu / sắp chiếu
  - [x] Tìm kiếm phim không dấu tiếng Việt (Unaccent PostgreSQL)
  - [x] Xem chi tiết phim, thời lượng, trailer, giới hạn độ tuổi (P, K, T13, T16, T18)
- [x] **UC03: Chọn suất chiếu & Khóa ghế thời gian thực**
  - [x] Chọn ngày chiếu và xem các suất chiếu theo định dạng phòng
  - [x] Sơ đồ ghế động theo từng phòng chiếu
  - [x] Khóa ghế tạm thời trên Redis trong 5 phút, chống tranh chấp ghế
- [x] **UC05: Vé điện tử & Lịch sử đặt vé**
  - [x] Ký số vé bằng HMAC-SHA256 chống làm giả
  - [x] Lịch sử đặt vé phân loại trạng thái: Chưa xem (Upcoming), Đã xem (Watched), Đã hủy
  - [x] Cuống vé điện tử Cinema Stub xem trực tiếp, xuất ảnh PNG và xuất PDF chuẩn 1 trang
  - [x] Modal tra cứu vé và đơn hàng dành cho khách vãng lai (Guest Lookup)
- [x] **UC09: Đánh giá bảo chứng người xem thực**
  - [x] Gating chỉ tài khoản có vé `CHECKED_IN` mới được gửi đánh giá
  - [x] Bộ lọc từ ngữ thô tục/nhạy cảm tiếng Việt tự động
  - [x] Thống kê phân bổ sao (1–5 sao), điểm trung bình và huy hiệu người xem thực
- [x] **UC10: Hội viên & Tích lũy điểm thưởng**
  - [x] Tích lũy 5% giá trị đơn hàng thành điểm thưởng (1.000đ = 1 điểm)
  - [x] Tự động nâng hạng Silver / Gold / Platinum
  - [x] Trang MemberProfilePage thẻ kim loại, xem thanh tiến trình điểm
  - [x] Đổi điểm lấy voucher giảm giá và kho voucher cá nhân
  - [x] Áp dụng voucher 1 chạm trong luồng đặt vé và bắp nước
- [x] **UC11: Quản lý Danh mục Phim (Admin)**
  - [x] CRUD thông tin phim, thể loại, định dạng
  - [x] Cập nhật poster, trailer URL, ngày phát hành
- [x] **UC12: Quản lý Phòng chiếu & Ma trận ghế (Admin)**
  - [x] CRUD phòng chiếu và loại phòng (Standard 2D, 3D, IMAX)
  - [x] Trình thiết kế ma trận ghế trực quan (Seat Studio: Click to Cycle & Drag Brush)
- [x] **UC13: Bảng giá động linh hoạt (Flexible Pricing)**
  - [x] Quản lý quy tắc phụ thu phòng chiếu, ghế VIP/Sweetbox, khung giờ vàng, cuối tuần, ngày lễ
  - [x] Thuật toán tính giá vé tự động và cơ chế giải quyết xung đột quy tắc
  - [x] Trang Admin quản trị bảng giá và công cụ mô phỏng giá vé
- [x] **UC14: Xếp lịch chiếu phim (Admin)**
  - [x] Xếp lịch chiếu chống xung đột phòng chiếu kèm 15 phút dọn dẹp vệ sinh

---

### 🟡 Nhóm đang triển khai dở dang (In Progress)
- [x] **UC04: Thanh toán trực tuyến & Checkout (Đã hoàn thành 100%)**
  - [x] Chọn bắp nước và combo đi kèm trong luồng đặt vé
  - [x] Áp dụng mã giảm giá voucher trực tiếp
  - [x] Tự động gửi email vé điện tử và phiếu nhận bắp nước
  - [x] Tạo đơn F&B độc lập và lưu lịch sử đơn hàng
  - [x] Tích hợp URL thanh toán VNPAY Sandbox (chữ ký số HMAC-SHA512)
  - [x] Tích hợp mã QR MoMo Sandbox / VietQR
  - [x] Xây dựng Mock Payment Gateway (`/payment/mock-checkout`, mô phỏng 00/24 phục vụ demo chấm điểm zero-downtime)
  - [x] Xây dựng trang xử lý kết quả callback `/payment/callback` xác thực chữ ký và cập nhật vé điện tử an toàn ACID
- [x] **UC16: Màn hình bán bắp nước POS tại quầy (100%)**
  - [x] Backend API tạo đơn F&B tại quầy và online
  - [x] API tra cứu đơn theo mã biên nhận `FNB-...`
  - [x] API cập nhật trạng thái đã nhận món `FULFILLED`
  - [x] Cuống vé điện tử Concession Pass kèm QR code nhận món
  - [x] Giao diện trạm giao nhận Staff `StaffFnbPage.jsx` (`/staff/fnb`)
  - [x] Chức năng tra và giao đơn Pre-order của khách tại quầy

---

### ⚪ Nhóm chuẩn bị triển khai (Upcoming)
- [x] **UC15: Ứng dụng quét mã QR soát vé tại rạp (Staff Check-in)**
  - [x] API xác thực chữ ký HMAC-SHA256 và đổi trạng thái vé sang `CHECKED_IN`
  - [x] Kiểm tra ràng buộc khung giờ soát vé (trước 30m, sau 20m) và chống quét trùng
  - [x] Màn hình quét QR bằng camera điện thoại/laptop cho nhân viên `StaffCheckinPage.jsx`
  - [x] Nhập mã vé thủ công khi QR không đọc được
- [x] **UC06: Trợ lý ảo CinemBot RAG (Gemini + pgvector) — implementation**
  - [x] Kích hoạt extension `vector` trong PostgreSQL và lưu embedding tri thức rạp
  - [x] RAG pipeline: Query vector tương đồng ➔ Gửi context tới Gemini theo `RAG_CHAT_MODEL` (mặc định `gemini-3.5-flash-lite`)
  - [x] API streaming SSE và Widget chat nổi `CinemBotWidget.jsx`
  - [ ] Release/acceptance evidence cho flow thật
- [x] **UC07: Tóm tắt đánh giá phim bằng AI — implementation**
  - [x] Service phân tích Pros/Cons từ các review đã được bảo chứng
  - [x] Thẻ tổng kết AI hiển thị trên trang chi tiết phim
  - [ ] Release/acceptance evidence cho flow thật
- [x] **UC08: Đặt vé nhóm tự động tìm ghế liền kề**
  - [x] Thuật toán sliding window tìm dãy N ghế trống liên kề tối ưu khoảng cách tới tâm màn hình
  - [x] Endpoint `POST /api/v1/showtimes/{id}/seats/auto-allocate` tích hợp tính giá động và Redis auto-lock
  - [x] Bảng chọn vé nhóm 2–8 người và tự động highlight cụm ghế tại sơ đồ ghế `SeatSelectionPage.jsx`
- [x] **UC16: Quản lý Quầy Giao Nhận Bắp Nước Staff F&B Station** (🟢 100%)
  - [x] API tra cứu đơn bắp nước theo QR vé hoặc mã `FNB-xxxx` (`StaffFnbController`, `StaffFnbService`)
  - [x] Giao diện trạm bàn giao bắp nước Staff `/staff/fnb` (`StaffFnbPage.jsx`, `StaffNav.jsx`)
  - [x] Xác nhận giao món 1-chạm (`POST /api/v1/staff/fnb/orders/{receiptCode}/fulfill`)
  - [x] Khóa dòng database chống nhận trùng lặp & Lịch sử giao món trong ca trực
- [x] **UC18: Executive Dashboard & Phân quyền Admin** (🟢 100%)
  - [x] API thống kê doanh thu vé, F&B, tỷ lệ lấp đầy, top phim (`AnalyticsDashboardController`, `RevenueAnalyticsService`)
  - [x] Trang Dashboard trực quan hóa dữ liệu biểu đồ `recharts` (`AdminDashboardPage.jsx`, KPI Cards, Revenue Chart)
  - [x] Trang quản lý người dùng và phân quyền `ROLE_STAFF` / `ROLE_ADMIN` (`AdminUsersPage.jsx`, `UserRoleModal.jsx`, `UserManagementController`)
- [x] **UC17: AI Showtime Optimization (Tối ưu hóa lịch chiếu)** (🟢 100% — P0–P7 hoàn tất)
  - [x] Backend dự báo/optimizer Python, API Java và áp dụng lịch có transaction rollback
  - [x] Trang quản trị “Gợi ý AI”: chọn tuần, xem proposal/heatmap, bỏ chọn suất và áp dụng lịch
- [x] **UC19: Manage Promotions & Discounts (F17 - Quản lý Khuyến mãi & Voucher)** (🟢 100%)
  - [x] Migration `20261110000001_uc19_promotions_campaigns.sql` mở rộng bảng `coupons` hỗ trợ chiến dịch (`campaign_name`, `starts_at`, `usage_limit`, `used_count`, `applicable_channels`, `status`, `deactivation_reason`)
  - [x] CRUD API `/api/v1/admin/promotions` (`PromotionController`, `PromotionServiceImpl`), kiểm tra trùng mã & quy tắc giảm giá, tạm ngưng/kích hoạt lại kèm `audit_logs`
  - [x] Cơ chế cộng/hoàn quota nguyên tử (`incrementUsedCountAtomically` / `releaseUsedCountAtomically`) chống race condition khi áp dụng ở UC04 & UC16 (`CouponPolicyHelper`)
  - [x] Trang quản trị `AdminPromotionsPage.jsx` (`/admin/promotions`) với KPI summary, bộ lọc trạng thái/kênh và modal tạo/sửa/tạm ngưng

---

## 👥 5. BẢNG PHÂN CHIA NHIỆM VỤ THEO THÀNH VIÊN (UPDATED TEAM ALLOCATION)

| Thành viên | Role chính | Use Cases đã hoàn thành | Use Cases phụ trách tiếp theo | Nhiệm vụ trọng tâm các giai đoạn tới |
|:---|:---|:---:|:---:|:---|
| **Member 1** | **Backend / Catalog Lead** | `UC02`, `UC11`, `UC12`, `UC14` | **Hỗ trợ Code review & DB Indexing** | Rà soát hiệu năng queries, tối ưu database indexing, kiểm tra xung đột lịch chiếu và tham gia review code hệ thống. |
| **Member 2** | **Core Backend Engineer** | `UC03`, `UC04`, `UC05`, `UC08 (BE)`, `UC15 (BE)`, `UC16 (BE)` | **UC19 (Promotions BE & Atomic Quota)** | Hoàn thiện module quản lý chiến dịch khuyến mãi & kiểm soát quota nguyên tử khi thanh toán. |
| **Member 3** | **Frontend / UI-UX Lead** | `UC01`, `UC02, UC03 (FE)`, `UC04 (FE)`, `UC05`, `UC08 (FE)`, `UC10 (FE)`, `UC13 (FE)`, `UC15 (FE)`, `UC16 (FE)`, `UC18 (FE)` | **UC19 (Admin Promotions UI)** | Xây dựng giao diện quản lý chiến dịch khuyến mãi & voucher tại Admin Portal (`/admin/promotions`). |
| **Member 4** | **AI & Business Logic Engineer** | `UC09`, `UC10 (BE)`, `UC13 (BE)`, `UC17 (AI Scheduling)`, `UC18 (Analytics BE)` | **UC06 (RAG CinemBot), UC07 (AI Summary) release evidence** | Tích hợp Google Gemini theo biến cấu hình + PostgreSQL pgvector cho CinemBot RAG; tóm tắt đánh giá phim bằng AI; duy trì optimizer và model serving UC17. |

---

## 🗓️ 6. LỘ TRÌNH TRIỂN KHAI THỰC TẾ (TIMELINE GANTT CHART)

```mermaid
gantt
    title LỘ TRÌNH HOÀN THIỆN CÁC TÍNH NĂNG CỦA HỆ THỐNG CINEM
    dateFormat  YYYY-MM-DD
    
    section Đã hoàn thành (100% Done)
    UC01 Xác thực tài khoản & Google OAuth         :done, u1, 2026-10-25, 2026-10-31
    UC02 Danh mục phim & Tìm kiếm không dấu        :done, u2, 2026-10-27, 2026-11-02
    UC03 Chọn suất chiếu & Khóa ghế Redis          :done, u3, 2026-10-30, 2026-11-04
    UC11 Quản lý Phim & UC14 Xếp lịch chiếu        :done, u11, 2026-10-28, 2026-11-03
    UC12 Quản lý Phòng & Seat Studio Visualizer    :done, u12, 2026-11-03, 2026-11-05
    UC05 Vé điện tử QR HMAC & Lịch sử đặt vé       :done, u5, 2026-11-04, 2026-11-06
    UC09 Đánh giá phim bảo chứng người xem thực    :done, u9, 2026-11-04, 2026-11-06
    UC10 Hội viên, Tích điểm & Kho Voucher         :done, u10, 2026-11-05, 2026-11-06
    UC13 Bảng giá động & Phụ thu linh hoạt         :done, u13, 2026-11-05, 2026-11-06
    UC08 Đặt vé nhóm ghế liền kề Contiguous        :done, u8, 2026-11-06, 2026-11-07
    UC15 Camera quét QR soát vé vào cửa (Staff)    :done, u15, 2026-11-06, 2026-11-08
    UC18 Dashboard Doanh thu & Quản lý User RBAC   :done, u18, 2026-11-07, 2026-11-09
    UC16 Quầy giao nhận bắp nước Staff F&B         :done, u16, 2026-11-08, 2026-11-09
    UC04 Cổng Thanh Toán VNPAY / Mock Sandbox      :done, p1, 2026-11-09, 2026-11-10

    section Sprint 3 (Hoàn thiện Beta 13/11)
    UC19 Quản lý Chiến dịch Khuyến mãi & Voucher   :active, p3, 2026-11-10, 2026-11-11
    UC06 RAG CinemBot (Gemini + pgvector)          :p4, 2026-11-10, 2026-11-13
    UC07 Tóm tắt Đánh giá phim bằng AI             :p5, 2026-11-11, 2026-11-13

    section Sprint 4 (Tối ưu hóa Lịch Chiếu & RC)
    UC17 AI Showtime Optimization (Gợi ý lịch)     :p12, 2026-11-14, 2026-11-21
```

---

## 📌 7. QUY TẮC PHỐI HỢP & DEFINITION OF DONE (DoD)

1. **Git Branching:** Luôn rẽ nhánh từ `dev`: `<type>/<scope>-<tên-ngắn-gọn>` (ví dụ: `feat/be-vnpay-payment`, `feat/fe-checkout-page`, `feat/fe-staff-checkin`).
2. **Conventional Commits:** Bắt buộc tuân thủ `<type>(<scope>): <mô tả>` bằng tiếng Anh (ví dụ: `feat(be): integrate vnpay payment gateway callback`).
3. **CI/CD Quality Gate:** Mỗi PR trước khi merge vào `dev` bắt buộc phải tự động pass:
   - Frontend: `npm run lint` & `npm run build` không lỗi.
   - Backend: `./mvnw compile test-compile` không lỗi.
   - Tuyệt đối không commit file `.env` hoặc credential thật lên GitHub.
