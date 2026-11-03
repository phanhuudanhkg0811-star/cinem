# 👥 CINEM – BẢNG PHÂN CHIA NHIỆM VỤ CHI TIẾT (TEAM TASK ALLOCATION)
### Kế hoạch phát triển phần mềm (SDP v2.0) & Bounded Contexts (SAD v2.0)

> **Dự án:** CINEM – Hệ thống Đặt vé Xem phim & Quản trị Rạp chiếu trực tuyến  
> **Nhóm thực hiện:** Nhóm 01 (Lớp Kiến trúc Phần mềm – FIT, HCMUS)  
> **Giảng viên hướng dẫn:** ThS. Nguyễn Lê Hoàng Dũng  
> **Thời gian:** 10 tuần (03/10/2026 – 12/12/2026) | 5 Sprints (2 tuần/Sprint)  
> **Mô hình:** Hybrid RUP + Agile Scrum

---

## 🏛️ 1. CƠ CẤU NHÂN SỰ (3 DEVS – 2 AI ENGINEERS)

Hệ thống bao gồm **18 tính năng cốt lõi (Use Cases)** được phân bổ rành mạch cho **5 thành viên**, đảm bảo nguyên tắc **Độ kết dính cao (High Cohesion)**, **Ghép nối lỏng (Loose Coupling)** và không chồng chéo trách nhiệm:

```
                                  ┌──────────────────────────────────────────────┐
                                  │      Phan Hữu Danh (24120280) - PM Lead      │
                                  │   Architecture Governance, Core BE & CI/CD   │
                                  └──────────────────────┬───────────────────────┘
                                                         │
                     ┌───────────────────────────────────┴───────────────────────────────────┐
                     ▼                                                                       ▼
   ┌───────────────────────────────────┐                                   ┌───────────────────────────────────┐
   │         NHÓM FULL-STACK           │                                   │             NHÓM AI               │
   │            (3 DEVS)               │                                   │          (2 ENGINEERS)            │
   ├───────────────────────────────────┤                                   ├───────────────────────────────────┤
   │ 1. Phan Hữu Danh (PM + Core BE)   │                                   │ 1. Đinh Sỹ Bảo (AI & Loyalty)     │
   │ 2. Phi Hoàng Đức (Customer Flow)  │                                   │ 2. Đỗ Đức Duy Thắng (AI & Pricing)│
   │ 3. Nguyễn Văn Cường (Admin & POS) │                                   │                                   │
   └───────────────────────────────────┘                                   └───────────────────────────────────┘
```

### Bảng tổng hợp vai trò & phân hệ:

| # | Thành viên | MSSV | Vai trò chính | Phân hệ / Bounded Context phụ trách | Use Cases |
|---|---|---|---|---|---|
| **1** | **Phan Hữu Danh** | **24120280** | **Project Manager & Full-Stack Core** | **Architecture Governance & Infrastructure Core** | Điều phối 18 UCs, CI/CD, Redis Engine, Base Spring Boot & Supabase |
| **2** | **Phi Hoàng Đức** | **24120248** | **Full-Stack Developer** | **TicketingReservation** (`com.cinem.ticketing`) | **UC03, UC04, UC05, UC08, UC15** (5 UCs) |
| **3** | **Nguyễn Văn Cường** | **24120274** | **Full-Stack Developer** | **TheaterCatalog** (`com.cinem.catalog`) & **PointOfSale** (`com.cinem.pos`) | **UC02, UC11, UC12, UC14, UC16** (5 UCs) |
| **4** | **Đinh Sỹ Bảo** | **24120262** | **AI Engineer** | **CustomerEngagement** (`com.cinem.engagement`) | **UC06, UC07, UC09, UC10** (4 UCs) |
| **5** | **Đỗ Đức Duy Thắng** | **24120442** | **AI Engineer & Security** | **IdentityAccess** (`com.cinem.identity`) & **RevenueOptimization** (`com.cinem.revenue`) | **UC01, UC13, UC17, UC18** (4 UCs) |

---

## 📋 2. BẢNG MA TRẬN 18 CORE FEATURES & TRÁCH NHIỆM THỰC HIỆN

