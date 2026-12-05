# UC18 Executive Dashboard & User Management Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Cho ADMIN một trang tổng quan doanh thu (`/admin/dashboard`) và một trang quản lý người dùng (`/admin/users`: đổi role, khóa/mở khóa).

**Architecture:** Hai PR độc lập. PR 1 thêm module analytics trong `revenue/`:
- truy vấn native SQL tổng hợp theo ngày giờ Việt Nam
- service điền đủ ngày và tính KPI
- endpoint admin
- trang React dùng `recharts`
- migration index và seed lịch sử để có số liệu demo

PR 2 thêm quản lý user trong `identity/`:
- lọc bằng `JpaSpecificationExecutor`
- quy tắc chặn tự khóa và chặn hạ admin cuối
- thu hồi refresh token, ghi `audit_logs`
- trang bảng user

**Tech Stack:** Java 17 target (pom) / Spring Boot 4.1.1, Spring Data JPA, `EntityManager` native query, JUnit 5 + Mockito + AssertJ. React 19 + Vite 8, `recharts` ^3.10.1 (đã có trong `package.json`), `lucide-react`.

**Spec:** master plan `C:\Users\Administrator\.claude\plans\t-i-m-nhi-m-uc15-generic-pumpkin.md` §3 (contract) và §5.2 (UC18), cùng `docs/REMAINING_USE_CASES_PLAN.md` mục UC18. Các quyết định chốt ngày 08/11/2026: chia giảm giá theo tỷ lệ, seed lịch sử riêng, tách 2 PR.

## Global Constraints

- Chỉ `ROLE_ADMIN` (`@PreAuthAdmin`). Không thêm role mới; role hợp lệ là `ROLE_CUSTOMER | ROLE_STAFF | ROLE_ADMIN`.
- URL: `GET /api/v1/admin/analytics/dashboard?from&to`, `GET /api/v1/admin/users?role&status&keyword&page&limit`, `PUT /api/v1/admin/users/{id}/role` body `{role}`, `PUT /api/v1/admin/users/{id}/status` body `{status}`. Controller dùng `@RequestMapping("/v1/admin/...")`, vì context-path `/api` đã có sẵn.
- Ngày theo `Asia/Ho_Chi_Minh`. `from`/`to` là `LocalDate`, tính cả hai đầu. Mặc định là 7 ngày kết thúc ở hôm nay (giờ VN). Khoảng tối đa 92 ngày.
- Mọi response bọc trong `ApiResponse.ok(...)`. Danh sách phân trang dùng `PageResponse.of(items, page)` (`catalog.dto.PageResponse`, page bắt đầu từ 1).
- `pom.xml` target Java 17: không dùng API chỉ có từ Java 21 (`List.getFirst()`, `reversed()`, pattern matching cho switch).
- Commit theo Conventional Commits bằng tiếng Anh, **không** thêm `Co-Authored-By` hoặc dòng "Generated with Claude Code". PR nhắm vào `dev`.
- Trước mỗi PR phải pass: `cd ticket-frontend && npm run lint && npm run build`, `cd cinem-backend && ./mvnw compile test-compile`, và các test mới bằng `./mvnw test -Dtest=...`.
- UI tiếng Việt, chỉ dùng CSS token `var(--...)` (theme sáng/tối), không hard-code mã hex.

### Định nghĩa số liệu (bắt buộc, tránh tính trùng)

