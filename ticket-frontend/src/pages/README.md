# 📄 Route Pages (`src/pages/`)

Chứa các màn hình giao diện chính (Page-level Components) gắn với từng URL của ứng dụng.

---

## 📂 Cấu trúc thư mục con & Phân chia màn hình:

```
src/pages/
├── customer/            # Màn hình khách hàng (Đức & Bảo phụ trách)
├── admin/               # Màn hình quản trị rạp (Cường & Thắng phụ trách)
├── pos/                 # Quầy thu ngân & Soát vé tại cửa (Cường & Đức phụ trách)
└── auth/                # Màn hình xác thực (Danh phụ trách)
```

---

### 1. `customer/` (Khách hàng)
* `HomePage.jsx` (Đức): Trang chủ với Hero Banner, Film Strip lịch chiếu, danh sách phim Đang Chiếu / Sắp Chiếu.
* `MovieDetailPage.jsx` (Đức): Thông tin chi tiết phim, diễn viên, trailer YouTube, và Component Tóm tắt đánh giá AI của Bảo.
* `BookingSeatPage.jsx` (Đức): Màn hình chọn ghế 2D, chọn nhóm ghế, xem bảng giá.
* `CheckoutPage.jsx` (Đức): Chọn bắp nước, áp dụng mã voucher, chọn cổng thanh toán (VNPAY, MoMo, VietQR, Mock).
* `PaymentCallbackPage.jsx` (Đức): Nhận kết quả thanh toán trả về từ Sandbox.
* `ETicketPage.jsx` (Đức): Xem vé điện tử, mã QR soát vé, nút tải file PDF.
* `BookingHistoryPage.jsx` (Đức): Xem lại lịch sử các giao dịch đặt vé của cá nhân.
* `LoyaltyMemberPage.jsx` (Bảo): Trang thông tin điểm thưởng, huy hiệu thành viên (Silver/Gold/Platinum), đổi voucher.

### 2. `admin/` (Quản trị viên & Quản lý rạp)
* `DashboardPage.jsx` (Thắng): Biểu đồ doanh thu ngày, doanh thu vé/F&B, tỷ lệ lấp đầy rạp, đề xuất AI Insights.
* `MovieManagePage.jsx` (Cường): Bảng danh sách phim, thêm/sửa phim, chọn thể loại, đổi trạng thái.
* `RoomManagePage.jsx` (Cường): Quản lý các phòng chiếu (2D/3D/IMAX), mở trình chỉnh sửa ma trận ghế.
* `ShowtimeSchedulePage.jsx` (Cường): Quản lý lịch chiếu phim, xếp lịch theo phòng, kiểm tra xung đột trùng giờ.
* `PricingRulePage.jsx` (Thắng): Cấu hình phụ thu ghế VIP/Sweetbox, giờ vàng, cuối tuần, ngày lễ.
* `UserManagePage.jsx` (Danh): Bảng quản lý tài khoản người dùng, đổi role, khóa tài khoản vi phạm.

### 3. `pos/` (Nhân viên tại rạp)
* `CounterPosPage.jsx` (Cường): Giao diện cảm ứng quầy thu ngân bán bắp nước trực tiếp và trả combo online qua `orderCode`.
* `GateCheckinPage.jsx` (Đức): Giao diện camera quét mã QR soát vé tại cửa phòng chiếu.

### 4. `auth/` (Đăng nhập / Đăng ký)
* `LoginPage.jsx` (Danh): Đăng nhập cho khách hàng và nhân viên.
* `RegisterPage.jsx` (Danh): Đăng ký tài khoản khách hàng mới.
* `ForgotPasswordPage.jsx` (Danh): Quên mật khẩu qua OTP email.
