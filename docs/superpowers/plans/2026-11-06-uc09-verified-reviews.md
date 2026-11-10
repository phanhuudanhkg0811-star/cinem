# UC09: Đánh Giá Phim Dành Riêng Cho Người Mua Vé Thực (Verified Reviews) - Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Xây dựng tính năng đánh giá và chấm điểm phim độc quyền dành riêng cho khách hàng thực tế đã mua vé và hoàn tất thủ tục soát vé (`CHECKED_IN`) tại rạp Cinem. Tích hợp bộ lọc từ ngữ nhạy cảm tiếng Việt bằng Regex/Dictionary, tự động cập nhật điểm rating trung bình vào bảng `movies`, và hiển thị huy hiệu xanh ngọc bảo chứng *"✓ Khán giả đã xem tại rạp"* trên giao diện chi tiết phim.

**Phân công trách nhiệm:**
* **Member 4 (Chủ trì Backend & Logic):** Thiết kế Database Migration, Entity `MovieReview`, cập nhật `Movie`, `ProfanityFilterService` (Regex + Từ điển tiếng Việt), `MovieReviewService` (kiểm tra vé `CHECKED_IN`, cập nhật `rating_average`), và `MovieReviewController`.
* **Member 1 (Phối hợp Frontend & Catalog):** Xây dựng `reviewService.js`, Component `MovieReviewForm` (chọn sao 1–5, textarea), `MovieReviewList` (huy hiệu xanh ngọc, thanh phân bổ sao), nhúng vào `MovieDetailPage.jsx` và cập nhật real-time rating.

**Tech Stack:** Java 21, Spring Boot 4.1.1, Spring Data JPA, PostgreSQL 16, React 19, Vite 8, Lucide/SVG Icons, Axios.

---

## 1. Phân Tích Hiện Trạng & Kiến Trúc Kỹ Thuật

### 1.1 Cơ sở dữ liệu hiện tại
1. Bảng `movie_reviews` (đã có trong `20261030000000_initial_schema.sql`):
   ```sql
   CREATE TABLE IF NOT EXISTS movie_reviews (
       id BIGSERIAL PRIMARY KEY,
       movie_id BIGINT NOT NULL REFERENCES movies(id) ON DELETE CASCADE,
       user_id BIGINT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
       rating_stars INT NOT NULL CHECK (rating_stars >= 1 AND rating_stars <= 5),
       review_text TEXT,
       is_verified_buyer BOOLEAN NOT NULL DEFAULT FALSE,
       sentiment_score DOUBLE PRECISION DEFAULT 0.0,
       created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
       CONSTRAINT uk_user_movie_review UNIQUE (movie_id, user_id)
   );
   ```
2. Bảng `movies`: Chưa có cột lưu trữ trực tiếp `rating_average` và `review_count` (hiện tại tính on-the-fly qua aggregation).
   * **Giải pháp:** Tạo migration bổ sung `rating_average NUMERIC(3,2) DEFAULT 0.0` và `review_count INT DEFAULT 0` để tối ưu tốc độ đọc trang chủ, danh sách phim và chi tiết phim.
3. Bảng `tickets` & `booking_orders`:
   * `tickets`: Lưu `status` (`'ISSUED'`, `'CHECKED_IN'`, `'EXPIRED'`, `'CANCELLED'`), `booking_order_id`, `showtime_id`.
   * `booking_orders`: Lưu `user_id`, `showtime_id`.
   * `showtimes`: Lưu `movie_id`.

### 1.2 Điều kiện xác thực người xem thực tế (Gating Condition)
Để đảm bảo chống review ảo/seeding rác:
Khách hàng muốn gửi đánh giá phim $M$ phải thỏa mãn:
$$\exists \text{ Ticket } t, \text{ BookingOrder } bo, \text{ Showtime } st \quad \text{sao cho:}$$
$$\begin{cases}
t.\text{booking\_order\_id} = bo.\text{id} \\
bo.\text{user\_id} = \text{currentUser}.\text{id} \\
t.\text{showtime\_id} = st.\text{id} \\
st.\text{movie\_id} = M.\text{id} \\
t.\text{status} = \text{'CHECKED\_IN'}
\end{cases}$$
* Nếu không thỏa mãn: Hệ thống từ chối với mã lỗi `403 FORBIDDEN` kèm thông báo: *"Bạn chỉ có thể đánh giá sau khi đã mua vé và hoàn tất soát vé xem phim tại rạp."*

