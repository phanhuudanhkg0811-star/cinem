# 📐 Use Case Specification — CINEM Customer Web Booking

**Dự án:** CINEM — Web-based Cinema Ticket Booking & Theater Management System  
**Tài liệu nộp:** PA2 — Use Case Model (Hạn chót: 30/10/2026)  
**Phân hệ phụ trách:** Customer Web Booking Module (F1 — F9)  
**Người thực hiện:** Phi Hoàng Đức (MSSV: `24120248`) — Role: FullStack Developer (Frontend Lead)  

---

## 1. Danh Sách Use Case Phân Hệ Khách Hàng (Customer Module)

| Use Case ID | Tên Use Case | Actor Chính | Độ Ưu Tiên | Feature ID (Vision) |
| :--- | :--- | :--- | :---: | :---: |
| **UC-001** | Tìm kiếm & Khám phá phim (Movie Discovery) | Khách vãng lai, Thành viên | Must Have | F1 |
| **UC-002** | Xem sơ đồ & Giữ chỗ ghế ngồi (Seat Selection & Hold) | Khách vãng lai, Thành viên | Must Have | F4 |
| **UC-003** | Chọn Combo Bắp Nước & Thanh Toán (Payment & F&B) | Khách vãng lai, Thành viên | Must Have | F5 |
| **UC-004** | Nhận Vé Điện Tử & Xem Lịch Sử (E-Ticket Display) | Thành viên CINEM Star | Must Have | F6 |
| **UC-005** | Đặt Vé Nhóm Liền Kề (Group Booking) | Thành viên CINEM Star | Should Have | F7 |

---

## 2. Sơ Đồ Use Case (Use Case Diagram)

```mermaid
graph LR
    Guest["🧑 Khách Vãng Lai (Guest)"]
    Customer["🎟️ Khách Hàng Thành Viên (Member)"]
    Redis[("⚡ Redis Cache")]
    PaymentGateway["💳 Cổng VNPAY / MoMo"]

    Guest --> UC1["UC-001: Tìm kiếm & Khám phá phim"]
    Guest --> UC2["UC-002: Xem sơ đồ & Giữ chỗ ghế"]
    Guest --> UC3["UC-003: Chọn Combo Bắp Nước & Thanh toán"]

    Customer -.->|Kế thừa| Guest
    Customer --> UC4["UC-004: Xem Vé Điện Tử & Lịch Sử"]
    Customer --> UC5["UC-005: Đặt Vé Nhóm Liền Kề"]

    UC2 -.->|<<include>>| Redis
    UC3 -.->|<<include>>| PaymentGateway
```

---

## 3. Đặc Tả Chi Tiết Từng Use Case

### UC-001: Tìm Kiếm & Khám Phá Phim (Movie Discovery)
* **Actor:** Khách vãng lai (Guest), Khách hàng thành viên (Customer).
* **Mô tả:** Người dùng duyệt danh sách phim đang chiếu / sắp chiếu trên Banner chuyển động, lọc theo thể loại, ngày chiếu và định dạng (2D, 3D, IMAX Laser).
* **Điều kiện tiên quyết (Preconditions):** Hệ thống CINEM đang hoạt động, danh mục phim đã được công bố.
* **Điều kiện hậu (Postconditions):** Người dùng xem được trailer, tóm tắt nội dung, thời lượng, bảng dải phim Film Strip và các suất chiếu khả dụng.
* **Luồng chính (Main Flow):**
  1. Người dùng truy cập trang chủ CINEM.
  2. Hệ thống hiển thị Hero Banner với hiệu ứng kéo chuyển poster, tự động xoay tua sau 5 giây.
  3. Người dùng cuộn xem Top 10 Phim Đang Chiếu hoặc bấm vào một phim cụ thể.
  4. Hệ thống mở trang Chi tiết phim (`/movies/:id`) hiển thị thông tin chi tiết, trailer và dải phim Film Strip suất chiếu.
  5. Người dùng chọn ngày xem và khung giờ chiếu mong muốn.
  6. Hệ thống chuyển hướng người dùng đến trang Chọn ghế (`/booking/:showtimeId`).
* **Luồng thay thế (Alternative Flow):**
  - **A1 - Xem chế độ Sảnh TV Ambient:** Người dùng bấm "Sảnh Chờ TV Mode", hệ thống mở toàn màn hình Ambient hiển thị trailer phim và bảng giờ chiếu điện tử.

---

### UC-002: Xem Sơ Đồ & Giữ Chỗ Ghế Ngồi (Seat Selection & Hold)
* **Actor:** Khách vãng lai, Khách hàng thành viên.
* **Mô tả:** Khách hàng quan sát sơ đồ phòng chiếu với màn hình cong 3D, chọn các vị trí ghế (Standard, VIP, Couple) và hệ thống thực hiện khóa ghế tạm thời qua Redis trong 5 phút để chống đặt trùng (Double Booking).
* **Điều kiện tiên quyết:** Suất chiếu còn ghế trống và chưa đến giờ đóng bán vé.
* **Điều kiện hậu:** Các ghế được chọn chuyển sang trạng thái "Đang giữ chỗ" (Locked) với bộ đếm ngược TTL 5 phút.
* **Luồng chính (Main Flow):**
  1. Người dùng vào trang Chọn ghế. Hệ thống phát hiệu ứng rèm nhung 3D mở màn và hiển thị sơ đồ ghế (`SeatMatrix`).
  2. Người dùng nhấp chọn ghế mong muốn trên sơ đồ.
  3. Hệ thống kiểm tra trạng thái ghế qua Redis:
     - Nếu ghế trống: Đổi trạng thái sang màu cam (Selected), gửi lệnh khóa giữ chỗ với TTL 300 giây.
     - Cập nhật số lượng và tổng tiền tạm tính theo loại ghế (Standard: 85k, VIP: 120k, Couple: 220k).
  4. Người dùng bấm "Tiếp tục" để chuyển sang bước chọn bắp nước.
