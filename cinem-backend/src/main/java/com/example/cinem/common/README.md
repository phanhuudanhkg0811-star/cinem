# 🛠️ Common Infrastructure & Cross-Cutting Module (`com.example.cinem.common`)

This package manages foundational, reusable infrastructure shared across all domain bounded contexts.

---

## 📂 Subpackages:

* **`config/`**: Global configuration classes:
  * `SecurityConfig.java`: Spring Security filter chain, stateless session, CORS setup.
  * `CorsConfig.java`: Cross-Origin Resource Sharing policy for React SPA (Port 5173).
  * `RedisConfig.java`: Jedis/Lettuce connection factory, `RedisTemplate<String, Object>` serializer.
  * `JpaAuditingConfig.java`: Enables `@EnableJpaAuditing` for automatic `createdAt` / `updatedAt`.
* **`security/`**: Stateless JWT security components:
  * `JwtTokenProvider.java`: Generates, parses, and cryptographically verifies HMAC-SHA256 tokens.
  * `JwtAuthenticationFilter.java`: OncePerRequestFilter extracting Bearer tokens from HTTP requests.
  * `CustomUserDetailsService.java`: Loads user principal details for Spring Security context.
* **`exception/`**: Centralized error management:
  * `GlobalExceptionHandler.java`: `@RestControllerAdvice` translating exceptions into standard JSON errors.
  * `ResourceNotFoundException.java` (404), `ConflictException.java` (409), `UnauthorizedException.java` (401), `BadRequestException.java` (400).
* **`response/`**: Standardized API response envelopes:
  * `ApiResponse<T>`: Generic response wrapper `{ status, message, data, timestamp }`.
  * `PageResponse<T>`: Standard pagination wrapper for listing endpoints.
  * `ErrorResponse`: Structured error payload `{ timestamp, status, error, message, path }`.
* **`util/`**: Pure static utility classes:
  * `HmacUtils.java`: Cryptographic HMAC-SHA256 signature generator for QR e-tickets.
  * `DateUtils.java`: Standard ISO-8601 and zone conversions.
