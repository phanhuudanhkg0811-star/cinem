# 🎬 Cinem - Spring Boot Backend REST API

Core enterprise RESTful backend service for the **Cinem** ticket booking and theater management system. Built with **Spring Boot 4.1.1**, **Java 21**, **Spring Security 6**, **Spring Data JPA**, **PostgreSQL (Supabase)**, **Redis**, and **Google Gemini API**.

---

## 🏗️ 1. Architecture & Package Structure

The backend follows a **Modular Monolith** pattern organized around **Domain-Driven Design (DDD) Bounded Contexts**. Each bounded context package isolates its own `controller`, `service`, `repository`, `entity`, and `dto` layers:

```
src/main/java/com/example/cinem/
├── common/                  # Cross-cutting foundational modules
│   ├── config/              # SecurityConfig, CorsConfig, RedisConfig, JpaAuditingConfig
│   ├── exception/           # GlobalExceptionHandler (@RestControllerAdvice), custom exceptions
│   ├── security/            # JwtTokenProvider, JwtAuthenticationFilter, UserDetails
│   ├── response/            # Standard ApiResponse<T>, PageResponse<T>, ErrorResponse
│   └── util/                # HMAC-SHA256 signature, DateUtils, PasswordUtils
│
├── identity/                # 4.1 IdentityAccess Bounded Context (UC01, UC18 RBAC)
│   ├── controller/          # AuthController, UserManagementController
│   ├── dto/                 # RegisterRequest, LoginRequest, AuthResponseDTO, JwtTokenPairDTO
│   ├── entity/              # User, RefreshToken, AuditLog
│   ├── repository/          # UserRepository, RefreshTokenRepository, AuditLogRepository
│   └── service/             # AuthenticationService, UserAccountService
│
├── catalog/                 # 4.2 TheaterCatalog Bounded Context (UC02, UC11, UC12, UC14)
│   ├── controller/          # MovieCatalogController, ScreeningRoomController, ShowtimeSchedulingController
│   ├── dto/                 # MovieSummaryDTO, CreateMovieRequest, RoomMatrixDTO, ShowtimeDTO
│   ├── entity/              # Movie, Genre, ScreeningRoom, PhysicalSeat, Showtime
│   ├── repository/          # MovieRepository, ScreeningRoomRepository, PhysicalSeatRepository, ShowtimeRepository
│   └── service/             # MovieCatalogService, ScreeningRoomService, ShowtimeSchedulingService
│
├── ticketing/               # 4.3 TicketingReservation Bounded Context (UC03, UC04, UC05, UC08, UC15)
│   ├── controller/          # SeatReservationController, BookingCheckoutController, ETicketCheckinController
│   ├── dto/                 # SeatLockRequest, CheckoutRequest, ETicketPayloadDTO, CheckinResultDTO
│   ├── entity/              # BookingOrder, Ticket, PaymentTransaction
│   ├── repository/          # BookingOrderRepository, TicketRepository, PaymentTransactionRepository
│   └── service/             # RedisSeatLockService, ContiguousSeatAllocator, BookingPaymentService, TicketCheckinService
│
├── pos/                     # 4.4 PointOfSale Bounded Context (UC16)
│   ├── controller/          # FnbPosController
│   ├── dto/                 # FnbItemDTO, PosOrderRequest, PosOrderResponseDTO
│   ├── entity/              # FnbItem, FnbOrder, FnbOrderLine
│   ├── repository/          # FnbItemRepository, FnbOrderRepository, FnbOrderLineRepository
│   └── service/             # FnbPosService, InventoryService
│
├── engagement/              # 4.5 CustomerEngagement Bounded Context (UC06, UC07, UC09, UC10)
│   ├── controller/          # CinemBotChatController, MovieReviewController, LoyaltyPointController
│   ├── dto/                 # ChatPromptRequest, BotAnswerDTO, ReviewRequest, LoyaltyAccountDTO
│   ├── entity/              # KnowledgeDocument, KnowledgeEmbedding, ChatSession, ChatMessage, MovieReview, LoyaltyAccount
│   ├── repository/          # KnowledgeDocumentRepository, KnowledgeEmbeddingRepository, ReviewRepository, LoyaltyRepository
│   └── service/             # CinemBotRagService, GeminiClientService, MovieReviewService, LoyaltyPointService
│
└── revenue/                 # 4.6 RevenueOptimization Bounded Context (UC13, UC17, UC18, UC19)
    ├── controller/          # PricingRuleController, ShowtimeOptimizationController, AnalyticsDashboardController
    ├── dto/                 # Pricing, dashboard, promotion, heatmap, model, and schedule-proposal DTOs
    ├── entity/              # PricingRule, RevenueReport
    ├── repository/          # PricingRuleRepository, RevenueReportRepository
    └── service/             # PricingCalculationService, AIShowtimeOptimizerService, RevenueAnalyticsService, PromotionService
```

UC17 crosses this bounded context with the read-only FastAPI service in `ML/serving/`.
The backend calls it through `UC17_BASE_URL`, owns `ROLE_ADMIN` authorization and
the transactional UC14 Apply operation, and optionally calls Gemini only for the
proposal `explanation` field. The forecast service never writes showtimes.

---

## 📏 2. Backend Coding Standards

1. **Layered Decoupling:**
   * **Controllers:** Only handle HTTP request/response mappings under `/api/v1/...`. Always validate payloads using `jakarta.validation.constraints` (`@Valid`). Never inject repositories directly into controllers.
   * **DTOs:** Always use **Java 21 Records** for request and response DTOs. Never expose raw JPA entities directly to API responses.
   * **Services:** Contain transactional business logic boundaries (`@Transactional`). Use interface and implementation pattern (`XService` & `XServiceImpl`) where multi-implementation is expected.
   * **Repositories:** Spring Data JPA interfaces extending `JpaRepository`. Use custom JPQL or native queries with indexing for performance-critical lookups.
   * **Entities:** Map 1-to-1 to PostgreSQL Supabase tables. Use Lombok annotations (`@Getter`, `@Setter`, `@NoArgsConstructor`, `@AllArgsConstructor`, `@Builder`) to eliminate boilerplate.
2. **Security & Authorization:**
   * Stateless JWT Bearer token authentication via `JwtAuthenticationFilter`.
   * Enforce method-level access control on sensitive endpoints with `@PreAuthorize("hasRole('ROLE_...')")`.
3. **Error Handling:**
   * Centralized exception interception via `GlobalExceptionHandler` (`@RestControllerAdvice`).
   * Never leak raw stack traces or internal database errors to client responses.

---

## 🚀 3. Build & Run Instructions

```bash
# Compile backend and verify unit test compilation
./mvnw compile test-compile

# Run application locally with the development profile (Port 8080)
./mvnw spring-boot:run -Dspring-boot.run.profiles=dev

# Package executable JAR for deployment
./mvnw clean package -DskipTests
```

