# Kế Hoạch Triển Khai: Trang Lịch Sử Đơn Bắp Nước & Tự Động Gửi Email Vé / Đơn Hàng

## 1. Mục Tiêu & Bối Cảnh (Goal Description)
Hiện tại hệ thống Cinem đã có luồng đặt bắp nước độc lập (`FnbDrawer.jsx`) và mua vé kèm bắp nước (`FnbSelectionPage.jsx`). Tuy nhiên:
1. **Thiếu trang lịch sử đơn bắp nước:** Khách hàng thành viên sau khi đặt bắp nước độc lập không có nơi xem lại các đơn đã mua, mã nhận món (`posReceiptCode`) và trạng thái trả hàng (`PENDING` / `FULFILLED`).
2. **Khách vãng lai (Guest) không có tài khoản:** Cần gửi email tự động chứa mã đơn hàng (`FNB-XXXXXXXX`), mã QR, danh sách món và hướng dẫn xuất trình tại quầy Concession để lấy bắp nước. Đồng thời cần có chức năng tra cứu đơn hàng bằng Email + Mã đơn.
3. **Vé xem phim điện tử (E-Ticket):** Tự động gửi email xác nhận đặt vé thành công kèm mã QR bảo mật, chi tiết suất chiếu/ghế ngồi, và hỗ trợ xuất cuống vé dạng in ấn / PDF (*"sprint / print"*).

---

## 2. Kiến Trúc Giải Pháp & Luồng Nghiệp Vụ

```mermaid
flowchart TD
    subgraph Client ["Frontend (React)"]
        A1["Khách đặt Bắp nước (Member / Guest)"] --> B1["API POST /v1/fnb/orders"]
        A2["Khách đặt Vé xem phim (Member / Guest)"] --> B2["API POST /v1/bookings"]
        C1["Trang Lịch Sử (/my-tickets)"] -->|Tab Vé xem phim| C2["GET /v1/bookings/my-orders"]
        C1 -->|Tab Đơn bắp nước| C3["GET /v1/fnb/my-orders"]
        D1["Tra cứu đơn khách (Guest Lookup)"] --> D2["GET /v1/fnb/lookup?code=...&email=..."]
    end

    subgraph Server ["Backend (Spring Boot)"]
        B1 --> S1["FnbService: Lưu đơn hàng FnbOrder"]
        B2 --> S2["BookingService: Phát hành vé & Lưu BookingOrder"]
        S1 --> E1["EmailService: Gửi Mail Biên Nhận Bắp Nước (Async)"]
        S2 --> E2["EmailService: Gửi Mail Vé Phim Điện Tử (Async)"]
        E1 -.->|Console / SMTP| M1["Email Khách Hàng (Mã FNB + QR)"]
        E2 -.->|Console / SMTP| M2["Email Khách Hàng (Cuống Vé + In/PDF)"]
    end

    subgraph CinemaStaff ["Nhân Viên Rạp / Quầy Concession"]
        M1 --> W1["Khách mang mã đến quầy Concession"]
        W1 --> W2["Staff quét QR / nhập mã FNB"]
        W2 --> W3["PUT /v1/fnb/orders/{code}/fulfill (Chuyển FULFILLED)"]
    end
```

---

## 3. Các Thay Đổi Cụ Thể Cần Thực Hiện

### 3.1. Backend (`cinem-backend`)

#### 1. Thêm Thư Viện Mail & Cấu Hình Email (`pom.xml`, `application.properties`)
* **Thêm dependency:** `spring-boot-starter-mail`.
* **Cấu hình SMTP linh hoạt:**
  * Cấu hình các biến: `spring.mail.host`, `spring.mail.port`, `spring.mail.username`, `spring.mail.password`.
  * **Cơ chế Fallback thông minh:** Nếu chạy môi trường cục bộ (dev) chưa có tài khoản SMTP, hệ thống sẽ tự động ghi log toàn bộ nội dung HTML email ra Console một cách thẩm mỹ mà không làm gián đoạn hay gây lỗi đơn hàng (zero crash guarantee).

