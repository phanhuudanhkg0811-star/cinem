# 👥 CINEM – BẢNG PHÂN CHIA NHIỆM VỤ CHI TIẾT (TEAM TASK ALLOCATION)
### Kế hoạch phát triển phần mềm (SDP v2.0) & Bounded Contexts (SAD v2.0)
*Phiên bản cập nhật: PM đảm nhiệm trực tiếp Auth/RBAC & Distributed Seat-Locking*

> **Dự án:** CINEM – Hệ thống Đặt vé Xem phim & Quản trị Rạp chiếu trực tuyến  
> **Nhóm thực hiện:** Nhóm 01 (Lớp Kiến trúc Phần mềm – FIT, HCMUS)  
> **Giảng viên hướng dẫn:** ThS. Nguyễn Lê Hoàng Dũng  
> **Thời gian:** 10 tuần (03/10/2026 – 12/12/2026) | 5 Sprints (2 tuần/Sprint)  
> **Mô hình:** Hybrid RUP + Agile Scrum

---

## 🏛️ 1. CƠ CẤU NHÂN SỰ MỚI (3 DEVS – 2 AI ENGINEERS)

Để tối ưu hóa năng lực chuyên môn và xử lý 2 rủi ro kỹ thuật lớn nhất hệ thống (**Bảo mật xác thực** & **Xung đột giữ ghế thời gian thực**), việc phân bổ nhân sự được chuẩn hóa như sau:

* **PM Phan Hữu Danh:** Trực tiếp nắm giữ "xương sống" kỹ thuật Backend Core: **Authentication & Authorization (JWT/RBAC)** và **Động cơ khóa ghế phân tán (Redis Seat-Locking)**.
* **Đỗ Đức Duy Thắng:** Tập trung 100% đúng chuyên môn **AI Engineer**: Động cơ giá linh hoạt (Dynamic Pricing), AI tối ưu lịch chiếu rạp (Showtime Optimizer), Hệ thống gợi ý phim (Recommendation Engine) & Dashboard số liệu.

```
                                  ┌──────────────────────────────────────────────┐
                                  │      Phan Hữu Danh (24120280) - PM Lead      │
                                  │  Auth & RBAC + Redis Seat-Locking + CI/CD    │
                                  └──────────────────────┬───────────────────────┘
                                                         │
                     ┌───────────────────────────────────┴───────────────────────────────────┐
                     ▼                                                                       ▼
   ┌───────────────────────────────────┐                                   ┌───────────────────────────────────┐
   │         NHÓM FULL-STACK           │                                   │             NHÓM AI               │
   │            (3 DEVS)               │                                   │          (2 ENGINEERS)            │
   ├───────────────────────────────────┤                                   ├───────────────────────────────────┤
   │ 1. Phan Hữu Danh (PM + Core BE)   │                                   │ 1. Đinh Sỹ Bảo (AI & Loyalty)     │
   │    -> Auth (JWT/RBAC) + Seat Lock │                                   │    -> CinemBot RAG + AI Review    │
   │ 2. Phi Hoàng Đức (Customer Flow)  │                                   │ 2. Đỗ Đức Duy Thắng (AI Analytics)│
   │    -> Seat Map UI, Payment, Pass  │                                   │    -> Dynamic Pricing + AI Sched  │
   │ 3. Nguyễn Văn Cường (Admin & POS) │                                   │                                   │
   │    -> Theater Catalog + F&B POS   │                                   │                                   │
   └───────────────────────────────────┘                                   └───────────────────────────────────┘
```

### Bảng tổng hợp vai trò & phân hệ:

| # | Thành viên | MSSV | Vai trò chính | Phân hệ / Bounded Context phụ trách | Use Cases |
|---|---|---|---|---|---|
| **1** | **Phan Hữu Danh** | **24120280** | **Project Manager & Core Backend Lead** | **IdentityAccess** (`com.cinem.identity`) & **Distributed Seat-Lock Engine** | **UC01, UC18 (RBAC)**, Core **UC03** (Lock), CI/CD, Architecture Governance |
| **2** | **Phi Hoàng Đức** | **24120248** | **Full-Stack Developer** | **TicketingReservation** (`com.cinem.ticketing`) | **UC03** (UI & Flow), **UC04, UC05, UC08, UC15** |
| **3** | **Nguyễn Văn Cường** | **24120274** | **Full-Stack Developer** | **TheaterCatalog** (`com.cinem.catalog`) & **PointOfSale** (`com.cinem.pos`) | **UC02, UC11, UC12, UC14, UC16** |
| **4** | **Đinh Sỹ Bảo** | **24120262** | **AI Engineer** | **CustomerEngagement** (`com.cinem.engagement`) | **UC06, UC07, UC09, UC10** |
| **5** | **Đỗ Đức Duy Thắng** | **24120442** | **AI Engineer & Analytics** | **RevenueOptimization** (`com.cinem.revenue`) | **UC13, UC17, UC18 (Dashboard)** & Recommendation Engine |

