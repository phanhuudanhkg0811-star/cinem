# 🔐 Identity & Access Management Bounded Context (`com.example.cinem.identity`)

Covers **UC01: User Authentication & Registration** and **UC18 (RBAC): User Management**.

---

## 📂 Subpackages & Core Classes:

* **`controller/`**:
  * `AuthController.java`: REST endpoints mapped under `/api/v1/auth`:
    * `POST /register`: Registers customer accounts with BCrypt password hashing.
    * `POST /login`: Issues short-lived Access Token (15m) & Refresh Token (7d).
    * `POST /refresh`: Rotates expired Access Tokens.
    * `POST /logout`: Adds current token to Redis blacklist.
    * `GET /me`: Returns authenticated user profile.
  * `UserManagementController.java`: Mapped under `/api/v1/admin/users`:
    * `GET /`: Paginated list of users with role tags.
    * `PATCH /{id}/role`: Updates user role (`CUSTOMER`, `STAFF`, `ADMIN`).
    * `PATCH /{id}/status`: Locks or suspends user accounts.
* **`service/`** & **`service/impl/`**:
  * `AuthenticationService.java`: User credential verification and token pair issuance.
  * `UserAccountService.java`: User profile management, role assignment, and session eviction.
* **`repository/`**:
  * `UserRepository.java`: `findByEmail(email)`, `existsByEmail(email)`.
  * `RefreshTokenRepository.java`: Token rotation tracking.
* **`entity/`**:
  * `User.java`: PostgreSQL table `users`.
  * `RefreshToken.java`: PostgreSQL table `refresh_tokens`.
  * `AuditLog.java`: PostgreSQL table `audit_logs` (immutable event log).
* **`dto/`** (Java 21 Records):
  * `RegisterRequest.java`, `LoginRequest.java`, `RefreshTokenRequest.java`.
  * `AuthResponseDTO.java`, `JwtTokenPairDTO.java`, `UserProfileDTO.java`.

