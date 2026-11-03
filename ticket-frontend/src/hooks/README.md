# 🪝 Custom React Hooks (`src/hooks/`)

Nơi đóng gói các logic xử lý trạng thái và vòng đời tái sử dụng được (Custom Hooks).

---

## 📂 Các Custom Hooks cần viết:

1. `useAuth.js` (👑 Phan Hữu Danh):
   * Shortcut tiện ích để lấy dữ liệu từ `AuthContext`:
     ```javascript
     const { currentUser, isAuthenticated, logout } = useAuth();
     ```
2. `useSeatLock.js` (🚀 Phi Hoàng Đức):
   * Hook quản lý trạng thái khóa ghế và đồng hồ đếm ngược 5:00:
   * Tự động cảnh báo khi còn dưới 60 giây và tự động nhả ghế khi hết giờ.
3. `useCinemBot.js` (🤖 Đinh Sỹ Bảo):
   * Hook kết nối Server-Sent Events (SSE) hoặc gọi streaming API với Google Gemini RAG.
   * Quản lý trạng thái `messages`, `isGenerating`, `error`, và hàm `sendMessage(prompt)`.
4. `useDebounce.js` (💼 Nguyễn Văn Cường):
   * Trì hoãn việc gửi request khi người dùng đang gõ tìm kiếm phim trong thanh Search Bar để giảm tải API.
5. `useCountdown.js`:
   * Hook đếm ngược thời gian dùng cho vé, phiên thanh toán và đếm ngược giữ ghế.
