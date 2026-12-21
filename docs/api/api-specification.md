# 🔌 REST API Specification

This document defines the RESTful application programming interface for the **Cinem** platform.

---

## 1. General Configuration

### 1.1 Base URLs

| Environment | Base URL | Notes |
|---|---|---|
| **Development** | `http://localhost:8080/api/v1` | Local development profile |
| **Docker Compose** | `http://backend:8080/api/v1` | Internal container network |
| **Production** | `https://cinem.example.com/api/v1` | Cloud production deployment |

### 1.2 Common Headers

All authenticated requests must supply the standard `Authorization` Bearer token:

```http
Authorization: Bearer <jwt_access_token>
Content-Type: application/json
Accept: application/json
```

### 1.3 Standard Error Response

```json
{
  "timestamp": "2026-10-30T10:15:30Z",
  "status": 400,
  "error": "Bad Request",
  "message": "Field 'email' must be a well-formed email address",
  "path": "/api/v1/auth/register"
}
```

---

## 2. API Endpoint Directory

### 2.1 🔐 Authentication & Accounts (`/auth`)

| Method | Endpoint | Description | Role / Auth |
|---|---|---|---|
| `POST` | `/auth/register` | Register new customer account | Public |
| `POST` | `/auth/login` | Authenticate credentials and issue JWT | Public |
| `POST` | `/auth/refresh` | Refresh expired access token | Authenticated |
| `GET` | `/auth/me` | Fetch authenticated user profile | Authenticated |

### 2.2 🎬 Movie Catalog (`/movies`)

| Method | Endpoint | Description | Role / Auth |
|---|---|---|---|
| `GET` | `/movies?status&query&genreId&format&page&limit` | Search active movies. `query` ignores accents and tolerates typos. `limit` is 1 to 50 | Public |
| `GET` | `/movies/recommended?limit` | Top now-showing movies by rating, then newest | Public |
| `GET` | `/movies/{id}` | Movie detail. Archived movies return 404 | Public |
| `GET` | `/movies/genres` | List genres with movie counts | Public |
| `GET` | `/movies/manage?status&query&genreId&format&page&limit` | Search all movies, including archived | `ROLE_STAFF`, `ROLE_ADMIN` |
| `POST` | `/movies` | Create a movie. Same title and release date returns 409 | `ROLE_STAFF`, `ROLE_ADMIN` |
| `PUT` | `/movies/{id}?confirmDurationChange` | Update a movie. Changing the duration of a movie with upcoming showtimes returns 409 until confirmed | `ROLE_STAFF`, `ROLE_ADMIN` |
| `PATCH` | `/movies/status` | Change status of several movies, all or nothing. Allowed: `COMING_SOON` to `NOW_SHOWING` | `ROLE_STAFF`, `ROLE_ADMIN` |
| `DELETE` | `/movies/{id}` | Soft-archive a movie. Upcoming showtimes return 409 | `ROLE_STAFF`, `ROLE_ADMIN` |
| `POST` | `/movies/genres` | Create a genre | `ROLE_STAFF`, `ROLE_ADMIN` |
| `PUT` | `/movies/genres/{id}` | Rename a genre | `ROLE_STAFF`, `ROLE_ADMIN` |
| `DELETE` | `/movies/genres/{id}` | Delete a genre. A genre in use returns 409 | `ROLE_STAFF`, `ROLE_ADMIN` |

### 2.3 🎟️ Showtimes & Rooms (`/showtimes`, `/rooms`)