* **Luồng ngoại lệ (Exception Flow):**
  - **E1 - Ghế đã bị người khác chọn trước:** Hệ thống báo lỗi "Ghế đã được giữ chỗ bởi khách hàng khác", tự động làm mới sơ đồ ghế.
  - **E2 - Hết thời gian giữ chỗ (TTL Expired):** Bộ đếm 5 phút về 0, hệ thống hủy chọn và giải phóng ghế về trạng thái trống.

---

### UC-003: Chọn Combo Bắp Nước & Thanh Toán (Payment & F&B Combo)
* **Actor:** Khách vãng lai, Khách hàng thành viên.
* **Mô tả:** Người dùng chọn thêm các gói bắp rang, nước ngọt, sau đó thanh toán trực tuyến qua cổng Sandbox hoặc quét mã VietQR.
* **Điều kiện tiên quyết:** Đã chọn ít nhất 01 ghế ngồi hợp lệ.
* **Điều kiện hậu:** Giao dịch thành công, trừ tồn kho bắp nước, chuyển trạng thái ghế sang "Đã Bán" (Booked).
* **Luồng chính (Main Flow):**
  1. Người dùng duyệt danh mục F&B (Combo Solo, Combo Couple, Bắp phô mai, Nước ngọt).
  2. Người dùng tăng giảm số lượng combo mong muốn, hệ thống cập nhật tổng tiền thanh toán.
  3. Người dùng chọn phương thức thanh toán (Cổng VNPAY / MoMo Sandbox hoặc Mã QR).
  4. Hệ thống tạo mã đơn hàng `CNM-xxxxxx` và ghi nhận giao dịch thành công.
  5. Hệ thống sinh mã vé điện tử QR Code và lưu vào lịch sử vé.
* **Luồng ngoại lệ (Exception Flow):**
  - **E1 - Giao dịch thanh toán thất bại / Khách hủy giao dịch:** Ghế được tự động giải phóng, hủy đơn hàng.

---

### UC-004: Nhận Vé Điện Tử & Xem Lịch Sử (E-Ticket Display & History)
* **Actor:** Khách hàng thành viên (Customer).
* **Mô tả:** Khách hàng truy cập ví vé cá nhân (`/my-tickets`) để xem mã vé điện tử, thời gian chiếu, số phòng, số ghế và mã QR Code để nhân viên soát vé quét tại cửa rạp.
* **Điều kiện tiên quyết:** Khách hàng đã thanh toán thành công đơn đặt vé.
* **Điều kiện hậu:** Vé điện tử được hiển thị dạng thẻ vé rạp chiếu với răng cưa cuống vé chuẩn in ấn.
* **Luồng chính (Main Flow):**
  1. Khách hàng bấm vào mục "Vé Của Tôi" trên thanh điều hướng.
  2. Hệ thống tải danh sách vé đã đặt từ máy chủ / bộ nhớ.
  3. Hệ thống hiển thị phân loại: "Vé Sắp Chiếu" (Upcoming) và "Lịch Sử Vé Đã Xem" (Past).
  4. Khách hàng xuất trình mã QR trên vé cho nhân viên soát vé tại cửa rạp.

---

### UC-005: Đặt Vé Theo Nhóm Liền Kề (Group Booking)
* **Actor:** Khách hàng thành viên (Customer).
* **Mô tả:** Cho phép khách hàng đặt vé cho nhóm đông người (gia đình, bạn bè) với tính năng gợi ý chọn tự động 3 đến 6 ghế liền kề cùng hàng mà không bị tách rời.
* **Điều kiện tiên quyết:** Phòng chiếu còn đủ số ghế trống liền kề trong cùng một hàng.
* **Điều kiện hậu:** Toàn bộ nhóm ghế được chọn và giữ chỗ đồng thời trong cùng một giao dịch.
* **Luồng chính (Main Flow):**
  1. Tại trang chọn ghế, người dùng chọn chế độ "Đặt Vé Nhóm" và nhập số lượng vé cần đặt (VD: 4 ghế).
  2. Hệ thống quét ma trận phòng chiếu và làm nổi bật các dải ghế trống liền kề tối ưu (ở khu vực VIP/Standard trung tâm).
  3. Người dùng nhấp chọn dải ghế mong muốn; hệ thống tự động chọn toàn bộ 4 ghế cùng lúc và khóa giữ chỗ.

---

## 4. Lịch Sử Thay Đổi

| Phiên bản | Ngày | Người thực hiện | Nội dung thay đổi |
| :---: | :---: | :---: | :--- |
| **1.0** | 19/10/2026 | **Phi Hoàng Đức** (24120248) | Khởi tạo tài liệu đặc tả 5 Use Cases chuẩn RUP cho Phân hệ Khách Hàng (Customer Module) phục vụ mốc M2 (PA2). |
