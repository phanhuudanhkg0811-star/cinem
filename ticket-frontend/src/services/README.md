# 🛠️ Business API Services (`src/services/`)

Đóng gói các hàm gọi API REST theo từng phân hệ nghiệp vụ (tương ứng với 6 Bounded Contexts của Backend Spring Boot).

---

## 📂 Các Service chính & Phân chia trách nhiệm:

| Service File | Phân hệ Backend | Người phụ trách | Các hàm chính |
|---|---|---|---|
| `authService.js` | `IdentityAccess` | **👑 Phan Hữu Danh** | `login()`, `register()`, `refreshToken()`, `logout()`, `getProfile()`, `getUsers()`, `updateUserRole()` |
| `bookingService.js` | `TicketingReservation` | **🚀 Phi Hoàng Đức** | `getSeatMap()`, `lockSeat()`, `releaseSeat()`, `batchLockSeats()`, `checkout()`, `getETicket()` |
| `paymentService.js` | `TicketingReservation` | **🚀 Phi Hoàng Đức** | `createPaymentUrl()`, `confirmMockPayment()`, `verifyTransaction()` |
| `catalogService.js` | `TheaterCatalog` | **💼 Nguyễn Văn Cường** | `getMovies()`, `getMovieDetails()`, `createMovie()`, `getRooms()`, `saveRoomLayout()`, `getShowtimes()`, `createShowtime()` |
| `posService.js` | `PointOfSale` | **💼 Nguyễn Văn Cường** | `getFnbMenu()`, `createCounterSale()`, `fulfillOnlineCombo()`, `verifyGateCheckin()` |
| `botService.js` | `CustomerEngagement` | **🤖 Đinh Sỹ Bảo** | `sendChatPrompt()`, `getAiReviewSummary()`, `submitReview()`, `getLoyaltyAccount()` |
| `revenueService.js` | `RevenueOptimization` | **📈 Đỗ Đức Duy Thắng** | `getPricingRules()`, `calculatePrice()`, `getShowtimeOptimization()`, `getDashboardMetrics()`, `exportReport()` |
