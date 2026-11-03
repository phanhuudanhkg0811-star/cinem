# 🌐 API Client & HTTP Interceptors (`src/api/`)

Thư mục này quản lý kết nối HTTP tập trung giữa React SPA và Spring Boot REST API (`/api/v1/...`).

---

## 📌 Người phụ trách chính:
* **👑 Phan Hữu Danh (PM & Lead):** Thiết lập Axios instance gốc, xử lý tự động gắn JWT Access Token và cơ chế Refresh Token khi gặp lỗi `401 Unauthorized`.

---

## 📂 Các file cần tạo trong thư mục này:
1. `axiosClient.js`: 
   * Cấu hình `baseURL: '/api/v1'` (hoặc `import.meta.env.VITE_API_BASE_URL`).
   * **Request Interceptor:** Tự động lấy `accessToken` từ `localStorage`/Memory để gắn vào header:
     ```http
     Authorization: Bearer <access_token>
     ```
   * **Response Interceptor:** Bắt mã lỗi `401 Unauthorized`. Nếu token hết hạn, tự động gọi `/api/v1/auth/refresh` lấy token mới rồi thử lại request cũ (Silent Refresh). Nếu refresh thất bại, chuyển hướng về `/login`.
2. `endpoints.js`: Lưu trữ toàn bộ URL endpoints dạng hằng số, tránh hardcode chuỗi rải rác.