| Mã UC | Tên Use Case | Độ ưu tiên | Thành viên phụ trách | Component / Package | Release Mục tiêu |
|---|---|:---:|---|---|:---:|
| **UC01** | User Authentication & Registration | High | **Đỗ Đức Duy Thắng** | `IdentityAccess` (`com.cinem.identity`) | **R0.1** (Sprint 2) |
| **UC02** | Search & View Movies | High | **Nguyễn Văn Cường** | `TheaterCatalog` (`com.cinem.catalog`) | **R0.1** (Sprint 2) |
| **UC03** | Book Ticket & Select Seats | Critical | **Phi Hoàng Đức** (+ Danh hỗ trợ) | `TicketingReservation` (`com.cinem.ticketing`) | **R0.1 / R0.5** (Sprint 2–3) |
| **UC04** | Process Payment & F&B | Critical | **Phi Hoàng Đức** | `TicketingReservation` (`com.cinem.ticketing`) | **R0.5** (Sprint 3) |
| **UC05** | View E-ticket & History | Medium | **Phi Hoàng Đức** | `TicketingReservation` (`com.cinem.ticketing`) | **R0.5** (Sprint 3) |
| **UC06** | Chat with CinemBot (RAG) | High | **Đinh Sỹ Bảo** | `CustomerEngagement` (`com.cinem.engagement`) | **R0.5** (Sprint 3) |
| **UC07** | Read AI Review Summary | Medium | **Đinh Sỹ Bảo** | `CustomerEngagement` (`com.cinem.engagement`) | **R0.5** (Sprint 3) |
| **UC08** | Group Booking (Contiguous) | High | **Phi Hoàng Đức** | `TicketingReservation` (`com.cinem.ticketing`) | **R0.9** (Sprint 4) |
| **UC09** | Write Verified Review | Medium | **Đinh Sỹ Bảo** | `CustomerEngagement` (`com.cinem.engagement`) | **R0.9** (Sprint 4) |
| **UC10** | Manage Membership & Points | Medium | **Đinh Sỹ Bảo** | `CustomerEngagement` (`com.cinem.engagement`) | **R0.9** (Sprint 4) |
| **UC11** | Manage Movie Catalog | High | **Nguyễn Văn Cường** | `TheaterCatalog` (`com.cinem.catalog`) | **R0.1** (Sprint 2) |
| **UC12** | Manage Rooms & Seats | High | **Nguyễn Văn Cường** | `TheaterCatalog` (`com.cinem.catalog`) | **R0.1** (Sprint 2) |
| **UC13** | Manage Flexible Pricing | Medium | **Đỗ Đức Duy Thắng** | `RevenueOptimization` (`com.cinem.revenue`) | **R0.9** (Sprint 4) |
| **UC14** | Schedule Showtimes | Critical | **Nguyễn Văn Cường** | `TheaterCatalog` (`com.cinem.catalog`) | **R0.1** (Sprint 2) |
| **UC15** | Scan QR Check-in | High | **Phi Hoàng Đức** (+ Danh hỗ trợ) | `TicketingReservation` (`com.cinem.ticketing`) | **R0.9** (Sprint 4) |
| **UC16** | Manage F&B POS | High | **Nguyễn Văn Cường** | `PointOfSale` (`com.cinem.pos`) | **R0.9** (Sprint 4) |
| **UC17** | AI Showtime Optimization | Medium | **Đỗ Đức Duy Thắng** | `RevenueOptimization` (`com.cinem.revenue`) | **R0.9** (Sprint 4) |
| **UC18** | Dashboard & RBAC | High | **Đỗ Đức Duy Thắng** (Dashboard + RBAC) | `RevenueOptimization` & `IdentityAccess` | **R0.9** (Sprint 4) |

---

## 🎯 3. PHÂN RÃ NHIỆM VỤ CHI TIẾT THEO TỪNG THÀNH VIÊN

---

### 👑 3.1. PHAN HỮU DANH – Project Manager & Full-Stack Core Lead (Dev 1)
* **MSSV:** 24120280
* **Trọng tâm công việc:** Quản trị dự án (SDP), hạ tầng Monorepo, Database Supabase, Redis Engine, CI/CD pipeline và tích hợp toàn hệ thống.

#### Nhiệm vụ cụ thể:
1. **Quản trị Kiến trúc & Tài liệu:**
   * Soạn thảo và cập nhật SDP v2.0, SAD v2.0 (Phần 1, 2, 3), kiểm soát chất lượng nộp bài PA0 ➔ PA5.
   * Quản lý Từ điển thực thể dùng chung (Shared Domain Dictionary), duyệt Pull Request trên GitHub.