| Chỉ số | Công thức |
|---|---|
| Doanh thu vé của 1 đơn | `seat_subtotal * total_amount / (seat_subtotal + fnb_subtotal)` (chia nguyên, làm tròn xuống; gross = 0 thì bằng 0), chỉ đơn `booking_orders.status = 'PAID'` |
| F&B đi kèm của 1 đơn | `total_amount - doanhThuVe` (tổng của hai phần luôn đúng bằng tiền khách trả) |
| F&B mua lẻ | `SUM(fnb_orders.total_amount) WHERE booking_order_id IS NULL` (đã trừ giảm giá). **Không** cộng các dòng `fnb_orders` có `booking_order_id`, vì chúng lưu giá gốc và đã nằm trong `booking_orders` |
| Ngày của doanh thu | `(created_at AT TIME ZONE 'Asia/Ho_Chi_Minh')::date` của đơn |
| Vé đã bán | `COUNT(tickets)` có `status IN ('ISSUED','CHECKED_IN')` thuộc đơn `PAID` |
| Số đơn F&B | `COUNT(fnb_orders)` tạo trong khoảng (gồm cả kèm vé lẫn mua lẻ) |
| Tỷ lệ lấp đầy | vé bán / `SUM(screening_rooms.total_seats)` trên các suất `status <> 'CANCELLED'` có `start_time` trong `[from, min(to+1 ngày, now))`. Mẫu số bằng 0 thì trả 0.0 |
| Top 5 phim | xếp theo doanh thu vé (đơn → `showtime_id` → `movie_id`) |
| Tỷ trọng thể loại | số vé bán theo thể loại. Phim nhiều thể loại được tính cho mỗi thể loại; `share = vé thể loại / tổng vé của mọi thể loại` |

## Review Focus

1. **Đơn giảm 100% hoặc gross = 0** (voucher đổi điểm) không được làm chia cho 0. Tổng vé + F&B phải đúng bằng `total_amount`. Có test ở Task 2 (kiểm tra bằng SQL) và Task 3 (`split` thuần Java).
2. **Biên ngày giờ VN**: đơn lúc 23:30 giờ VN (16:30 UTC) thuộc ngày VN đó, không thuộc ngày hôm sau. Test ở Task 3.
3. **Tham số khoảng ngày sai** (`from > to`, quá 92 ngày, sai định dạng) trả 400, không phải 500. Test ở Task 3 và Task 4.
4. **Admin tự khóa hoặc tự hạ quyền mình, hoặc hạ/khóa admin ACTIVE cuối cùng** thì bị chặn, để hệ thống không mất người quản trị. Test ở Task 7.
5. **User bị khóa** phải bị đá khỏi phiên ngay: request kế tiếp trả 401 và refresh token không dùng được nữa. Test ở Task 7 (verify `revokeAllUserTokens`) và kiểm tay ở Task 9.

---

## PR 1 — `feat/be-fe-uc18-analytics-dashboard` (rẽ từ `origin/dev`)

### Task 1: Index cho analytics + seed lịch sử

**Files:**
- Create: `supabase/migrations/20261108000000_analytics_indexes.sql`
- Create: `supabase/seeds/analytics-history.sql`
- Modify: `Makefile` (thêm target `db-seed-analytics`)

**Interfaces:**
- Produces: dữ liệu quá khứ 120 ngày để Task 2–5 và UC17 (model dự báo lấp đầy) dùng.

- [ ] **Step 1: Viết migration idempotent**, bọc trong `BEGIN; ... COMMIT;`, mỗi lệnh dùng `CREATE INDEX IF NOT EXISTS`:
  `idx_booking_orders_created_at (created_at)`, `idx_showtimes_start_time (start_time)`, `idx_tickets_showtime_status (showtime_id, status)`, `idx_fnb_orders_created_at (created_at)`.