#### 2. Dịch Vụ Gửi Email `EmailService` [NEW]
* Chạy bất đồng bộ `@Async` trên thread pool riêng biệt để không làm chậm response thanh toán của người dùng.
* **Gửi Email đơn bắp nước `sendFnbOrderReceipt(FnbOrder order)`:**
  * Chủ đề: `[Cinem Luxe] Xác nhận đơn bắp nước #${order.posReceiptCode}`
  * Template HTML sang trọng với tone màu Navy & Vàng Gold:
    * Mã biên nhận nổi bật (ví dụ: `FNB-8X2K9A7P`).
    * Tên khách hàng, số điện thoại, hình thức thanh toán.
    * Bảng chi tiết: Tên món, số lượng, đơn giá, tổng tiền thanh toán (và khoản giảm voucher nếu có).
    * Hướng dẫn nhận món: *"Khi đến rạp, quý khách vui lòng xuất trình mã đơn hàng này tại Quầy Bắp Nước (Concession Bar) để nhận phần ăn uống trước giờ chiếu."*
* **Gửi Email vé xem phim `sendBookingTicketEmail(BookingOrder order, List<Ticket> tickets)`:**
  * Chủ đề: `[Cinem Luxe] Vé xem phim điện tử #${order.orderCode} - ${movie.title}`
  * Template HTML mô phỏng cuống vé sang trọng:
    * Tên phim, định dạng (2D/IMAX Laser), phòng chiếu, ngày & giờ chiếu.
    * Danh sách ghế ngồi (`C05, C06, Sweetbox...`).
    * Mã QR Check-in bảo mật HMAC.
    * Nút liên kết trực tiếp: *"Xem vé trực tuyến & In cuống vé / Tải PDF"*.

#### 3. Cập Nhật Repository & Service Bắp Nước `FnbOrderRepository.java`
* Thêm phương thức phân trang và tra cứu:
  * `Page<FnbOrder> findByUserIdOrderByCreatedAtDesc(Long userId, Pageable pageable);`
  * `Page<FnbOrder> findByUserIdAndFulfillmentStatusOrderByCreatedAtDesc(Long userId, String status, Pageable pageable);`
  * `Optional<FnbOrder> findByPosReceiptCodeAndGuestEmailIgnoreCase(String posReceiptCode, String guestEmail);`
* **Trong `FnbService` & `FnbServiceImpl`:**
  * `PageResponse<FnbOrderResponse> getMyOrders(Long userId, String status, int page, int limit);`
  * `FnbOrderResponse lookupGuestOrder(String receiptCode, String guestEmail);`
  * `FnbOrderResponse fulfillOrder(String receiptCode, Long staffId);` (Dành cho nhân viên xác nhận đã giao bắp nước).
  * Gọi `emailService.sendFnbOrderReceipt(savedOrder)` ngay sau khi lưu đơn thành công.

#### 4. Cập Nhật `BookingServiceImpl.java`
* Gọi `emailService.sendBookingTicketEmail(bookingOrder, tickets)` ngay sau khi hoàn tất phát hành vé.

#### 5. Cập Nhật Controller `FnbController.java`
* Thêm endpoint:
  * `GET /api/v1/fnb/my-orders`: Xem lịch sử đơn bắp nước của thành viên đăng nhập.
  * `GET /api/v1/fnb/lookup`: Tra cứu đơn khách vãng lai bằng `?code=FNB-...&email=...`.
  * `PUT /api/v1/fnb/orders/{receiptCode}/fulfill`: Đánh dấu đã nhận hàng tại quầy (dành cho STAFF/ADMIN).

---

### 3.2. Frontend (`ticket-frontend`)

#### 1. Nâng Cấp Trang Lịch Sử `BookingHistoryPage.jsx`
* **Thanh chuyển Tab cấp cao:**
  * `[🎬 Vé Xem Phim]`: Hiển thị danh sách vé xem phim hiện tại (chưa xem, đã xem, cuống vé TicketStub, đánh giá phim, in/tải PDF).
  * `[🍿 Đơn Bắp Nước]`: Hiển thị danh sách đơn bắp nước đã đặt.
