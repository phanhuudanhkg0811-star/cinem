# 🎨 UI/UX Design - Hệ Thống CINEM

Tài liệu đặc tả thiết kế giao diện người dùng (Customer Web Booking) phục vụ mốc **PA2 (Use Case Model)** và **PA3 (Architecture & Design)**.

---

## 1. Wireframes & Màn hình chính

> Các màn hình được triển khai bằng React 19 + TailwindCSS, responsive trên cả Desktop và Mobile.

### 1.1 Trang chủ & Khám phá phim (Movie Discovery)
* **Chức năng:** Hero Banner phim nổi bật, thanh lọc theo thể loại / định dạng 2D/3D/IMAX, lưới danh sách phim Đang chiếu / Sắp chiếu.
* **Component:** `src/pages/HomePage.jsx`, `src/components/MovieCard.jsx`.

### 1.2 Chi tiết phim & Tóm tắt AI (Movie Detail & Gemini AI)
* **Chức năng:** Thông tin chi tiết, trailer Youtube modal, khung **Gemini AI Review Summary (Non-Spoiler)**, chọn ngày và suất chiếu theo cụm rạp.
* **Component:** `src/pages/MovieDetailPage.jsx`, `src/components/TrailerModal.jsx`.

### 1.3 Sơ đồ chọn ghế Realtime (Redis Seat Map)
* **Chức năng:** Màn hình chiếu cong, ma trận 80 ghế (Thường, VIP, Sweetbox đôi), phân biệt ghế đã bán và ghế đang giữ chỗ, đồng hồ đếm ngược 5:00 phút TTL của Redis, thanh tính tiền realtime.
* **Component:** `src/pages/SeatSelectionPage.jsx`, `src/mock/seatGenerator.js`.

---

## 2. User Flow

Luồng người dùng hoàn chỉnh cho phân hệ đặt vé trực tuyến:

```mermaid
graph TD
    A["Trang chủ (Khám phá phim)"] --> B["Xem chi tiết phim & Tóm tắt AI"]
    B --> C["Chọn ngày & Suất chiếu"]
    C --> D["Sơ đồ ghế (Redis Lock 5 phút TTL)"]
    D --> E["Chọn ghế & Tính tổng tiền"]
    E --> F["Xác nhận thanh toán (VNPAY / Mock Fallback)"]
    F --> G["Vé điện tử QR Code (Check-in 1s)"]
```

---

## 3. Design System

Hệ thống thiết kế theo phong cách **Cinema Dark Luxury (Kính mờ Aurora Glassmorphism)**, tối ưu cho không gian rạp chiếu phim hiện đại.

### 3.1 Color Palette

| Tên màu | Mã Hex | Vai trò & Ứng dụng |
|:---|:---:|:---|
| **Primary (Rose Red)** | `#e11d48` | Nút bấm chính ("Đặt Vé", "Thanh Toán"), badge phim hot, viền hiệu ứng |
| **Secondary (Gold Amber)** | `#f59e0b` | Sao đánh giá (Rating), viền phân biệt hàng ghế VIP trung tâm |
| **Couple Pink** | `#f43f5e` | Hàng ghế đôi Sweetbox (Row H) |
| **Background Dark** | `#030712` | Nền tổng thể toàn trang (Deep Cinema Slate) |
| **Card / Surface** | `#0f172a` | Thẻ kính mờ (Glassmorphism backdrop-blur) |
| **Text Primary** | `#f8fafc` | Tiêu đề phim, tên rạp, chữ quan trọng |
| **Text Muted** | `#94a3b8` | Mô tả phim, thời lượng, phụ đề |
| **Success** | `#10b981` | Đặt vé thành công, badge ghế đã chọn, mã QR |
| **Redis Locked** | `#d97706` | Trạng thái ghế đang bị người khác giữ chỗ tạm thời (TTL 5m) |
| **Disabled / Booked** | `#334155` | Ghế đã bán (vô hiệu hóa tương tác) |

### 3.2 Typography

* **Font chữ chính:** `Plus Jakarta Sans` (Google Fonts) – Hiện đại, nét chữ tròn trịa, dễ đọc trên mọi kích thước màn hình.
* **Font bổ trợ:** `Space Grotesk` – Dành cho số ghế, đồng hồ đếm ngược và mã vé QR.

| Cấp bậc | Cỡ chữ (Size) | Độ đậm (Weight) | Ứng dụng |
|:---|:---:|:---:|:---|
| **Hero Title** | 48px – 60px | Extrabold (800) | Tiêu đề phim bom tấn trên Banner chính |
| **Heading 1** | 32px – 40px | Bold (700) | Tên phim chi tiết, tiêu đề cụm rạp |
| **Heading 2** | 20px – 24px | Bold (700) | Tiêu đề phân mục ("Lịch Chiếu", "Chọn Ghế") |
| **Body Large** | 15px – 16px | Medium (500) | Nội dung tóm tắt phim, nhận xét |
| **Body Small** | 13px – 14px | Regular (400) | Thông tin diễn viên, đạo diễn |
| **Caption / Badges**| 10px – 12px | Bold (700) | Nhãn độ tuổi (T18, T16), định dạng 2D/3D/IMAX |

---

## 4. Lịch sử thay đổi

| Phiên bản | Ngày | Người thực hiện | Mô tả |
|:---:|:---:|:---|:---|
| 1.0 | 25/09/2026 | Phan Hữu Danh | Khởi tạo cấu trúc ban đầu |
| **1.1** | **17/10/2026** | **Phí Hoàng Đức (24120248)** | Hoàn thiện đặc tả Design System, Color Palette, Typography và User Flow cho Customer Web Module (Sprint 2 - PA2) |
