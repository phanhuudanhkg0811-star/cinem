# 🛠️ Business API Services (`src/services/`)

Encapsulates RESTful API endpoint calls organized 1-to-1 against backend Domain-Driven Design (DDD) Bounded Contexts.

---

## 📂 Service Mapping Directory:

| Service File | Backend Bounded Context | Primary Functions |
|---|---|---|
| `authService.js` | `IdentityAccess` | `login()`, `register()`, `refreshToken()`, `logout()`, `getProfile()`, `getAllUsers()`, `updateUserRole()`, `toggleUserStatus()` |
| `catalogService.js` | `TheaterCatalog` | `getMovies()`, `getMovieDetails()`, `createMovie()`, `updateMovie()`, `getRooms()`, `saveRoomLayout()`, `getShowtimes()`, `createShowtime()` |
| `bookingService.js` | `TicketingReservation` | `getSeatMap()`, `lockSingleSeat()`, `releaseSeat()`, `lockGroupSeatsBatch()`, `initiateCheckout()`, `getETicket()`, `getBookingHistory()` |
| `paymentService.js` | `TicketingReservation` | `createPaymentUrl()`, `handleIpnCallback()`, `triggerMockPayment()` |
| `posService.js` | `PointOfSale` | `getConcessionMenu()`, `createCounterSale()`, `fulfillOnlineCombo()`, `verifyGateCheckin()` |
| `botService.js` | `CustomerEngagement` | `streamChatPrompt()`, `getAiReviewSummary()`, `submitVerifiedReview()`, `getLoyaltyAccount()`, `redeemVoucher()` |
| `revenueService.js` | `RevenueOptimization` | `getAllPricingRules()`, `savePricingRule()`, `calculateEstimatedPrice()`, `getShowtimeOptimization()`, `getRevenueMetrics()`, `exportFinancialReport()` |
