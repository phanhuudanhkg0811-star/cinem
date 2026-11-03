# 🚦 Routing Configuration (`src/routes/`)

Quản lý toàn bộ cây định tuyến (URL routing) của React Router DOM.

---

## 📌 Người phụ trách chính:
* **👑 Phan Hữu Danh (PM & Lead):** Thiết lập cấu trúc routes, cơ chế phân quyền bảo vệ (`RoleGuard`) cho từng nhóm người dùng.

---

## 📂 Các file chính:
1. `AppRoutes.jsx`: Cây định tuyến tổng thể:
   * **Public Routes:** `/`, `/movies/:id`, `/login`, `/register`.
   * **Customer Protected Routes:** `/booking/:showtimeId`, `/checkout`, `/my-tickets/:orderCode`, `/history`, `/loyalty` (Yêu cầu đăng nhập tài khoản Khách hàng).
   * **Staff Protected Routes:** `/pos/counter`, `/pos/checkin` (Yêu cầu quyền `ROLE_STAFF` hoặc `ROLE_ADMIN`).
   * **Admin Protected Routes:** `/admin/dashboard`, `/admin/movies`, `/admin/rooms`, `/admin/showtimes`, `/admin/pricing`, `/admin/users` (Yêu cầu quyền `ROLE_ADMIN` hoặc `ROLE_CINEMA_MANAGER`).
   * **404 Page:** `NotFoundPage.jsx` khi truy cập sai đường dẫn.