- [ ] **Step 2: Viết seed** `analytics-history.sql` theo các bất biến sau (phần thân để implementer tự viết):
  - Chặn chạy lại: nếu đã có `booking_orders.order_code LIKE 'HIST-%'` thì thoát bằng `DO $$ ... RETURN ... $$`.
  - Ngẫu nhiên nhưng tái lập được: gọi `setseed(0.42)` ở đầu.
  - Ngày: từ `CURRENT_DATE - 120` đến `CURRENT_DATE - 1`, tính theo giờ VN.
  - Phim: thêm 10 phim hư cấu `ARCHIVED` (id 9001–9010, ngày chiếu tương đối theo ngày chạy seed) để phủ quá khứ; phim `NOW_SHOWING` chỉ được xếp từ `release_date` thật. Đặc tả phim, hype và lịch ngày đặc biệt: `docs/superpowers/plans/2026-12-04-uc17-ai-showtime-optimization.md` mục 4b.
  - Suất chiếu: mỗi phòng trong `screening_rooms`, mỗi ngày tối đa 4 suất theo khung 10:00, 14:00, 18:30, 21:30 giờ VN. `status = 'COMPLETED'`, `end_time = start + duration_minutes`. Giờ bắt đầu = `max(khung, hết suất trước + 15')` làm tròn lên 5 phút; bỏ suất nếu `end + 15'` quá 01:00 (quy tắc UC14). Phim bốc ngẫu nhiên trong các phim đang chiếu ngày đó, có định dạng khớp phòng (`movie_formats`, `ROOM_IMAX` → `IMAX`, `ROOM_3D` → `3D`, còn lại `2D`); trọng số `0.5 + exp(-tuần/3) + hype`, ×0.1 nếu phim đã có suất trong ngày.
  - Tỷ lệ lấp đầy: công thức theo khung giờ, cuối tuần (thứ 6, 7, chủ nhật), thể loại, độ tuổi T18, độ mới của phim, `ROOM_IMAX` (+0.10), ngày lễ, nghỉ hè, sự kiện và hype, cộng nhiễu chuẩn σ = 0.06, kẹp trong [0.03, 1.00]. Bảng tham số: plan UC17 mục 4b và comment đầu `analytics-history.sql`.
  - Vé: chọn ngẫu nhiên đúng số ghế `is_active = true` của phòng, không trùng `(showtime_id, seat_id)`. `status` lấy `CHECKED_IN`. `unit_price = showtimes.base_price`. `ticket_code = 'HST-' || lpad(n::text, 8, '0')`. `qr_payload` và `hmac_signature` đặt là `'HIST'`.
  - Đơn: gom 1–4 vé liên tiếp thành một đơn `PAID`, `order_code = 'HIST-' || n`. `created_at` cách 1–48 giờ trước giờ chiếu. 70% gắn `user_id` khách (id 4–10), còn lại để `guest_email`.
  - F&B: 35% số đơn có `fnb_subtotal` từ 59.000 đến 189.000, kèm một dòng `fnb_orders` (`booking_order_id` đặt, `total_amount = fnb_subtotal`, `pos_receipt_code = 'HISTF-' || n`) và các dòng `fnb_order_lines` khớp tổng.
  - Giảm giá: 10% số đơn có `discount_amount` bằng 10% của gross. `total_amount = gross - discount`.
  - F&B mua lẻ: mỗi ngày 3–8 dòng `fnb_orders` với `booking_order_id IS NULL`, `pos_receipt_code = 'HISTS-' || n`, `payment_method = 'CASH'`, `fulfillment_status = 'FULFILLED'`.
- [ ] **Step 3: Thêm target `db-seed-analytics`** vào `Makefile` theo đúng kiểu `db-seed` hiện có: `docker compose exec -T postgres psql -U cinem_user -d cinem_db -f /supabase/seeds/analytics-history.sql`.
- [ ] **Step 4: Chạy và kiểm tra**
  Run: chạy migration, rồi `make db-seed-analytics` hai lần liên tiếp.
  Expected: lần 2 không thêm dòng nào. Câu `SELECT count(*) FROM booking_orders WHERE order_code LIKE 'HIST-%'` > 1000. Lỗi ràng buộc `uk_showtime_physical_seat` = 0. Câu `SELECT bool_and(total_amount = seat_subtotal + fnb_subtotal - discount_amount) FROM booking_orders WHERE order_code LIKE 'HIST-%'` trả `t`.
- [ ] **Step 5: Commit** `feat(db): add analytics indexes and history seed`

### Task 2: Truy vấn tổng hợp `RevenueAnalyticsQueries`

