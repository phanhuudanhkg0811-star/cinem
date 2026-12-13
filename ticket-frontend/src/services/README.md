# Frontend domain services (`src/services`)

Service modules keep endpoint paths and response mapping out of page
components. `httpClient` unwraps the backend `ApiResponse<T>` envelope for the
admin/operational services; `apiClient` is used by the auth/customer flows that
need the shared refresh-cookie behavior.

| Module | Scope | Current responsibilities |
| --- | --- | --- |
| `authService.js`, `adminSession.js` | Identity | Customer auth/profile and admin login/session |
| `adminUserService.js` | Identity | Admin user list, role, and status changes |
| `catalogService.js` | Catalog | Movies, genres, rooms, matrices, showtimes, cancel/status operations |
| `ticketingService.js`, `ticketService.js` | Ticketing | Seat map/locks, booking checkout/history, ticket detail |
| `paymentService.js` | Ticketing | Payment URL, callback verification, mock completion |
| `fnbService.js`, `staffFnbService.js` | POS | Customer orders and staff lookup/fulfillment |
| `botService.js`, `reviewService.js`, `loyaltyService.js` | Engagement | CinemBot, reviews/AI summary, membership and rewards |
| `analyticsService.js`, `pricingService.js`, `promotionService.js` | Revenue | Dashboard, pricing rules, promotions and landing promotions |
| `landingService.js` | Landing | Public/admin landing content |
| `showtimeOptimizationService.js` | Revenue / UC17 | Proposal, apply, heatmap, and model-status calls |
| `mockData.js`, `showtimeOptimizationMock.js` | Test/demo support | Explicit local data and deterministic UC17 mock only |

## UC17 boundary

`showtimeOptimizationService.js` calls
`/v1/admin/ai/schedule-optimization` by default. Setting
`VITE_MOCK_UC17=true` switches only those four operations to the in-memory
`showtimeOptimizationMock.js`. The mock is for isolated UI tests and cannot
demonstrate backend validation, UC14 transactionality, or PostgreSQL
persistence. Use `VITE_MOCK_UC17=false` for integration and acceptance work.
