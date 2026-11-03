# 📦 State Management & React Contexts (`src/context/`)

Quản lý trạng thái toàn cục (Global State) của ứng dụng bằng React Context API.

---

## 📂 Các Context chính:

### 1. `AuthContext.jsx` (👑 Phan Hữu Danh)
* **Quản lý state:** `currentUser` (id, email, fullName, role), `isAuthenticated`, `isLoading`, `accessToken`.
* **Actions cung cấp:**
  * `login(email, password)`: Gọi API, lưu token, cập nhật state user.
  * `register(data)`: Đăng ký thành viên mới.
  * `logout()`: Thu hồi token trên server, xóa localStorage, reset state.
  * `checkAuthStatus()`: Khôi phục phiên đăng nhập khi F5 trang.

### 2. `BookingContext.jsx` (🚀 Phi Hoàng Đức)
* **Quản lý state:**
  * `selectedMovie`, `selectedShowtime`.
  * `selectedSeats`: Danh sách các ghế đang chọn (tối đa 8 ghế).
  * `selectedFnbItems`: Danh sách bắp nước chọn thêm.
  * `lockSessionId`: Mã phiên giữ ghế trên Redis.
  * `lockExpiresAt`: Thời điểm hết hạn 5 phút giữ ghế.
* **Actions cung cấp:**
  * `toggleSeat(seat)`: Gọi API lock/unlock ghế.
  * `clearSeats()`: Nhả toàn bộ ghế khi thoát trang.
  * `calculateTotal()`: Tính tổng tiền ghế + bắp nước - voucher giảm giá.

### 3. `ToastContext.jsx` hoặc tích hợp thư viện Sonner
* Cung cấp hàm hiển thị thông báo `toast.success()`, `toast.error()`, `toast.warning()`.