**Files:**
- Create: `cinem-backend/src/main/java/com/example/cinem/revenue/service/RevenueAnalyticsQueries.java` (`@Component`, `@PersistenceContext EntityManager`)
- Create: `cinem-backend/src/main/java/com/example/cinem/revenue/service/AnalyticsRows.java` (gom các record dòng dữ liệu thô)

**Interfaces:**
- Produces (mọi hàm nhận `Instant fromInclusive, Instant toExclusive`):
  - `List<AnalyticsRows.DailyRevenue> dailyRevenue(...)`, với `DailyRevenue(LocalDate day, long ticketRevenue, long fnbRevenue)`. Chỉ trả những ngày có dữ liệu.
  - `long ticketsSold(...)`, `long fnbOrderCount(...)`
  - `AnalyticsRows.Occupancy occupancy(Instant fromInclusive, Instant toExclusive)`, với `Occupancy(long seatsSold, long capacity)`
  - `List<AnalyticsRows.TopMovie> topMovies(..., int limit)`, với `TopMovie(long movieId, String title, String posterUrl, long ticketsSold, long ticketRevenue)`
  - `List<AnalyticsRows.GenreTickets> genreTickets(...)`, với `GenreTickets(long genreId, String name, long ticketsSold)`
- Dùng lại ở UC17 (heatmap), nên đặt tên tham số trung tính.

- [ ] **Step 1: Viết các hàm**, mỗi hàm là một native query, tuân đúng bảng "Định nghĩa số liệu". Ngày tính bằng `(bo.created_at AT TIME ZONE 'Asia/Ho_Chi_Minh')::date`. Doanh thu vé của từng đơn dùng `CASE WHEN seat_subtotal + fnb_subtotal = 0 THEN 0 ELSE seat_subtotal::bigint * total_amount / (seat_subtotal + fnb_subtotal) END`. Doanh thu F&B theo ngày = (phần F&B của đơn vé) + (F&B mua lẻ), gộp hai nguồn bằng `UNION ALL` rồi `GROUP BY day`.
- [ ] **Step 2: Kiểm tra trên DB đã seed** (chưa có hạ tầng test DB, nên đối chiếu tay)
  Run: khởi động backend và gọi tạm từng hàm qua endpoint của Task 4, hoặc chạy chính câu SQL bằng `psql`. Đối chiếu với câu kiểm tra độc lập: `SELECT sum(total_amount) FROM booking_orders WHERE status='PAID' AND created_at >= :from AND created_at < :to` cộng với `SELECT sum(total_amount) FROM fnb_orders WHERE booking_order_id IS NULL AND ...`.
  Expected: `Σ(ticketRevenue + fnbRevenue)` của `dailyRevenue` bằng đúng tổng của câu kiểm tra (không lệch đồng nào). Một đơn tạo thêm có `discount_amount = gross` cho ra 0 ở cả hai phần, không ném exception.
- [ ] **Step 3: Commit** `feat(be): add revenue analytics native queries`

### Task 3: `RevenueAnalyticsService` + DTO

**Files:**
- Create: `.../revenue/dto/DashboardDTO.java`
- Create: `.../revenue/service/RevenueAnalyticsService.java`, `.../revenue/service/impl/RevenueAnalyticsServiceImpl.java`
- Test: `cinem-backend/src/test/java/com/example/cinem/revenue/service/RevenueAnalyticsServiceTest.java`

