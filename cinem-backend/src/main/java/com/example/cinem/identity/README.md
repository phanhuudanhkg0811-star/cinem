# 🔐 Identity & Access Management Bounded Context (`com.example.cinem.identity`)

Covers **UC01: User Authentication & Registration** and **UC18 (RBAC): User Management**.

Roles: `ROLE_CUSTOMER`, `ROLE_STAFF`, `ROLE_ADMIN`. Statuses: `ACTIVE`, `LOCKED`, `SUSPENDED`.

---

## 📂 Subpackages & Core Classes:

* **`controller/`**:
  * `AuthController.java`: REST endpoints mapped under `/api/v1/auth`:
    * `POST /register`: Registers customer accounts with BCrypt password hashing.
    * `POST /login`: Issues Access Token (15m by default) & Refresh Token (7d by default, httpOnly cookie).
    * `POST /google`: Google sign-in.
    * `POST /refresh`: Rotates the refresh token and issues a new Access Token.
    * `POST /logout`: Revokes the presented refresh token and clears the cookie.
    * `GET /me`, `PUT /me`: Read / update the authenticated user's profile.
  * `UserManagementController.java`: mapped under `/api/v1/admin/users` (**ADMIN only**):
    * `GET /?role=&status=&keyword=&page=1&limit=20`: Paged `AdminUserDTO` list (`id, email, fullName, phoneNumber, role, status, authProvider, createdAt`). `keyword` is a case-insensitive contains match on email / fullName / phoneNumber. Sorted newest first. `limit` is clamped to 1..100.
    * `PUT /{id}/role` body `{ "role": "ROLE_CUSTOMER|ROLE_STAFF|ROLE_ADMIN" }`: Changes a user's role.
    * `PUT /{id}/status` body `{ "status": "ACTIVE|LOCKED" }`: Locks or unlocks an account.
* **`service/`** & **`service/impl/`**:
  * `AuthenticationService.java`, `GoogleAuthService.java`: Credential verification and token issuance.
  * `UserAccountService.java`: `listUsers`, `changeRole`, `changeStatus` (see rules below).
* **`repository/`**:
  * `UserRepository.java`, `RefreshTokenRepository.java` (token rotation tracking, `revokeAllUserTokens`).
* **`entity/`**: `User` (`users`), `RefreshToken` (`refresh_tokens`), `Role`, `UserStatus`, `AuthProvider`, `Gender`.
* **`dto/`** (Java 21 Records): `RegisterRequest`, `LoginRequest`, `RefreshTokenRequest`, `LogoutRequest`, `GoogleLoginRequest`, `UpdateProfileRequest`, `AuthResponse`, `JwtTokenPair`, `UserProfileResponse`, `AdminUserDTO`, `ChangeRoleRequest`, `ChangeStatusRequest`.

Audit rows are written through `common/audit/AuditLogWriter` into `audit_logs`.

---

## 🛡️ User management rules

* An admin cannot change their own role or status (400).
* The last `ACTIVE` admin cannot be demoted or locked (409).
* `SUSPENDED` cannot be set via the API; only `ACTIVE` / `LOCKED` (400).
* Setting the same value is a no-op (no token revocation, no audit row).
* On an actual change, all of the target's refresh tokens are revoked (`RefreshTokenRepository.revokeAllUserTokens`) and an `audit_logs` row is written: action `USER_ROLE_CHANGED` (summary `role OLD->NEW`) or `USER_STATUS_CHANGED` (summary `status OLD->NEW`).
* There is no token blacklist. A locked user is rejected on the next request because `JwtAuthenticationFilter` reloads the user from the database on every request; an already-issued access token therefore stops working immediately, and refresh is blocked by the revocation.