### 1.3 Bộ lọc từ ngữ nhạy cảm (Profanity Filtering)
* Sử dụng Regex biên dịch trước (`Pattern.compile(..., Pattern.CASE_INSENSITIVE | Pattern.UNICODE_CASE)`) kết hợp danh mục từ điển tiếng Việt (các biến thể tục tĩu, xúc phạm, teencode, dấu cách/chấm phân tách như `đ.m`, `vcl`, `c**k`, `l*n`,...).
* Nếu phát hiện từ cấm: Ném ngoại lệ `400 BAD_REQUEST` với thông báo thân thiện: *"Nội dung đánh giá chứa từ ngữ không phù hợp với chuẩn mực cộng đồng. Vui lòng kiểm tra và chỉnh sửa lại."*

---

## 2. Đặc Tả API Contract

Base context path: `/api/v1`

### 2.1 POST `/api/v1/movies/{id}/reviews`
* **Mô tả:** Gửi đánh giá cho bộ phim (Yêu cầu đăng nhập, có vé `CHECKED_IN`, kiểm duyệt từ cấm).
* **Quyền truy cập:** `ROLE_CUSTOMER` hoặc `ROLE_STAFF` / `ROLE_ADMIN` (đã đăng nhập).
* **Request Body (`ReviewRequest`):**
  ```json
  {
    "ratingStars": 5,
    "reviewText": "Phim cực kỳ mãn nhãn, âm thanh sống động và kỹ xảo đỉnh cao!"
  }
  ```
* **Response Thành công (201 Created hoặc 200 OK):**
  ```json
  {
    "success": true,
    "message": "Gửi đánh giá thành công! Cảm ơn bạn đã đóng góp ý kiến.",
    "data": {
      "id": 12,
      "movieId": 1,
      "userId": 4,
      "userName": "Nguyễn Văn A",
      "userAvatar": "https://...",
      "ratingStars": 5,
      "reviewText": "Phim cực kỳ mãn nhãn...",
      "isVerifiedBuyer": true,
      "sentimentScore": 0.9,
      "createdAt": "2026-11-06T10:15:30Z"
    },
    "timestamp": "2026-11-06T10:15:30Z"
  }
  ```
* **Lỗi có thể trả về:**
  * `401 Unauthorized`: Chưa đăng nhập.
  * `403 Forbidden`: Chưa có vé `CHECKED_IN` cho phim này.
  * `400 Bad Request`: Nội dung chứa từ cấm hoặc số sao ngoài 1..5.
  * `409 Conflict`: Đã đánh giá phim này rồi (hỗ trợ cập nhật đánh giá qua cùng endpoint hoặc thông báo rõ).

### 2.2 GET `/api/v1/movies/{id}/reviews`
* **Mô tả:** Lấy danh sách đánh giá đã xác thực của bộ phim kèm thống kê tổng quan (phân trang, sắp xếp mới nhất).
* **Quyền truy cập:** Public (Khách vãng lai và thành viên đều xem được).
* **Query Params:** `page` (default 1), `limit` (default 10).
* **Response Body:**
  ```json
  {
    "success": true,
    "message": "Thao tác thành công",
    "data": {
      "summary": {
        "averageRating": 4.8,
        "totalReviews": 24,
        "starDistribution": { "5": 18, "4": 4, "3": 2, "2": 0, "1": 0 }
      },
      "reviews": {
        "items": [
          {
            "id": 1,
            "movieId": 1,
            "userId": 4,
            "userName": "Nguyễn Văn A",
            "userAvatar": null,
            "ratingStars": 5,
            "reviewText": "Hình ảnh IMAX sắc nét choáng ngợp...",
            "isVerifiedBuyer": true,
            "createdAt": "2026-11-05T20:00:00Z"
          }
        ],
        "page": 1,
        "limit": 10,
        "totalItems": 24,
        "totalPages": 3
      }
    }
  }
  ```