| Method | Endpoint | Description | Role / Auth |
|---|---|---|---|
| `GET` | `/showtimes?movieId&date` | Upcoming showtimes of a movie on a day (`Asia/Ho_Chi_Minh`) | Public |
| `GET` | `/showtimes/{id}/seats` | Get seat map and live seat statuses | Public |
| `GET` | `/showtimes/schedule?date` | All showtimes starting on a day, including cancelled | `ROLE_STAFF`, `ROLE_ADMIN` |
| `POST` | `/showtimes` | Schedule a showtime. A room conflict returns 409 with the earliest free time | `ROLE_STAFF`, `ROLE_ADMIN` |
| `PATCH` | `/showtimes/{id}/cancel` | Cancel a showtime with no tickets that has not started | `ROLE_STAFF`, `ROLE_ADMIN` |
| `GET` | `/rooms` | List rooms | Public |
| `GET` | `/rooms/{id}/matrix` | Room seat grid with stable seat ids, for layout editing and customer seat maps | Public |
| `POST` | `/rooms` | Create a room and its seats | `ROLE_STAFF`, `ROLE_ADMIN` |
| `PUT` | `/rooms/{id}` | Update room name and type | `ROLE_STAFF`, `ROLE_ADMIN` |
| `PUT` | `/rooms/{id}/layout` | Change seat types | `ROLE_STAFF`, `ROLE_ADMIN` |
| `PATCH` | `/rooms/{id}/status` | Set `ACTIVE` or `MAINTENANCE` | `ROLE_STAFF`, `ROLE_ADMIN` |

### 2.4 💺 Real-time Seat Locking & Booking (`/bookings`)

| Method | Endpoint | Description | Role / Auth |
|---|---|---|---|
| `POST` | `/bookings/seats/lock` | Acquire atomic Redis seat lock (5m TTL) | Public / Customer |
| `DELETE` | `/bookings/seats/lock` | Release acquired temporary seat lock | Public / Customer |
| `POST` | `/bookings/seats/batch-lock`| Acquire atomic cluster of seats (Group Booking) | Public / Customer |
| `POST` | `/bookings/checkout` | Create order invoice and initialize payment | Public / Customer |
| `GET` | `/bookings/{orderCode}` | Retrieve booking status & QR ticket details | Authenticated / Owner |
| `GET` | `/bookings/me` | List customer booking history | `CUSTOMER` |

### 2.5 💳 Payment & Webhooks (`/payments`)

| Method | Endpoint | Description | Role / Auth |
|---|---|---|---|
| `POST` | `/payments/create-url` | Generate signed payment gateway URL | Authenticated |
| `POST` | `/payments/ipn` | Instant Payment Notification (Gateway webhook) | Gateway / Public |
| `POST` | `/payments/mock-confirm` | Trigger mock payment confirmation (evaluation) | Public / Dev |

### 2.6 🎫 Check-in & Gate Access (`/tickets`)

| Method | Endpoint | Description | Role / Auth |
|---|---|---|---|
| `POST` | `/tickets/checkin` | Validate and consume QR ticket via camera scan | `ROLE_STAFF`, `ROLE_ADMIN` |
| `POST` | `/tickets/manual-checkin` | Verify alphanumeric ticket code manually | `ROLE_STAFF`, `ROLE_ADMIN` |

### 2.7 🍿 Concessions & POS (`/fnb`)

| Method | Endpoint | Description | Role / Auth |
|---|---|---|---|
| `GET` | `/fnb/items` | List available F&B combos and items | Public |
| `POST` | `/fnb/pos/order` | Place counter sale order with stock deduction | `ROLE_STAFF`, `ROLE_ADMIN` |
| `POST` | `/staff/fnb/lookup` | Look up an F&B order by ticket QR, ticket code (`TCK-`), booking order code (`CNM-`) or F&B receipt code (`FNB-`); read-only | `ROLE_STAFF`, `ROLE_ADMIN` |
| `POST` | `/staff/fnb/orders/{receiptCode}/fulfill` | Confirm handover of a pre-ordered or standalone F&B order (409 if already handed over) | `ROLE_STAFF`, `ROLE_ADMIN` |
| `GET` | `/staff/fnb/orders` | Handover history: filter by `status`, `from`, `to`, `q`; paged (`page`, `limit`) | `ROLE_STAFF`, `ROLE_ADMIN` |