* **Tại Tab Đơn Bắp Nước:**
  * Bộ lọc trạng thái: `Tất cả` | `Chờ nhận món (PENDING)` | `Đã nhận món (FULFILLED)`.
  * Thẻ đơn hàng bắp nước trực quan:
    * Mã biên nhận: `FNB-XXXXXXXX`.
    * Ngày giờ đặt, hình thức thanh toán (MoMo).
    * Badge trạng thái: Vàng chanh (`Chờ nhận tại quầy`) / Xanh lá (`Đã nhận món`).
    * Danh sách các món kèm số lượng và hình ảnh thumbnail.
    * Nút **"Xem mã nhận món & QR"** mở Popup biên nhận Concession Receipt.
* **Nút "Tra Cứu Đơn Hàng Khách (Guest Lookup)":**
  * Nằm nổi bật ở đầu trang cho phép khách vãng lai không có tài khoản nhập Email + Mã đơn (`FNB-...` hoặc `CNM-...`) để mở ngay vé điện tử hoặc đơn bắp nước.

#### 2. Xây Dựng Component Biên Nhận Bắp Nước `FnbReceiptModal.jsx` [NEW]
* Thiết kế dạng phiếu lấy món sang trọng:
  * Mã QR / Barcode chứa mã `FNB-XXXXXXXX`.
  * Bảng tổng hợp các món bắp nước cần lấy.
  * Hướng dẫn nhận tại quầy Concession Cinem.
  * **Nút Tải Ảnh (PNG), Xuất PDF (jsPDF) và In Phiếu (window.print())** đồng bộ với trải nghiệm cuống vé phim.

#### 3. Cập Nhật `Navbar.jsx`
* Trong menu dropdown người dùng: Bổ sung liên kết nhanh *"Lịch sử đơn bắp nước"* dẫn trực tiếp tới `/my-tickets?tab=fnb`.

#### 4. Cập Nhật `fnbService.js`
* Thêm các hàm API:
  * `getMyOrders({ page, limit, status })`
  * `lookupGuestOrder(code, email)`
  * `fulfillOrder(receiptCode)`

---

## 4. Kế Hoạch Kiểm Thử & Xác Minh (Verification Plan)

### 4.1. Kiểm thử tự động (Automated Tests)
1. **Frontend Lint & Build:**
   ```bash
   cd ticket-frontend && npm run lint && npm run build
   ```
2. **Backend Compile & Unit Tests:**
   ```bash
   cd cinem-backend && ./mvnw compile test-compile
   ```

### 4.2. Kiểm thử thủ công (Manual Verification Scenarios)
1. **Kiểm tra đặt bắp nước và gửi Mail cho Guest:**
   - Mở `FnbDrawer`, chọn 1 Bắp Rang Bơ Phô Mai + 1 Coca.
   - Nhập thông tin khách vãng lai: Tên "Nguyen Van A", email "guest_test@gmail.com".
   - Nhấn thanh toán -> Kiểm tra Backend log xuất template HTML Email biên nhận bắp nước với mã `FNB-...` và hướng dẫn nhận tại quầy.
2. **Kiểm tra xem lịch sử bắp nước của Thành viên (Member):**
   - Đăng nhập tài khoản `phanhuudanhkg123@gmail.com`.
   - Vào menu cá nhân -> chọn "Lịch sử đơn bắp nước" hoặc vào `/my-tickets` chọn Tab "Đơn bắp nước".
   - Kiểm tra danh sách hiển thị đúng đơn hàng, bấm "Xem mã nhận món" kiểm tra mã QR, thử chức năng tải PDF và In biên nhận.
3. **Kiểm tra đặt vé xem phim và gửi Mail vé điện tử:**
   - Đặt vé cho 1 suất chiếu bất kỳ.
   - Kiểm tra email xác nhận vé điện tử được gửi với đầy đủ mã vé, phim, rạp, ghế ngồi và mã QR soát vé.
4. **Kiểm tra tra cứu đơn cho khách vãng lai:**
   - Bấm nút "Tra cứu đơn hàng" tại `/my-tickets`, nhập email và mã đơn đã mua mà không cần đăng nhập.