2. **Hạ tầng Kỹ thuật & Backend Core:**
   * Cấu hình và bảo trì Docker Compose, PostgreSQL Supabase CLI (`supabase/migrations`, `seed.sql`).
   * Xây dựng Core Redis Distributed Lock Service (`SET ... NX EX 300`) và fallback pessimistic locking (`SELECT ... FOR UPDATE`) hỗ trợ cho Đức (UC03).
   * Thiết lập cơ chế mã hóa và xác thực chữ ký số **HMAC-SHA256** cho vé điện tử QR Code (UC05, UC15).
3. **CI/CD & DevOps:**
   * Viết GitHub Actions (`ci-dev.yml`): Tự động `./mvnw compile test-compile` backend và `npm run lint && npm run build` frontend.
   * Đo lường độ phủ Unit Test qua JaCoCo (mục tiêu $\ge 80\%$).

---

### 🚀 3.2. PHI HOÀNG ĐỨC – Full-Stack Developer: Customer Flow & Booking (Dev 2)
* **MSSV:** 24120248
* **Bounded Context:** `TicketingReservation` (`com.cinem.ticketing`)
* **Trọng tâm công việc:** Luồng đặt vé của khách hàng (Web UI React + Backend Giao dịch Đặt vé & Thanh toán).

#### Nhiệm vụ cụ thể qua các Sprint:
* **Sprint 2 (Kickoff & Alpha R0.1):**
  * **Frontend:** Dựng trang chủ (Home Page), Hero Banner Carousel, Trang Chi tiết phim (Movie Detail).
  * **Interactive Seat-Map:** Xây dựng bản đồ ghế ngồi 2D thời gian thực (Ghế Standard, VIP, Sweetbox) hiển thị trực quan 3 trạng thái (`AVAILABLE`, `HELD`, `BOOKED`).
  * **Backend UC03:** Viết REST API `/api/v1/showtimes/{id}/seats` lấy ma trận ghế và API khóa ghế tạm thời (5 phút TTL).
* **Sprint 3 (Beta R0.5):**
  * **Backend UC04:** Viết luồng Checkout đơn hàng `booking_orders` (kiểm tra lock ghế còn $\ge 60\text{s}$, tính tiền bắp nước combo).
  * **Tích hợp cổng thanh toán:** Tích hợp Sandbox VNPAY, MoMo, VietQR và Mock Payment Engine fallback. Xử lý IPN Webhook chốt đơn nguyên tử `@Transactional`.
  * **Frontend UC05:** Màn hình xác nhận đặt vé thành công, xem vé điện tử E-ticket kèm mã QR và xuất file PDF.
* **Sprint 4 (Release Candidate R0.9):**
  * **UC08 (Group Booking):** Viết thuật toán `ContiguousSeatAllocator` tự động gợi ý chọn khối 3–6 ghế liền kề tối ưu tầm nhìn, không bị cắt lối đi. Dùng Redis Lua Script khóa nguyên tử cả cụm ghế.
  * **UC15 (QR Check-in):** Xây dựng trang quét mã QR bằng Camera điện thoại/laptop cho nhân viên soát vé tại cửa ($< 1\text{s}$ phản hồi).

---

### 💼 3.3. NGUYỄN VĂN CƯỜNG – Full-Stack Developer: Catalog & POS Operations (Dev 3)
* **MSSV:** 24120274
* **Bounded Contexts:** `TheaterCatalog` (`com.cinem.catalog`) & `PointOfSale` (`com.cinem.pos`)
* **Trọng tâm công việc:** Quản trị danh mục phim, phòng chiếu, xếp lịch chiếu và giao diện quầy bắp nước POS.

#### Nhiệm vụ cụ thể qua các Sprint:
* **Sprint 2 (Kickoff & Alpha R0.1):**
  * **Layout Admin Dashboard:** Dựng khung giao diện quản trị Admin (Sidebar, Header, định tuyến phân quyền).
  * **Backend UC11:** CRUD Phim, Thể loại (`genres`, `movies`), upload poster/trailer.
  * **Backend UC12:** Quản lý phòng chiếu `screening_rooms` (2D, 3D, IMAX) và ma trận ghế `physical_seats`.
  * **Backend UC14:** Lập lịch chiếu `showtimes`. Viết thuật toán **phát hiện trùng lịch chiếu (< 300ms)** và tự động cộng **15 phút buffer dọn phòng**.
* **Sprint 3 (Beta R0.5):**
  * **Frontend UI Lịch chiếu:** Giao diện Calendar kéo thả hoặc lưới xem lịch chiếu phim trực quan theo phòng.
  * **Event Sync:** Phát sự kiện khi tạo/sửa phim để kích hoạt re-index vector cho trợ lý ảo CinemBot.
