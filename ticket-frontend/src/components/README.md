# 🧩 Components Directory (`src/components/`)

Thư mục chứa các thành phần giao diện tái sử dụng (Reusable Components), được phân chia theo module nghiệp vụ tương ứng với 5 thành viên nhóm.

---

## 📂 Cấu trúc thư mục con & Phân chia trách nhiệm:

```
src/components/
├── common/              # UI dùng chung cho toàn dự án
├── layout/              # Khung giao diện (Layout wrappers)
├── auth/                # Giao diện xác thực & Phân quyền (Danh phụ trách)
├── booking/             # Bản đồ ghế, đếm ngược, vé QR (Đức phụ trách)
├── bot/                 # Widget Chatbot CinemBot RAG (Bảo phụ trách)
├── pos/                 # Quầy thu ngân F&B & Quét mã QR (Cường phụ trách)
└── admin/               # Bảng dữ liệu, Form quản trị (Cường & Thắng phụ trách)
```

---

### 1. `common/` (Dùng chung cho cả nhóm)
* `Button.jsx`, `Modal.jsx`, `Input.jsx`, `Badge.jsx`, `Spinner.jsx`, `Toast.jsx`, `EmptyState.jsx`.
* **Quy chuẩn:** Viết component thuần chức năng, nhận `props`, linh hoạt với Tailwind CSS, không gắn cứng logic gọi API.

### 2. `layout/`
* `CustomerNavbar.jsx`, `CustomerFooter.jsx`, `CustomerLayout.jsx` (Dành cho khách hàng).
* `AdminSidebar.jsx`, `AdminHeader.jsx`, `AdminLayout.jsx` (Dành cho Quản trị viên & Nhân viên).

### 3. `auth/` (👑 Phan Hữu Danh)
* `LoginForm.jsx`: Form đăng nhập email/mật khẩu.
* `RegisterForm.jsx`: Form đăng ký thành viên.
* `ProtectedRoute.jsx`: Component bọc bảo vệ route, kiểm tra đăng nhập.
* `RoleGuard.jsx`: Kiểm tra vai trò người dùng (`CUSTOMER`, `STAFF`, `ADMIN`) trước khi cho render trang.

### 4. `booking/` (🚀 Phi Hoàng Đức)
* `SeatMap2D.jsx`: Bản đồ ghế cong hiển thị trạng thái `AVAILABLE`, `HELD`, `BOOKED`.
* `SeatItem.jsx`: Từng ô ghế (Standard, VIP, Sweetbox) tương tác click chọn.
* `LockCountdownTimer.jsx`: Đồng hồ đếm ngược 5:00 giữ ghế.
* `TicketPassCard.jsx`: Thẻ vé điện tử hiển thị mã QR động ký số HMAC-SHA256.
* `GroupSeatSelector.jsx`: Nút chọn nhanh nhóm 3–6 ghế liền kề.

### 5. `bot/` (🤖 Đinh Sỹ Bảo)
* `CinemBotWidget.jsx`: Nút bóng chat nổi góc dưới màn hình.
* `ChatBubble.jsx`: Bong bóng tin nhắn người dùng và bot (hỗ trợ markdown/typing animation).
* `ChatInput.jsx`: Ô nhập tin nhắn hỗ trợ câu hỏi gợi ý nhanh (Quick Prompts).

### 6. `admin/` & `pos/` (💼 Nguyễn Văn Cường & 📈 Đỗ Đức Duy Thắng)
* `RoomSeatGridEditor.jsx`: Trình thiết kế ma trận ghế phòng chiếu kéo thả/click chọn loại ghế.
* `ShowtimeCalendarGrid.jsx`: Lịch biểu các suất chiếu trong tuần.
* `PosConcessionCard.jsx`: Thẻ bắp nước chọn nhanh cho màn hình cảm ứng POS.
* `CameraQrScannerModal.jsx`: Modal mở camera quét mã vé check-in tại cửa.
* `RevenueChart.jsx`: Biểu đồ Recharts thống kê doanh thu vé và F&B (Thắng).