---

## 📋 2. BẢNG MA TRẬN 18 CORE FEATURES & TRÁCH NHIỆM THỰC HIỆN

| Mã UC | Tên Use Case | Độ ưu tiên | Thành viên phụ trách | Component / Package | Release Mục tiêu |
|---|---|:---:|---|---|:---:|
| **UC01** | User Authentication & Registration | High | **Phan Hữu Danh (PM)** | `IdentityAccess` (`com.cinem.identity`) | **R0.1** (Sprint 2) |
| **UC02** | Search & View Movies | High | **Nguyễn Văn Cường** | `TheaterCatalog` (`com.cinem.catalog`) | **R0.1** (Sprint 2) |
| **UC03** | Book Ticket & Select Seats | Critical | **Phan Hữu Danh (Lock Engine)**<br/>**Phi Hoàng Đức (UI & Flow)** | `TicketingReservation` (`com.cinem.ticketing`) | **R0.1 / R0.5** (Sprint 2–3) |
| **UC04** | Process Payment & F&B | Critical | **Phi Hoàng Đức** | `TicketingReservation` (`com.cinem.ticketing`) | **R0.5** (Sprint 3) |
| **UC05** | View E-ticket & History | Medium | **Phi Hoàng Đức** | `TicketingReservation` (`com.cinem.ticketing`) | **R0.5** (Sprint 3) |
| **UC06** | Chat with CinemBot (RAG) | High | **Đinh Sỹ Bảo** | `CustomerEngagement` (`com.cinem.engagement`) | **R0.5** (Sprint 3) |
| **UC07** | Read AI Review Summary | Medium | **Đinh Sỹ Bảo** | `CustomerEngagement` (`com.cinem.engagement`) | **R0.5** (Sprint 3) |
| **UC08** | Group Booking (Contiguous) | High | **Phi Hoàng Đức** (+ Danh hỗ trợ Lua Script) | `TicketingReservation` (`com.cinem.ticketing`) | **R0.9** (Sprint 4) |
| **UC09** | Write Verified Review | Medium | **Đinh Sỹ Bảo** | `CustomerEngagement` (`com.cinem.engagement`) | **R0.9** (Sprint 4) |
| **UC10** | Manage Membership & Points | Medium | **Đinh Sỹ Bảo** | `CustomerEngagement` (`com.cinem.engagement`) | **R0.9** (Sprint 4) |
| **UC11** | Manage Movie Catalog | High | **Nguyễn Văn Cường** | `TheaterCatalog` (`com.cinem.catalog`) | **R0.1** (Sprint 2) |
| **UC12** | Manage Rooms & Seats | High | **Nguyễn Văn Cường** | `TheaterCatalog` (`com.cinem.catalog`) | **R0.1** (Sprint 2) |
| **UC13** | Manage Flexible Pricing | Medium | **Đỗ Đức Duy Thắng** | `RevenueOptimization` (`com.cinem.revenue`) | **R0.9** (Sprint 4) |
| **UC14** | Schedule Showtimes | Critical | **Nguyễn Văn Cường** | `TheaterCatalog` (`com.cinem.catalog`) | **R0.1** (Sprint 2) |
| **UC15** | Scan QR Check-in | High | **Phi Hoàng Đức** (+ Danh HMAC QR) | `TicketingReservation` (`com.cinem.ticketing`) | **R0.9** (Sprint 4) |
| **UC16** | Manage F&B POS | High | **Nguyễn Văn Cường** | `PointOfSale` (`com.cinem.pos`) | **R0.9** (Sprint 4) |
| **UC17** | AI Showtime Optimization | Medium | **Đỗ Đức Duy Thắng** | `RevenueOptimization` (`com.cinem.revenue`) | **R0.9** (Sprint 4) |
| **UC18** | Dashboard & RBAC | High | **Phan Hữu Danh (RBAC)**<br/>**Đỗ Đức Duy Thắng (Dashboard)** | `IdentityAccess` & `RevenueOptimization` | **R0.9** (Sprint 4) |