* **Sprint 4 (Release Candidate R0.9):**
  * **UC16 (F&B Point Of Sale):**
    * Giao diện quầy thu ngân bán bắp nước trực tiếp (`fnb_orders`, `fnb_order_lines`) cho khách vãng lai bằng tiền mặt hoặc thẻ.
    * Chức năng trả combo bắp nước cho khách hàng đã đặt online qua mã đơn `orderCode`.
    * Quản lý kho nguyên liệu bắp nước, trừ kho nguyên tử (`SELECT ... FOR UPDATE`), cảnh báo khi tồn kho chạm ngưỡng tối thiểu.

---

### 🤖 3.4. ĐINH SỸ BẢO – AI Engineer: Chatbot RAG, Reviews & Loyalty (AI 1)
* **MSSV:** 24120262
* **Bounded Context:** `CustomerEngagement` (`com.cinem.engagement`)
* **Trọng tâm công việc:** Trợ lý ảo AI CinemBot (Gemini + pgvector), Tóm tắt review tự động và Hệ thống Thành viên tích điểm.

#### Nhiệm vụ cụ thể qua các Sprint:
* **Sprint 2 (Kickoff & Alpha R0.1):**
  * **pgvector Setup:** Kích hoạt extension `pgvector` trên Supabase/PostgreSQL.
  * **Data Ingestion Pipeline:** Viết script chia đoạn (chunking) và nhúng vector (embedding) cho tài liệu chính sách rạp, quy định độ tuổi, bảng giá (`knowledge_documents`, `knowledge_embeddings`).
  * **Chỉ mục HNSW:** Thiết lập index HNSW Cosine vector 768 chiều phục vụ tìm kiếm ngữ nghĩa siêu tốc.
* **Sprint 3 (Beta R0.5):**
  * **UC06 (CinemBot RAG):** Tích hợp Google Gemini API (`gemini-1.5-flash`), xây dựng prompt grounded context nghiêm ngặt (`temperature = 0.2`) đạt độ chính xác $\ge 90\%$, loại bỏ hoàn toàn ảo giác (zero hallucination).
  * **Multi-turn Chat:** Quản lý hội thoại đa lượt qua bảng `chat_sessions`, `chat_messages` và giao diện widget chat góc màn hình.
  * **UC07 (AI Review Summary):** Viết CronJob lúc 02:00 sáng tự động gom đánh giá của khách hàng, dùng Gemini tổng hợp thành bản tóm tắt Khen/Chê/Đồng thuận không spoil nội dung phim.
* **Sprint 4 (Release Candidate R0.9):**
  * **UC09 (Verified Review):** Hệ thống đánh giá phim chỉ cho phép khách hàng đã mua vé và đã xem xong phim (`CHECKED_IN`) gửi review, tích hợp bộ lọc từ khóa phản cảm tự động.
  * **UC10 (Loyalty & Points):** Sổ cái tích điểm `loyalty_accounts`, `loyalty_transactions` (tích lũy 5% hóa đơn), thăng hạng thành viên Silver/Gold/Platinum và đổi voucher giảm giá.

---

### 📈 3.5. ĐỖ ĐỨC DUY THẮNG – AI Engineer & Security: Pricing, Optimization & Auth (AI 2)
* **MSSV:** 24120442
* **Bounded Contexts:** `IdentityAccess` (`com.cinem.identity`) & `RevenueOptimization` (`com.cinem.revenue`)
* **Trọng tâm công việc:** Bảo mật xác thực người dùng, Bảng giá vé linh hoạt, AI tối ưu lịch chiếu và Executive Dashboard.

#### Nhiệm vụ cụ thể qua các Sprint:
* **Sprint 2 (Kickoff & Alpha R0.1):**
  * **UC01 (Identity & Auth):**
    * Cấu hình Spring Security 6 stateless + mã hóa mật khẩu `BCryptPasswordEncoder` ($cost = 12$).
    * REST API `/api/v1/auth`: Đăng ký tài khoản, Đăng nhập cấp cặp mã JWT (Access Token 15 phút + Refresh Token 7 ngày), API Refresh Token.
    * Quản lý danh sách đen thu hồi Token trên Redis (`RevokedTokenRepository`).
