# 🎟️ Cinem - Customer Web & Admin Portal Frontend

Dự án Frontend Single-Page Application (SPA) cho nền tảng đặt vé và quản trị rạp chiếu phim **Cinem**, xây dựng trên **React 19**, **Vite 8** và **Tailwind CSS**.

---

## 🏗️ 1. Cấu trúc thư mục mã nguồn (`src/`)

```
src/
├── api/                   # HTTP client tập trung (Axios instance, JWT interceptors)
├── assets/                # Hình ảnh, icons, logo rạp
├── components/            # Reusable UI components chia theo module
│   ├── common/            # Nút, Modal, Input, Badge, Spinner dùng chung
│   ├── layout/            # Navbar, Sidebar, Footer, Layout Wrappers
│   ├── auth/              # Form đăng nhập, đăng ký, ProtectedRoute (Danh)
│   ├── booking/           # Bản đồ ghế 2D, đếm ngược 5m, vé QR (Đức)
│   ├── bot/               # Widget Chatbot CinemBot RAG (Bảo)
│   └── admin/             # Bảng dữ liệu, Trình thiết kế ghế, POS (Cường & Thắng)
├── context/               # Global state (AuthContext, BookingContext)
├── hooks/                 # Custom React hooks (useAuth, useSeatLock, useCinemBot)
├── pages/                 # Màn hình theo URL routes
│   ├── customer/          # Trang chủ, Chi tiết phim, Chọn ghế, Thanh toán, Vé (Đức)
│   ├── admin/             # Dashboard, Quản lý phim, Phòng, Lịch chiếu, Bảng giá (Cường & Thắng)
│   ├── pos/               # Quầy bán bắp nước & Quét QR soát vé tại cửa (Cường & Đức)
│   └── auth/              # Đăng nhập, Đăng ký, Quên mật khẩu (Danh)
├── routes/                # Cây định tuyến AppRoutes & phân quyền RoleGuard
├── services/              # Các hàm gọi API tương ứng 6 Bounded Contexts backend
└── utils/                 # Format tiền VNĐ, ngày giờ suất chiếu, xuất file PDF
```

---

## 📦 2. Kế hoạch Thư viện NPM cần cài đặt (NPM Packages Plan)

Dưới đây là danh sách các gói thư viện đã được tuyển chọn kỹ lưỡng, tương thích hoàn toàn với React 19 và Vite:

### A. Routing & Điều hướng
* **`react-router-dom` (^7.x / ^6.x):** Quản lý định tuyến trang SPA, route parameters (`/movies/:id`, `/booking/:showtimeId`), và chuyển trang mượt mà không tải lại web.

### B. Styling, UI & Icons
* **`tailwindcss` & `@tailwindcss/vite` (hoặc PostCSS):** Framework CSS tiện ích tiêu chuẩn cho giao diện Responsive, Dark/Light mode.
* **`lucide-react`:** Bộ icon hiện đại, nhẹ, đầy đủ biểu tượng rạp chiếu phim (vé, ghế, lịch, camera, user, popcorn...).
* **`clsx` & `tailwind-merge`:** Tiện ích ghép class động sạch đẹp cho các component dùng chung.

### C. Mạng & Gọi API
* **`axios`:** Thư viện HTTP client mạnh mẽ hỗ trợ Interceptor tự động đính kèm Bearer JWT và cơ chế Refresh Token ngầm khi token hết hạn.

### D. Xử lý Form & Validation
* **`react-hook-form`:** Quản lý state form đăng ký, đăng nhập, thêm phim với hiệu năng cao, không re-render thừa.
* **`zod`:** Kiểm tra dữ liệu đầu vào (Schema validation) chặt chẽ từ phía client.

### E. Thông báo & Trải nghiệm tương tác
* **`sonner`** (hoặc `react-hot-toast`): Hiển thị thông báo Toast góc màn hình (khóa ghế thành công, báo lỗi thẻ thanh toán, vé đã quét).
* **`framer-motion`:** Hiệu ứng chuyển động mượt mà cho Drawer chọn bắp nước, Modal popup, và ghế ngồi khi click.

### F. Thư viện Nghiệp vụ Rạp phim đặc thù:
* **`qrcode.react`:** Render mã QR code động cho vé điện tử E-ticket từ chuỗi chữ ký HMAC-SHA256 của backend.
* **`@yudiel/react-qr-scanner`** (hoặc `html5-qrcode`): Bật camera điện thoại/laptop cho nhân viên soát vé quét mã QR tại cổng kiểm soát (< 1s).
* **`jspdf` & `html2canvas`:** Xuất vé xem phim thành file PDF trực tiếp trên trình duyệt để khách tải về máy.
* **`recharts`:** Thư viện vẽ biểu đồ SVG đẹp mắt phục vụ màn hình Executive Dashboard (doanh thu ngày, tỷ lệ lấp đầy phòng).
* **`date-fns`:** Định dạng ngày giờ suất chiếu (`vi` locale), tính khoảng cách thời gian đếm ngược.

---

## 🚀 3. Hướng dẫn phát triển

```bash
# Cài đặt toàn bộ dependencies
npm install

# Khởi chạy dev server
npm run dev

# Kiểm tra linter
npm run lint

# Build production
npm run build
```