**Interfaces:**
- Consumes: `RevenueAnalyticsQueries` (Task 2).
- Produces:
  - `DashboardDTO getDashboard(LocalDate from, LocalDate to)`. Cả hai được phép null: `to` null thì lấy hôm nay (VN), `from` null thì lấy `to - 6`.
  - `DashboardDTO(Range range, Kpis kpis, List<DailyRevenue> revenueByDay, List<TopMovie> topMovies, List<GenreShare> genreShare)`, gồm các record lồng nhau:
    - `Range(LocalDate from, LocalDate to)`
    - `Kpis(long totalRevenue, long ticketRevenue, long fnbRevenue, long ticketsSold, long fnbOrders, double occupancyRate)`, trong đó `occupancyRate` nằm trong `[0,1]`, làm tròn 4 chữ số
    - `DailyRevenue(LocalDate date, long ticketRevenue, long fnbRevenue)`
    - `TopMovie(long movieId, String title, String posterUrl, long ticketsSold, long ticketRevenue)`
    - `GenreShare(long genreId, String name, long ticketsSold, double share)`
- Field `Clock clock = Clock.systemUTC()` không qua constructor (giống `ShowtimeSchedulingServiceImpl`); hằng `ZoneId VIETNAM_ZONE = ZoneId.of("Asia/Ho_Chi_Minh")`, `int MAX_RANGE_DAYS = 92`.

- [ ] **Step 1: Viết test fail** (mock `RevenueAnalyticsQueries`, clock cố định `2026-11-08T05:00:00Z`)
  - `defaultsToLast7DaysEndingTodayVietnam`: gọi `getDashboard(null, null)` thì `range = (2026-11-02, 2026-11-08)`, và query nhận `fromInclusive = 2026-11-01T17:00:00Z`, `toExclusive = 2026-11-08T17:00:00Z`.
  - `zeroFillsMissingDays`: query chỉ trả ngày 03/11 và 06/11, thì `revenueByDay` có đúng 7 phần tử theo thứ tự ngày, các ngày còn lại là 0.
  - `kpisAreSumsOfDailyRows`: `totalRevenue == ticketRevenue + fnbRevenue == Σ` các dòng theo ngày.
  - `occupancyIsZeroWhenNoCapacity`: `Occupancy(0, 0)` cho ra `occupancyRate == 0.0`. Còn `Occupancy(150, 200)` cho ra `0.75`.
  - `genreShareSumsToOne`: hai thể loại 30 và 10 vé cho ra share 0.75 và 0.25, xếp giảm dần.
  - `rejectsFromAfterTo`: `getDashboard(2026-11-08, 2026-11-01)` ném `BadRequestException`.
  - `rejectsRangeOver92Days`: `from = to - 92` ném `BadRequestException`, còn `to - 91` thì hợp lệ.
- [ ] **Step 2: Chạy test, phải FAIL** — `./mvnw test -Dtest=RevenueAnalyticsServiceTest`, báo không tìm thấy class.
- [ ] **Step 3: Cài đặt `RevenueAnalyticsServiceImpl`.** Top phim lấy `limit = 5`. Giờ của khoảng ngày dùng `from.atStartOfDay(VIETNAM_ZONE).toInstant()` và `to.plusDays(1).atStartOfDay(VIETNAM_ZONE).toInstant()`.
- [ ] **Step 4: Chạy test, phải PASS.**
- [ ] **Step 5: Commit** `feat(be): add revenue analytics dashboard service`

### Task 4: `AnalyticsDashboardController`

**Files:**
- Create: `.../revenue/controller/AnalyticsDashboardController.java` (`@RequestMapping("/v1/admin/analytics")`)
- Test: `cinem-backend/src/test/java/com/example/cinem/revenue/controller/AnalyticsDashboardControllerTest.java`

**Interfaces:**
- Produces: `GET /dashboard` với `@RequestParam(required = false) @DateTimeFormat(iso = DATE) LocalDate from, to`, trả `ResponseEntity<ApiResponse<DashboardDTO>>`.

- [ ] **Step 1: Viết test**, theo mẫu `PricingRuleControllerTest`:
  - `dashboard_delegatesDatesAndWrapsResponse`: verify service nhận đúng `from`/`to`; response 200, `data` chính là DTO service trả.
  - `allEndpointsRequireAdmin`: mọi method có mapping đều mang `@PreAuthAdmin`.