* **Sprint 3 (Beta R0.5):**
  * **UC18 (RBAC):** Xây dựng bộ lọc `JwtAuthenticationFilter`, phân quyền chi tiết cho 3 vai trò: `ROLE_CUSTOMER`, `ROLE_STAFF`, `ROLE_ADMIN`.
  * Chống tự hạ quyền của Quản trị viên, API khóa/mở khóa tài khoản người dùng tức thời.
* **Sprint 4 (Release Candidate R0.9):**
  * **UC13 (Manage Flexible Pricing):**
    * Xây dựng động cơ tính giá vé theo công thức: Giá cơ sở + Phụ thu (phòng IMAX, ghế VIP/Sweetbox, giờ vàng 18:00–22:00, cuối tuần) - Chiết khấu hội viên.
    * Bảng `pricing_rules` và công cụ xem trước giá vé cho nhân viên rạp.
  * **UC17 (AI Showtime Optimization):**
    * Thuật toán AI phân tích tỷ lệ lấp đầy quá khứ và độ hot thể loại phim để tự động đề xuất lịch chiếu tối ưu doanh thu cho rạp trong $\le 15$ giây.
  * **UC18 (Executive Analytics Dashboard):**
    * Bảng `revenue_reports`, biểu đồ trực quan doanh thu vé, doanh thu F&B, tỷ lệ lấp đầy ghế theo khung giờ. Xuất báo cáo tài chính Excel/PDF.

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

### Bảng tóm tắt các mốc giao hàng chính (Milestones & Releases):

| Sprint | Thời gian | RUP Phase | Release | PA Deliverable | Trọng tâm kiểm thử & Nghiệm thu |
|:---:|:---:|:---:|:---:|:---:|---|
| **Sprint 1** | 03/10 – 23/10 | Inception | **Build B0** | **PA0, PA1** (Proposal, Vision, SDP) | Phê duyệt đề tài, dựng Monorepo, cấu hình Supabase & CI baseline. |
| **Sprint 2** | 24/10 – 07/11 | Elaboration | **R0.1 (Alpha)** | **PA2, PA3** (Use Cases, SAD, Test Plan) | Chạy thông luồng Auth JWT, CRUD Phim, Redis Lock ghế, RAG prototype. |
| **Sprint 3** | 08/11 – 21/11 | Elaboration | **R0.5 (Beta)** | **PA4** (Implementation Report 1) | Hoàn thành luồng Đặt vé + VNPAY/MoMo, CinemBot trả lời chính xác $\ge 80\%$, JaCoCo test $\ge 80\%$. |
| **Sprint 4** | 22/11 – 05/12 | Construction | **R0.9 (RC)** | *Code Freeze (05/12)* | Đủ 18 Use Cases (Quầy F&B POS, Quét QR vé $< 1\text{s}$, Ghế nhóm, AI tối ưu lịch chiếu). |
| **Sprint 5** | 06/12 – 12/12 | Construction | **R1.0 (Final)** | **PA5** (User Manual, Final Demo) | Kiểm thử nghiệm thu (E2E Pass $\ge 90\%$), Docker Cloud Demo, Vấn đáp bảo vệ đồ án. |

---

## ⚙️ 5. QUY CHUẨN LÀM VIỆC NHÓM & GIT WORKFLOW (MANDATORY)

Mọi thành viên (3 Devs & 2 AI) bắt buộc tuân thủ quy định tại [`AGENTS.md`](file:///d:/cinem/AGENTS.md):

1. **Quy tắc Vàng về Branching:**
   * Tuyệt đối **không push trực tiếp** lên nhánh `main` hoặc `dev`.
   * Tạo nhánh tính năng từ `dev` theo định dạng: `<type>/<scope>-<short-description>`.
     * *Ví dụ:* `feat/be-auth-api`, `feat/fe-seat-map`, `feat/ai-rag-pipeline`, `fix/be-seat-lock-ttl`.
2. **Quy chuẩn Conventional Commit:**
   * Cú pháp: `<type>(<scope>): <mô tả ngắn>` (viết bằng tiếng Anh, thể hiện tại đơn, không chấm cuối câu).
   * *Ví dụ:* `feat(be): add redis distributed lock for seat reservation`, `feat(ai): integrate gemini 1.5 flash for cinembot`.
3. **Quy trình Pull Request & Definition of Done (DoD):**
   * Mọi PR phải hướng vào nhánh `dev`.
   * Phải vượt qua kiểm tra tự động của GitHub Actions (`ci-dev.yml`: build thành công, lint sạch lỗi).
   * Có ít nhất 1 thành viên review (hoặc PM Phan Hữu Danh duyệt) trước khi merge.