### 2.8 🤖 AI Services (`/ai`)

| Method | Endpoint | Description | Role / Auth |
|---|---|---|---|
| `POST` | `/ai/chat` | Natural language queries to CinemBot (RAG) | Public |
| `GET` | `/ai/reviews/{movieId}/summary` | Retrieve cached or generate-on-demand AI review summary | Public |
| `POST` | `/admin/ai/schedule-optimization/propose` | Propose a deterministic CP-SAT showtime schedule for a week (`weekStart` = Monday, current week or later); Greedy is a fallback only | `ROLE_ADMIN` |
| `POST` | `/admin/ai/schedule-optimization/apply` | Create the approved showtimes in one transaction (1–200 items, all or nothing) | `ROLE_ADMIN` |
| `GET` | `/admin/ai/schedule-optimization/heatmap` | Historical average occupancy by weekday × time slot (`days` 7–120, default 28) | `ROLE_ADMIN` |
| `GET` | `/admin/ai/schedule-optimization/model` | Demand model status, version and test MAE | `ROLE_ADMIN` |

### 2.9 📊 Executive Dashboard & RBAC (`/admin`)

| Method | Endpoint | Description | Role / Auth |
|---|---|---|---|
| `GET` | `/admin/dashboard/overview` | Fetch revenue KPIs, occupancy, top movies | `ROLE_ADMIN` |
| `GET` | `/admin/users` | List system users and roles | `ROLE_ADMIN` |
| `PUT` | `/admin/users/{id}/role` | Modify user role with immediate session purge | `ROLE_ADMIN` |

### 2.10 🎟️ Promotions & Discounts (`/admin/promotions`)

| Method | Endpoint | Description | Role / Auth |
|---|---|---|---|
| `GET` | `/admin/promotions` | List campaigns with optional `status`, `search`, and `channel` filters | `ROLE_ADMIN` |
| `POST` | `/admin/promotions` | Create a promotion campaign and its voucher rules | `ROLE_ADMIN` |
| `PUT` | `/admin/promotions/{id}` | Update campaign details and rules | `ROLE_ADMIN` |
| `PATCH` | `/admin/promotions/{id}/deactivate` | Deactivate a campaign with an audit reason | `ROLE_ADMIN` |
| `PATCH` | `/admin/promotions/{id}/activate` | Reactivate a campaign | `ROLE_ADMIN` |
| `GET` | `/promotions/landing` | List active campaigns for the public landing page | Public |

---

## 3. Sample Payloads

### POST `/auth/login`
```json
{
  "email": "customer@example.com",
  "password": "SecurePassword123!"
}
```
*Response (200 OK):*
```json
{
  "accessToken": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
  "tokenType": "Bearer",
  "expiresIn": 86400,
  "user": {
    "id": 101,
    "email": "customer@example.com",
    "fullName": "John Doe",
    "role": "CUSTOMER"
  }
}
```

### POST `/bookings/seats/lock`
```json
{
  "showtimeId": 501,
  "seatId": 42,
  "sessionId": "sess_9f82d1c7"
}
```
*Response (200 OK):*
```json
{
  "success": true,
  "seatId": 42,
  "seatCode": "E-06",
  "tier": "VIP",
  "price": 120000,
  "ttlSeconds": 300
}
```

---

## 4. Revision History

| Version | Date | Author | Description |
|---|---|---|---|
| 1.0 | 24/10/2026 | Group 01 | Initial API skeleton. |
| 2.0 | 30/10/2026 | Group 01 | Translated to English and expanded with the baseline 18-feature endpoints. |
| 2.1 | 05/12/2026 | Group 01 | Replace the UC17 placeholder with the schedule-optimization endpoints. |
| 2.2 | 13/12/2026 | Group 01 | Align UC17 endpoint wording with the current Java, FastAPI, frontend, and UC14 apply contract. |