### 2.3 GET `/api/v1/movies/{id}/reviews/eligibility`
* **Mô tả:** Kiểm tra tài khoản hiện tại có đủ điều kiện viết đánh giá hay không (phục vụ UX hiển thị form hoặc trạng thái khóa).
* **Quyền truy cập:** Optional Authenticated.
* **Response Body:**
  ```json
  {
    "success": true,
    "data": {
      "isAuthenticated": true,
      "canReview": true,
      "hasCheckedInTicket": true,
      "alreadyReviewed": false,
      "existingReview": null,
      "reasonMessage": "Bạn đủ điều kiện đánh giá phim này vì đã xem phim tại rạp."
    }
  }
  ```

---

## 3. Kế Hoạch Chi Tiết Các Bước Triển Khai (Checklist)

### Giai đoạn 1: Database Migration & Entities (Member 4)
- [x] **Task 1.1: Tạo file Migration `supabase/migrations/20261106000000_add_movie_rating_stats.sql`**
  - Thêm cột `rating_average NUMERIC(3, 2) DEFAULT 0.0` và `review_count INT DEFAULT 0` vào bảng `movies`.
  - Viết câu lệnh backfill đồng bộ dữ liệu từ `movie_reviews` hiện có.
- [x] **Task 1.2: Cập nhật Entity `Movie.java`**
  - Bổ sung trường `ratingAverage` (`Double`) và `reviewCount` (`Integer`).
- [x] **Task 1.3: Cập nhật / Tạo mới Entity `MovieReview.java`**
  - Package: `com.example.cinem.engagement.entity`.
  - Mapped với bảng `movie_reviews`: Khóa ngoại `Movie`, `User`, `ratingStars`, `reviewText`, `isVerifiedBuyer`, `sentimentScore`, `createdAt`.

### Giai đoạn 2: Backend Core Logic & Security (Member 4)
- [x] **Task 2.1: Xây dựng `ProfanityFilterService`**
  - Package: `com.example.cinem.engagement.service`.
  - Bộ từ điển tiếng Việt chọn lọc (các từ tục tĩu phổ biến, teencode, regex chống lách luật bằng ký tự đặc biệt/dấu chấm/dấu cách).
  - Phương thức `boolean containsProfanity(String text)` và `String censorProfanity(String text)`.
  - Viết Unit Test `ProfanityFilterServiceTest` kiểm tra các trường hợp vi phạm và trường hợp từ an toàn (không bị false positive).
- [x] **Task 2.2: Cập nhật `TicketRepository`**
  - Thêm truy vấn kiểm tra vé đã soát:
    ```java
    @Query("""
        SELECT COUNT(t) > 0
        FROM Ticket t
        JOIN BookingOrder bo ON t.bookingOrderId = bo.id
        WHERE bo.userId = :userId
          AND t.showtime.movie.id = :movieId
          AND t.status = 'CHECKED_IN'
    """)
    boolean hasCheckedInTicketForMovie(@Param("userId") Long userId, @Param("movieId") Long movieId);
    ```
- [x] **Task 2.3: Xây dựng `MovieReviewRepository`**
  - Tìm review theo `movieId` phân trang: `Page<MovieReview> findByMovieIdOrderByCreatedAtDesc(Long movieId, Pageable pageable)`.
  - Tìm review của user theo phim: `Optional<MovieReview> findByMovieIdAndUserId(Long movieId, Long userId)`.
  - Truy vấn thống kê số sao: `List<Object[]> countByRatingStars(@Param("movieId") Long movieId)`.
  - Tính điểm trung bình và tổng review: `Object[] getAverageRatingAndCount(@Param("movieId") Long movieId)`.