- [ ] **Step 2: Chạy test, phải FAIL**, rồi cài đặt, rồi chạy lại phải PASS.
- [ ] **Step 3: Kiểm tra tay**: không token thì 401, token staff thì 403, `?from=2026-13-01` thì 400 (đã có sẵn handler `MethodArgumentTypeMismatchException` trong `GlobalExceptionHandler`).
- [ ] **Step 4: Commit** `feat(be): add admin analytics dashboard endpoint`

### Task 5: Trang `AdminDashboardPage`

**Files:**
- Create: `ticket-frontend/src/services/analyticsService.js`: `export const getDashboard = ({ from, to } = {}) => httpClient.get('/v1/admin/analytics/dashboard', { params: clean({ from, to }) })` (sao lại helper `clean` giống `catalogService`)
- Create: `ticket-frontend/src/utils/format.js`: `formatVnd(number) -> '1.250.000 ₫'`, `formatPercent(ratio) -> '75%'`, `formatShortDate(isoDate) -> '08/11'` (dùng `Intl` locale `vi-VN`)
- Create: `ticket-frontend/src/pages/admin/AdminDashboardPage.jsx`
- Create: `ticket-frontend/src/components/admin/dashboard/KpiCard.jsx`, `RevenueChart.jsx` (recharts `ComposedChart`/`BarChart` cột chồng vé + F&B theo ngày), `GenreShareChart.jsx` (donut), `TopMoviesList.jsx`
- Modify: `ticket-frontend/src/routes/AppRoutes.jsx` (`<Route path="dashboard" .../>`, index đổi sang `Navigate to="dashboard"`)
- Modify: `ticket-frontend/src/components/admin/AdminLayout.jsx` (NavLink "Tổng quan" đặt đầu tiên, icon `dashboard`)
- Modify: `ticket-frontend/src/components/layout/Navbar.jsx` (shortcut admin trỏ `/admin/dashboard`), `ticket-frontend/src/pages/admin/AdminLoginPage.jsx` (`homeFor` của ADMIN mặc định là `/admin/dashboard`)
- Modify: `ticket-frontend/src/styles/admin.css` (`.kpi-grid`, `.kpi-card`, `.chart-card`, `.dashboard-grid`, `.dashboard-range`)

**Interfaces:**
- Consumes: response `DashboardDTO` (Task 3), có `useQuery`/`useToast`/`ErrorState`.

- [ ] **Step 1: Đọc skill `dataviz` trước khi vẽ biểu đồ.** Màu theo token (`--gold` cho vé, `--emerald` cho F&B), có legend bằng chữ, tooltip hiện VND. Không dựa vào màu đơn thuần.
- [ ] **Step 2: Dựng trang.** Hàng chọn khoảng ngày (2 input `type="date"` + nút nhanh "7 ngày", "30 ngày"). 4 thẻ KPI: Tổng doanh thu (phụ đề vé / F&B), Vé đã bán, Tỷ lệ lấp đầy, Đơn bắp nước. Bên dưới: biểu đồ doanh thu theo ngày (rộng 2/3), donut thể loại (1/3), danh sách top 5 phim có poster. Ghi chú nhỏ dưới donut: "Phim nhiều thể loại được tính cho từng thể loại". Có trạng thái loading/skeleton, `ErrorState` kèm nút thử lại, và trạng thái rỗng khi tổng doanh thu = 0.
- [ ] **Step 3: Kiểm tra**
  Run: `npm run lint && npm run build`, sau đó mở `/admin/dashboard` bằng tài khoản admin trên DB đã seed.
  Expected: lint và build sạch. Tổng doanh thu trên trang khớp số đối chiếu ở Task 2 Step 2. Đăng nhập admin xong vào thẳng dashboard. Theme sáng và tối đều đọc được.
- [ ] **Step 4: Commit** (2 commit): `feat(fe): add analytics service and formatting helpers`, `feat(fe): add admin executive dashboard page`

### Task 6: Docs + PR 1