---

## 🎯 3. PHÂN RÃ NHIỆM VỤ CHI TIẾT THEO TỪNG THÀNH VIÊN

---

### 👑 3.1. PHAN HỮU DANH – Project Manager & Core Backend Lead (Dev 1)
* **MSSV:** 24120280
* **Bounded Context chính:** `IdentityAccess` (`com.cinem.identity`) & **Distributed Seat-Lock Engine**
* **Trọng tâm công việc:** Quản trị dự án (SDP), Bảo mật JWT & RBAC, Hạ tầng Khóa ghế phân tán Redis, CI/CD và Tích hợp hệ thống.

#### Nhiệm vụ cụ thể:
1. **Xác thực & Phân quyền – Component `IdentityAccess` ([UC01](file:///d:/cinem/docs/requirements/use-cases.md), [UC18](file:///d:/cinem/docs/requirements/use-cases.md)):**
   * **Mã hóa & Bảo mật:** Cấu hình Spring Security 6 stateless + mã hóa mật khẩu `BCryptPasswordEncoder` ($cost = 12$).
   * **Cấp phát Token:** REST APIs `/api/v1/auth` (Đăng ký tài khoản, Đăng nhập cấp cặp Access Token 15 phút + Refresh Token 7 ngày, API Refresh Token, Đăng xuất).
   * **Bộ lọc bảo mật (Filter):** Xây dựng `JwtAuthenticationFilter` để chặn và xác thực Bearer Token trên toàn bộ các endpoint bảo vệ.
   * **Phân quyền RBAC:** Phân quyền theo 3 vai trò: `ROLE_CUSTOMER`, `ROLE_STAFF`, `ROLE_ADMIN` (`@PreAuthorize("hasRole('...')")`).
   * **Thu hồi Token:** Quản lý danh sách đen Token thu hồi tức thời trên Redis (`RevokedTokenRepository`) và API khóa tài khoản người dùng vi phạm.
2. **Động cơ Khóa ghế phân tán – Redis Seat-Lock Engine ([UC03](file:///d:/cinem/docs/requirements/use-cases.md), [UC08](file:///d:/cinem/docs/requirements/use-cases.md)):**
   * **Khóa đơn lẻ (Single Seat Lock):** Viết `RedisSeatLockService` thực thi lệnh nguyên tử `SET lock:showtime:{id}:seat:{id} {sessionId} NX EX 300` (giữ ghế 5 phút, trả về `409 Conflict` nếu ghế đã bị người khác chọn).
   * **Khóa theo cụm (Batch Lock):** Viết **Redis Lua Script** để khóa nguyên tử cụm 3–6 ghế liền kề cho tính năng Group Booking của Đức, chống tình trạng khóa dở dang (all-or-nothing).
   * **Cơ chế Fallback:** Xây dựng cơ chế tự động chuyển đổi sang Khóa bi quan PostgreSQL (`SELECT ... FOR UPDATE`) khi mạng Redis gặp sự cố.
3. **Quản trị Kiến trúc & CI/CD:**
   * Điều phối nộp bài PA0 ➔ PA5, duyệt Pull Request của 4 thành viên vào nhánh `dev`.
   * Quản lý database migrations trên Supabase CLI (`supabase/migrations`, `seed.sql`).
   * Viết GitHub Actions (`ci-dev.yml`), theo dõi độ phủ JaCoCo Backend $\ge 80\%$.
   * Sinh chữ ký điện tử mật mã **HMAC-SHA256** cho mã QR vé xem phim (UC05, UC15).

---

### 🚀 3.2. PHI HOÀNG ĐỨC – Full-Stack Developer: Customer Flow & Booking (Dev 2)
* **MSSV:** 24120248
* **Bounded Context:** `TicketingReservation` (`com.cinem.ticketing`)
* **Trọng tâm công việc:** Giao diện khách hàng (Web UI React), Luồng đặt vé tương tác, Tích hợp cổng thanh toán và Soát vé tại cổng.

#### Nhiệm vụ cụ thể qua các Sprint:
* **Sprint 2 (Kickoff & Alpha R0.1):**
  * **Frontend UI Khách hàng:** Trang chủ (Home Page), Hero Banner Carousel, Trang Chi tiết phim (Movie Detail).
  * **Bản đồ chọn ghế 2D (Interactive Seat-Map - UC03):** Vẽ ma trận ghế cong thời gian thực (Standard, VIP, Sweetbox), hiển thị 3 trạng thái (`AVAILABLE`, `HELD`, `BOOKED`), tích hợp đồng hồ đếm ngược 5:00 và gọi API Lock ghế của Danh.
* **Sprint 3 (Beta R0.5):**
  * **Checkout & Bắp nước (UC04):** Giao diện tóm tắt đơn hàng `booking_orders` (tiền vé + tiền combo bắp nước), kiểm tra thời gian giữ ghế còn $\ge 60\text{s}$.
  * **Cổng thanh toán:** Tích hợp Sandbox VNPAY, MoMo, VietQR và Mock Payment Engine fallback. Tiếp nhận IPN Webhook chốt đơn sang trạng thái `PAID`.
  * **Vé điện tử (UC05):** Trang xác nhận đặt vé thành công, xem mã QR E-ticket (hiển thị kèm chữ ký HMAC từ backend) và xuất file PDF vé xem phim.
* **Sprint 4 (Release Candidate R0.9):**
  * **Đặt vé nhóm (UC08):** Xây dựng thuật toán gợi ý `ContiguousSeatAllocator` chọn 3–6 ghế liền kề, gọi API Batch Lock của Danh.
  * **Quét QR Check-in (UC15):** Giao diện quét mã QR bằng Camera cho nhân viên soát vé tại cửa rạp ($< 1\text{s}$ phản hồi), kiểm tra hợp lệ và đổi trạng thái vé sang `CHECKED_IN`.

---

### 💼 3.3. NGUYỄN VĂN CƯỜNG – Full-Stack Developer: Catalog & POS Operations (Dev 3)
* **MSSV:** 24120274
* **Bounded Contexts:** `TheaterCatalog` (`com.cinem.catalog`) & `PointOfSale` (`com.cinem.pos`)
* **Trọng tâm công việc:** Quản trị rạp, Danh mục phim, Phòng chiếu, Xếp lịch chiếu và Quầy bắp nước POS.

#### Nhiệm vụ cụ thể qua các Sprint:
* **Sprint 2 (Kickoff & Alpha R0.1):**
  * **Layout Admin Dashboard:** Khung giao diện quản trị Admin/Staff (Sidebar, Header, phân quyền route).
  * **Quản lý Phim & Thể loại (UC11):** CRUD phim (`movies`), thể loại (`genres`), quản lý trạng thái (`NOW_SHOWING`, `COMING_SOON`, `ARCHIVED`).
  * **Quản lý Phòng & Ghế (UC12):** CRUD phòng chiếu `screening_rooms` (2D, 3D, IMAX) và ma trận ghế `physical_seats`.
  * **Xếp lịch chiếu (UC14):** Lập lịch chiếu `showtimes`. Viết thuật toán **phát hiện trùng lịch chiếu (< 300ms)** và tự động cộng **15 phút buffer dọn phòng**.
* **Sprint 3 (Beta R0.5):**
  * **Giao diện Lịch chiếu:** Calendar hiển thị các suất chiếu theo phòng, hỗ trợ lọc theo ngày/định dạng.
  * **Kích hoạt sự kiện (Event):** Bắn tín hiệu khi có phim mới cập nhật để trigger re-index vector cho trợ lý ảo CinemBot.
* **Sprint 4 (Release Candidate R0.9):**
  * **Quầy bắp nước POS (UC16):**
    * Giao diện quầy thu ngân bán bắp nước trực tiếp (`fnb_orders`, `fnb_order_lines`) cho khách vãng lai bằng tiền mặt hoặc thẻ.
    * Chức năng trả combo bắp nước cho khách hàng đã đặt online qua mã đơn `orderCode`.
    * Quản lý kho bắp nước, trừ kho nguyên tử (`SELECT ... FOR UPDATE`), cảnh báo nguyên liệu sắp hết.

---

### 🤖 3.4. ĐINH SỸ BẢO – AI Engineer: Chatbot RAG, Reviews & Loyalty (AI 1)
* **MSSV:** 24120262
* **Bounded Context:** `CustomerEngagement` (`com.cinem.engagement`)
* **Trọng tâm công việc:** Trợ lý ảo AI CinemBot (Gemini + pgvector), Tóm tắt review tự động và Hệ thống Thành viên tích điểm.

#### Nhiệm vụ cụ thể qua các Sprint:
* **Sprint 2 (Kickoff & Alpha R0.1):**
  * **pgvector Setup:** Cấu hình extension `pgvector` trên PostgreSQL / Supabase.
  * **Data Ingestion Pipeline:** Viết script chia đoạn (chunking) và nhúng vector (embedding) cho tài liệu chính sách rạp, quy định độ tuổi, bảng giá (`knowledge_documents`, `knowledge_embeddings`).
  * **Chỉ mục HNSW:** Thiết lập index HNSW Cosine vector 768 chiều phục vụ tìm kiếm ngữ nghĩa siêu tốc.
* **Sprint 3 (Beta R0.5):**
  * **CinemBot RAG (UC06):** Tích hợp Google Gemini API (`gemini-1.5-flash`), xây dựng prompt grounded context nghiêm ngặt (`temperature = 0.2`) đạt độ chính xác $\ge 90\%$, loại bỏ hoàn toàn ảo giác (zero hallucination).
  * **Quản lý Hội thoại đa lượt:** Lưu trữ lịch sử chat qua bảng `chat_sessions`, `chat_messages` và giao diện widget chat góc màn hình.
  * **Tóm tắt Review bằng AI (UC07):** Viết CronJob lúc 02:00 sáng tự động gom đánh giá của khách hàng, dùng Gemini tổng hợp thành bản tóm tắt Khen/Chê/Đồng thuận không spoil nội dung phim.
* **Sprint 4 (Release Candidate R0.9):**
  * **Đánh giá phim xác thực (UC09):** Hệ thống review phim chỉ cho phép khách hàng đã mua vé và đã xem xong phim (`CHECKED_IN`) gửi đánh giá, lọc từ ngữ nhạy cảm tự động.
  * **Tích điểm thành viên (UC10):** Sổ cái tích điểm `loyalty_accounts`, `loyalty_transactions` (tích lũy 5% hóa đơn), thăng hạng thành viên Silver/Gold/Platinum và đổi voucher giảm giá.

---

### 📈 3.5. ĐỖ ĐỨC DUY THẮNG – AI Engineer & Analytics: Pricing, Optimization & Dashboard (AI 2)
* **MSSV:** 24120442
* **Bounded Context:** `RevenueOptimization` (`com.cinem.revenue`)
* **Trọng tâm công việc:** Chuyên sâu AI Doanh thu: Động cơ định giá linh hoạt, AI tối ưu lịch chiếu rạp, Gợi ý phim và Executive Analytics Dashboard.

#### Nhiệm vụ cụ thể qua các Sprint:
* **Sprint 2 (Kickoff & Alpha R0.1):**
  * **Mô hình hóa Định giá vé:** Xây dựng cấu trúc dữ liệu bảng `pricing_rules`, thiết lập quy tắc phụ thu giờ vàng (18:00–22:00), cuối tuần, ngày lễ và định dạng phòng (2D, 3D, IMAX).
  * **Nghiên cứu mô hình AI Tối ưu:** Thu thập dữ liệu lịch sử doanh thu và thiết kế thuật toán dự báo nhu cầu khán giả (Audience Demand Forecasting).
* **Sprint 3 (Beta R0.5):**
  * **Recommendation Engine:** Xây dựng module gợi ý phim cá nhân hóa dựa trên thể loại yêu thích và lịch sử xem phim của khách hàng trên trang chủ.
  * **Hoàn thiện công thức tính giá:** Viết `PricingCalculationService` tính giá vé tự động theo công thức:  
    $$\text{Giá vé} = (\text{Base Price} + \text{Surcharge}_{\text{Ghế}} + \text{Surcharge}_{\text{Phòng}}) \times \text{Multiplier}_{\text{Khung giờ}} - \text{Chiết khấu}$$
* **Sprint 4 (Release Candidate R0.9):**
  * **AI Showtime Optimization (UC17):**
    * Triển khai thuật toán AI tối ưu hóa ma trận lịch chiếu rạp tự động trong $\le 15$ giây, thỏa mãn ràng buộc cứng 15 phút dọn phòng và tỷ lệ lấp đầy ghế kỳ vọng.
  * **Executive Analytics Dashboard (UC18):**
    * Bảng `revenue_reports`, biểu đồ trực quan doanh thu vé, doanh thu F&B, tỷ lệ lấp đầy ghế theo khung giờ.
    * Xuất báo cáo tài chính định dạng Excel/PDF và hiển thị đề xuất phân tích kinh doanh từ AI (AI Insights).

---

## 📅 4. LỘ TRÌNH 5 SPRINTS & MILESTONE GIAO HÀNG (TIMELINE ROADMAP)

```mermaid
gantt
    title LỘ TRÌNH PHÁT TRIỂN 10 TUẦN - CINEM HYBRID RUP-SCRUM
    dateFormat  YYYY-MM-DD
    section Phase 1: Inception
    Sprint 1: PA0, PA1, Scaffolding, DB Baseline        :done, s1, 2026-10-03, 2026-10-23
    section Phase 2: Elaboration
    Sprint 2: PA2, PA3, Coding Kickoff (Release R0.1)    :active, s2, 2026-10-24, 2026-11-07
    Sprint 3: PA4, Thanh toán, CinemBot (Release R0.5)   :s3, 2026-11-08, 2026-11-21
    section Phase 3: Construction
    Sprint 4: Admin, POS, QR, AI Optimize (Release R0.9) :s4, 2026-11-22, 2026-12-05
    Sprint 5: PA5, E2E Test, User Manual, Final Demo     :s5, 2026-12-06, 2026-12-12
```

### Bảng tóm tắt các mốc giao hàng chính:

| Sprint | Thời gian | RUP Phase | Release | PA Deliverable | Trọng tâm kiểm thử & Nghiệm thu |
|:---:|:---:|:---:|:---:|:---:|---|
| **Sprint 1** | 03/10 – 23/10 | Inception | **Build B0** | **PA0, PA1** (Proposal, Vision, SDP) | Phê duyệt đề tài, dựng Monorepo, cấu hình Supabase & CI baseline. |
| **Sprint 2** | 24/10 – 07/11 | Elaboration | **R0.1 (Alpha)** | **PA2, PA3** (Use Cases, SAD, Test Plan) | Chạy thông luồng Auth JWT (Danh), CRUD Phim (Cường), Redis Lock (Danh), Customer UI (Đức), RAG prototype (Bảo). |
| **Sprint 3** | 08/11 – 21/11 | Elaboration | **R0.5 (Beta)** | **PA4** (Implementation Report 1) | Hoàn thành luồng Đặt vé + VNPAY/MoMo (Đức), CinemBot $\ge 80\%$ (Bảo), Dynamic Pricing (Thắng), JaCoCo $\ge 80\%$ (Danh). |
| **Sprint 4** | 22/11 – 05/12 | Construction | **R0.9 (RC)** | *Code Freeze (05/12)* | Đủ 18 Use Cases (Quầy F&B POS, Quét QR vé $< 1\text{s}$, Ghế nhóm, AI tối ưu lịch chiếu, Dashboard). |
| **Sprint 5** | 06/12 – 12/12 | Construction | **R1.0 (Final)** | **PA5** (User Manual, Final Demo) | Kiểm thử nghiệm thu (E2E Pass $\ge 90\%$), Docker Cloud Demo, Vấn đáp bảo vệ đồ án. |

---

## ⚙️ 5. QUY CHUẨN LÀM VIỆC NHÓM & GIT WORKFLOW (MANDATORY)

Mọi thành viên (3 Devs & 2 AI) bắt buộc tuân thủ quy định tại [`AGENTS.md`](file:///d:/cinem/AGENTS.md):

1. **Quy tắc Vàng về Branching:**
   * Tuyệt đối **không push trực tiếp** lên nhánh `main` hoặc `dev`.
   * Tạo nhánh tính năng từ `dev` theo định dạng: `<type>/<scope>-<short-description>`.
     * *Ví dụ:* `feat/be-auth-api`, `feat/be-redis-seat-lock`, `feat/fe-seat-map`, `feat/ai-rag-pipeline`.
2. **Quy chuẩn Conventional Commit:**
   * Cú pháp: `<type>(<scope>): <mô tả ngắn>` (viết bằng tiếng Anh, thể hiện tại đơn, không chấm cuối câu).
   * *Ví dụ:* `feat(be): add jwt authentication and rbac filter`, `feat(be): implement redis seat-lock with 5m ttl`.
3. **Quy trình Pull Request & Definition of Done (DoD):**
   * Mọi PR phải hướng vào nhánh `dev`.
   * Phải vượt qua kiểm tra tự động của GitHub Actions (`ci-dev.yml`: build thành công, lint sạch lỗi).
   * Có ít nhất 1 thành viên review và **PM Phan Hữu Danh duyệt** trước khi merge.
