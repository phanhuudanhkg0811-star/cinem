# Cinem Spring Boot backend

This module is the Java 21/Spring Boot 4.1.1 modular monolith. It exposes the
REST API under the application context path `/api`, so a controller mapped to
`/v1/movies` is reached at `/api/v1/movies`.

## Module boundaries

```
src/main/java/com/example/cinem/
├── common/       # Security, configuration, response, exceptions, utilities
├── identity/     # UC01 auth and UC18 user/RBAC management
├── catalog/      # UC02, UC11, UC12, UC14 movies, rooms, showtimes
├── ticketing/    # UC03, UC04, UC05, UC08, UC15 seats, booking, payments, check-in
├── pos/          # UC16 customer F&B and staff handover
├── engagement/   # UC06, UC07, UC09, UC10 bot, reviews, loyalty
├── revenue/      # UC13, UC17, UC18, UC19 pricing, optimization, analytics, promotions
├── bot/          # Supporting bot integration types
├── landing/      # Landing-page content support
└── notification/ # Notification support
```

Each domain keeps its controllers, DTOs, services, repositories, and entities
inside its bounded-context package. Controllers return DTOs wrapped in
`common.response.ApiResponse<T>` and do not expose JPA entities directly.

## UC17 boundary

The revenue module owns the public UC17 contract at
`/api/v1/admin/ai/schedule-optimization` and the transactional UC14 Apply flow.
It calls the read-only FastAPI service in `../ML/serving/` through
`UC17_BASE_URL`. The Python service reads PostgreSQL, predicts demand, and
builds a proposal; it never writes showtimes. Gemini is optional and only
enriches the proposal's `explanation` field.

## Development commands

```bash
./mvnw compile test-compile
./mvnw spring-boot:run -Dspring-boot.run.profiles=dev
./mvnw test
./mvnw clean package -DskipTests
```

Use Java 21. The local development profile expects PostgreSQL and Redis from
`make dev-db`; the full Docker workflow is documented in the repository root
[`README.md`](../README.md).

## API and security conventions

- Use Java 21 records for request/response DTOs and `@Valid` for request
  validation.
- Use stateless JWT authentication with `ROLE_CUSTOMER`, `ROLE_STAFF`, and
  `ROLE_ADMIN`.
- Keep transactional business rules in services; use repositories only from
  the service layer.
- Use `GlobalExceptionHandler` for stable error responses and do not expose
  stack traces.