- [ ] **Step 1:** Cập nhật `cinem-backend/.../revenue/README.md` (contract thật của `AnalyticsDashboardController`, bỏ `/overview` và `/export` không làm) và mục UC18 trong `docs/REMAINING_USE_CASES_PLAN.md` (Dashboard đã xong, user management đang làm). Commit `docs: document analytics dashboard api`.
- [ ] **Step 2:** Push nhánh, mở PR `[BE+FE] UC18 Executive dashboard` vào `dev`. Trong mô tả ghi lại bảng định nghĩa số liệu và cách chạy `make db-seed-analytics`.

---

## PR 2 — `feat/be-fe-uc18-user-management`

> **Phụ thuộc:** dùng `common/audit/AuditLogWriter` từ PR #7 (UC15). Chỉ rẽ nhánh từ `dev` **sau khi PR #7 đã merge**. Nếu phải làm sớm, rẽ từ `feat/be-fe-uc15-qr-checkin` và ghi rõ trong PR.

### Task 7: `UserAccountService` với các quy tắc an toàn

**Files:**
- Modify: `.../identity/repository/UserRepository.java` (thêm `JpaSpecificationExecutor<User>`, `long countByRoleAndStatus(Role role, UserStatus status)`)
- Create: `.../identity/dto/AdminUserDTO.java`, `ChangeRoleRequest.java` (`@NotNull Role role`), `ChangeStatusRequest.java` (`@NotNull UserStatus status`)
- Create: `.../identity/service/UserAccountService.java`, `.../identity/service/impl/UserAccountServiceImpl.java`
- Test: `cinem-backend/src/test/java/com/example/cinem/identity/service/UserAccountServiceTest.java`

**Interfaces:**
- Consumes: `RefreshTokenRepository.revokeAllUserTokens(User)`, `AuditLogWriter.record(Long userId, String action, String entityName, String entityId, String summary)`.
- Produces:
  - `PageResponse<AdminUserDTO> listUsers(Role role, UserStatus status, String keyword, int page, int limit)`. `keyword` khớp không phân biệt hoa thường với email, họ tên hoặc số điện thoại. Sắp xếp `createdAt` giảm dần. `limit` kẹp trong [1, 100].
  - `AdminUserDTO changeRole(Long targetId, Role role, Long actorId)`
  - `AdminUserDTO changeStatus(Long targetId, UserStatus status, Long actorId)`
  - `AdminUserDTO(Long id, String email, String fullName, String phoneNumber, Role role, UserStatus status, AuthProvider authProvider, Instant createdAt)`

- [ ] **Step 1: Viết test fail**
  - `listUsers_filtersByRoleStatusAndKeyword`: verify `findAll(Specification, Pageable)` được gọi với `PageRequest.of(0, 20, Sort.by(DESC, "createdAt"))` khi `page = 1, limit = 20`.
  - `changeRole_updatesRoleRevokesTokensAndAudits`: STAFF đổi thành ADMIN thì `role == ROLE_ADMIN`, gọi `revokeAllUserTokens(target)` và `record(actorId, "USER_ROLE_CHANGED", "users", "7", contains("ROLE_STAFF->ROLE_ADMIN"))`.
  - `changeRole_sameRoleIsNoOp`: không revoke, không audit.
  - `changeRole_rejectsSelf`: `targetId == actorId` ném `BadRequestException`.
  - `changeRole_rejectsDemotingLastActiveAdmin`: target là ADMIN ACTIVE và `countByRoleAndStatus(ROLE_ADMIN, ACTIVE) == 1` thì ném `ConflictException`.
  - `changeStatus_lockRevokesTokensAndAudits`: ACTIVE đổi thành LOCKED thì có revoke và audit `"USER_STATUS_CHANGED"`.
  - `changeStatus_rejectsSuspendedTarget`: `status = SUSPENDED` trong request ném `BadRequestException` (chỉ cho ACTIVE/LOCKED).
  - `changeStatus_rejectsLockingLastActiveAdmin` và `changeStatus_rejectsSelf`.
  - `unknownUserThrowsNotFound`: ném `ResourceNotFoundException`.
