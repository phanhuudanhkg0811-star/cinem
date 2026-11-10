# 🌐 API Client & HTTP Interceptors (`src/api/`)

This directory manages centralized HTTP communications between the React SPA and the Spring Boot REST API (`/api/v1/...`).

---

## 📂 Core Files to Implement:

### 1. `axiosClient.js`
* Configures base instance with `baseURL: '/api/v1'` (or `import.meta.env.VITE_API_BASE_URL`).
* **Request Interceptor:** Automatically extracts `accessToken` from storage/memory and attaches it to outgoing requests:
  ```http
  Authorization: Bearer <access_token>
  ```
* **Response Interceptor:** Intercepts `401 Unauthorized` responses. If the access token has expired, it automatically calls `/api/v1/auth/refresh` to acquire a new token pair and retries the original failed request (Silent Token Refresh). If refresh fails, it clears state and redirects the user to `/login`.

### 2. `endpoints.js`
* Exports centralized endpoint path constants to eliminate hardcoded string literals across the codebase.