- [x] **Task 2.4: Xây dựng `MovieReviewService` & `MovieReviewServiceImpl`**
  - `submitReview(Long movieId, Long userId, CreateReviewRequest request)`:
    - Kiểm tra phim tồn tại.
    - Kiểm tra `hasCheckedInTicketForMovie` -> Ném `ForbiddenException` nếu không có vé `CHECKED_IN`.
    - Kiểm tra `containsProfanity` -> Ném `BadRequestException` nếu chứa từ cấm.
    - Upsert: Lưu review mới hoặc cập nhật review đã có, set `isVerifiedBuyer = true`.
    - Tính toán lại `rating_average` và `review_count`, cập nhật vào `movies`.
    - Trả về `ReviewResponseDTO`.
  - `getReviews(Long movieId, int page, int limit)`: Trả về danh sách paged kèm phân bổ số sao.
  - `getEligibility(Long movieId, Long userId)`: Trả về trạng thái đủ điều kiện và review hiện có.
- [x] **Task 2.5: Xây dựng `MovieReviewController`**
  - Mapping: `/v1/movies/{movieId}/reviews`.
  - Đảm bảo Security Config mở quyền GET public và yêu cầu xác thực đối với POST.
- [x] **Task 2.6: Cập nhật Dữ liệu Mẫu (`demo-data.sql`)**
  - Đảm bảo có ít nhất 1 tài khoản khách hàng demo (ví dụ user id 4 hoặc 5) sở hữu vé có trạng thái `CHECKED_IN` để phục vụ ban giám khảo/giảng viên test ngay trên UI mà không cần qua app quét QR.

### Giai đoạn 3: Frontend Client & Components (Member 1 phối hợp Member 4)
- [x] **Task 3.1: Tạo `reviewService.js`**
  - File: `ticket-frontend/src/services/reviewService.js`.
  - Tích hợp `apiClient` / `httpClient`:
    - `getMovieReviews(movieId, params)`
    - `getReviewEligibility(movieId)`
    - `submitMovieReview(movieId, data)`
- [x] **Task 3.2: Xây dựng Component `MovieReviewForm.jsx`**
  - File: `ticket-frontend/src/components/movie/MovieReviewForm.jsx`.
  - Bộ chọn 5 sao trực quan (hover hiệu ứng vàng kim, tooltip: *1 sao - Rất tệ, 2 sao - Tệ, 3 sao - Bình thường, 4 sao - Hay, 5 sao - Tuyệt đỉnh*).
  - Khung nhập cảm nghĩ textarea (giới hạn 10 – 1000 ký tự, bộ đếm số chữ).
  - Trạng thái phản hồi thông minh:
    - Chưa đăng nhập: Nút *"Đăng nhập để đánh giá"*.
    - Chưa có vé CHECKED_IN: Thông báo trang nhã kèm icon khóa 🔒 *"Chỉ khán giả đã mua vé và soát vé tại rạp mới có thể viết đánh giá"*.
    - Đã có đánh giá: Cho phép chỉnh sửa lại cảm nghĩ & số sao.
    - Cảnh báo lỗi từ ngữ nhạy cảm ngay trên form khi backend từ chối.
- [x] **Task 3.3: Xây dựng Component `MovieReviewList.jsx`**
  - File: `ticket-frontend/src/components/movie/MovieReviewList.jsx`.
  - Bảng tổng quan điểm số: Điểm trung bình to nổi bật (vd: ⭐ 4.9/5), tổng số bài đánh giá, thanh tiến trình tỷ lệ 5★..1★.
  - Danh sách từng đánh giá:
    - Avatar chữ cái đầu/ảnh đại diện.
    - Tên khách hàng & ngày viết đánh giá.
    - **Huy hiệu xanh ngọc bảo chứng (Verified Badge):**
      - Thiết kế cao cấp: Nền `rgba(20, 184, 166, 0.12)`, Viền `1px solid #14b8a6`, Chữ `#2dd4bf`.
      - Nội dung: `✓ Khán giả đã xem tại rạp` kèm biểu tượng cuống vé/tick xanh.
    - Dãy sao vàng hiển thị số điểm.
    - Nội dung cảm nhận.
  - Phân trang hoặc nút *"Xem thêm đánh giá"*.
  - Empty State đẹp mắt khi chưa có ai đánh giá.