- [ ] **Step 2: Chạy test, phải FAIL**, cài đặt (`@Transactional`), chạy lại phải PASS.
- [ ] **Step 3: Commit** `feat(be): add admin user account service with safety rules`

### Task 8: `UserManagementController`

**Files:**
- Create: `.../identity/controller/UserManagementController.java` (`@RequestMapping("/v1/admin/users")`, lấy actor bằng `@AuthenticationPrincipal UserPrincipal`)
- Test: `cinem-backend/src/test/java/com/example/cinem/identity/controller/UserManagementControllerTest.java`

**Interfaces:**
- Produces: `GET ""` (query `role`, `status`, `keyword`, `page=1`, `limit=20`), `PUT /{id}/role`, `PUT /{id}/status`, đều trả `ApiResponse`.

- [ ] **Step 1:** Viết test `passesActorIdFromPrincipal`, `allEndpointsRequireAdmin` (3 mapping), rồi cài đặt cho tới khi PASS.
- [ ] **Step 2: Commit** `feat(be): add admin user management endpoints`

### Task 9: Trang `AdminUsersPage`

**Files:**
- Create: `ticket-frontend/src/services/adminUserService.js` (`listUsers(params)`, `updateUserRole(id, role)`, `updateUserStatus(id, status)` trên `httpClient`)
- Create: `ticket-frontend/src/pages/admin/AdminUsersPage.jsx`, `ticket-frontend/src/components/admin/UserRoleModal.jsx`
- Modify: `AppRoutes.jsx` (route `users`), `AdminLayout.jsx` (NavLink "Người dùng", icon `user`), `admin.css` (`.role-badge` + `.role-ROLE_ADMIN/STAFF/CUSTOMER`, `.status-LOCKED`, `.status-SUSPENDED`), `ConfirmDialog.jsx` (thêm prop `tone = 'default' | 'danger'`, mặc định không đổi hành vi hiện có)

- [ ] **Step 1: Dựng trang** theo mẫu `AdminMoviesPage`: ô tìm kiếm debounce 300 ms, select role và status, bảng (Email, Họ tên, SĐT, Role, Trạng thái, Ngày tạo, Thao tác), `Pagination`, và cách xử lý mutation `run(action, successMessage)` như `AdminGenresPage`. Hàng của chính mình (so `id` với user admin đang đăng nhập) bị vô hiệu hóa thao tác và có tooltip giải thích. Lỗi 409/400 từ backend hiện trong banner.
- [ ] **Step 2: Kiểm tra tay**
  Expected:
  1. `npm run lint && npm run build` sạch.
  2. Đổi `staff@cinem.vn` thành ADMIN thì staff vào được `/admin` sau lần refresh kế tiếp.
  3. Khóa `customer@cinem.vn` đang đăng nhập ở tab khác thì thao tác kế tiếp của tab đó bị đăng xuất. Câu `SELECT count(*) FROM refresh_tokens WHERE user_id = 4 AND revoked = false` trả 0.
  4. Thử khóa chính mình thì bị chặn.
  5. Dòng `audit_logs` có `USER_ROLE_CHANGED` và `USER_STATUS_CHANGED`.
- [ ] **Step 3: Commit** `feat(fe): add admin user management page`

### Task 10: Docs + PR 2

- [ ] **Step 1:** Cập nhật `identity/README.md` (bỏ mô tả Redis blacklist chưa làm, ghi contract thật) và đánh dấu UC18 xong 100% trong `docs/REMAINING_USE_CASES_PLAN.md` (bảng, checklist, tổng số UC). Commit `docs: mark uc18 as completed`.
- [ ] **Step 2:** Push, mở PR `[BE+FE] UC18 User management & RBAC` vào `dev`.
