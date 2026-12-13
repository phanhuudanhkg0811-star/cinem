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
| `fnbService.js` | `PointOfSale` | Customer F&B catalog and booking-order operations |
| `staffFnbService.js` | `PointOfSale` | Staff F&B lookup, fulfillment, and handover history |
| `botService.js` | `CustomerEngagement` | `askCinemBot()` |
| `reviewService.js` | `CustomerEngagement` | Reviews, eligibility, and `getAiReviewSummary()` |
| `loyaltyService.js` | `CustomerEngagement` | Loyalty profile and reward redemption |
| `showtimeOptimizationService.js` | `RevenueOptimization` (UC17) | `getScheduleProposal()`, `applySchedule()`, `getHeatmap()`, `getModelInfo()` |

UC17 uses the real backend by default. Setting `VITE_MOCK_UC17=true` routes
these four calls to `showtimeOptimizationMock.js` for isolated UI tests only;
the mock keeps state in frontend memory and is not evidence of PostgreSQL
persistence. Production-mode integration and persistence checks use
`VITE_MOCK_UC17=false`.