- [x] **Task 3.4: Tích hợp vào `MovieDetailPage.jsx`**
  - File: `ticket-frontend/src/pages/customer/MovieDetailPage.jsx`.
  - Đặt khu vực đánh giá ngay phía dưới lịch chiếu (Showtimes).
  - Tự động cập nhật lại số sao trung bình trên phần Hero Header của phim khi người dùng gửi đánh giá thành công mà không cần F5.

### Giai đoạn 4: Kiểm Thử, Tối Ưu & Verification
- [x] **Task 4.1: Backend Tests**
  - Kiểm thử `ProfanityFilterServiceTest`: Các mẫu từ tục tĩu tiếng Việt, các biến thể teencode, các câu từ bình thường.
  - Kiểm thử `MovieReviewServiceTest`:
    - Khách hàng không có vé -> Báo lỗi 403.
    - Khách hàng có vé `ISSUED` nhưng chưa soát vé -> Báo lỗi 403.
    - Khách hàng có vé `CHECKED_IN` -> Gửi thành công, cập nhật điểm trung bình `movies`.
    - Khách hàng gửi từ ngữ thô tục -> Báo lỗi 400.
- [x] **Task 4.2: CI/CD Build Check**
  - Frontend: `npm run lint` & `npm run build` không có cảnh báo/lỗi.
  - Backend: `./mvnw compile test-compile -B` biên dịch sạch sẽ.
- [x] **Task 4.3: Manual Flow Verification**
  - Đăng nhập tài khoản đã có vé `CHECKED_IN` -> Thấy form nhập đánh giá -> Chọn 5 sao, nhập nội dung -> Bấm gửi -> Review xuất hiện ngay lập tức kèm huy hiệu xanh ngọc.
  - Đăng nhập tài khoản chưa mua vé -> Thấy thông báo bị khóa kèm lời nhắc.
  - Thử nhập từ cấm -> Thấy thông báo từ ngữ nhạy cảm.

---

## 4. UI/UX Mockup Chi Tiết Huy Hiệu Xanh Ngọc

```
+---------------------------------------------------------------------------------------+
|  ĐÁNH GIÁ TỪ KHÁN GIẢ                                                                  |
|                                                                                       |
|  [ ⭐ 4.8 / 5 ]  (128 lượt đánh giá thực tế)                                          |
|                                                                                       |
|  +---------------------------------------------------------------------------------+  |
|  |  (Avatar)  Trần Minh Trí              [ ✓ Khán giả đã xem tại rạp ]  •  2 giờ trước |  |
|  |  ⭐⭐⭐⭐⭐                                                                       |  |
|  |  "Phim chiếu rạp IMAX quá đã, hiệu ứng âm thanh rung cả ghế ngồi. Cốt truyện     |  |
|  |   kịch tính đến tận phút cuối cùng. Rất đáng tiền vé!"                          |  |
|  +---------------------------------------------------------------------------------+  |
+---------------------------------------------------------------------------------------+
```

CSS Class cho Huy hiệu Xanh Ngọc (`catalog.css`):
```css
.verified-viewer-badge {
  display: inline-flex;
  align-items: center;
  gap: 0.35rem;
  padding: 0.2rem 0.65rem;
  font-size: 0.75rem;
  font-weight: 600;
  color: #2dd4bf; /* Teal 400 */
  background: rgba(20, 184, 166, 0.12); /* Teal translucent */
  border: 1px solid rgba(45, 212, 191, 0.35);
  border-radius: 9999px;
  box-shadow: 0 0 10px rgba(45, 212, 191, 0.15);
  letter-spacing: 0.02em;
}
```

