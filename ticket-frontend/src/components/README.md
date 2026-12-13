# 🧩 Components Directory (`src/components/`)

This directory houses reusable user interface components, categorized by domain and responsibility.

---

## 📂 Subdirectory Architecture:

```
src/components/
├── common/              # Generic shared UI primitives
├── layout/              # Structural wrappers (Navbar, Sidebar, Footers)
├── auth/                # Authentication forms and access guards
├── booking/             # Seat matrix, countdown timer, e-ticket card
├── bot/                 # Floating CinemBot RAG chat widget
├── pos/                 # Counter F&B point-of-sale & QR scanner
└── admin/               # Data tables, room layout designers, analytics charts
```

---

### 1. `common/` (Generic Primitives)
* `Button.jsx`, `Modal.jsx`, `Input.jsx`, `Badge.jsx`, `Spinner.jsx`, `Toast.jsx`, `EmptyState.jsx`.
* **Standard:** Pure functional components receiving props, styled with the repository's CSS files, strictly decoupled from API logic.

### 2. `layout/` (Application Shells)
* `CustomerNavbar.jsx`, `CustomerFooter.jsx`, `CustomerLayout.jsx` (Customer-facing shell).
* `AdminSidebar.jsx`, `AdminHeader.jsx`, `AdminLayout.jsx` (Backoffice management shell).

### 3. `auth/` (Authentication & Security)
* `LoginForm.jsx`: Email & password credentials input.
* `RegisterForm.jsx`: Customer registration with validation.
* `ProtectedRoute.jsx`: Route guard verifying active authentication.
* `RoleGuard.jsx`: Role-based route guard checking user role claims (`ROLE_CUSTOMER`, `ROLE_STAFF`, `ROLE_ADMIN`).

### 4. `booking/` (Ticketing & Reservation)
* `SeatMap2D.jsx`: Interactive curved 2D grid rendering real-time seat statuses (`AVAILABLE`, `HELD`, `BOOKED`).
* `SeatItem.jsx`: Individual seat tile supporting seat tiers (Standard, VIP, Sweetbox).
* `LockCountdownTimer.jsx`: Visual 5:00 countdown timer for Redis temporary seat holds.
* `TicketPassCard.jsx`: E-ticket boarding pass rendering dynamic HMAC-SHA256 signed QR codes.
* `GroupSeatSelector.jsx`: Quick auto-selection button for contiguous party seating (3–6 seats).

### 5. `bot/` (CinemBot AI Assistant)
* `CinemBotWidget.jsx`: Floating chat bubble widget stationed at the bottom-right viewport.
* `ChatBubble.jsx`: Message container rendering markdown and typing streams for user and bot turns.
* `ChatInput.jsx`: Text field with quick-prompt action pills (theater policies, showtimes, concessions).

### 6. `admin/` & `pos/` (Operations & Analytics)
* `RoomSeatGridEditor.jsx`: Visual matrix editor for auditorium configurations (click-to-toggle seat types).
* `ShowtimeCalendarGrid.jsx`: Calendar scheduling grid with visual conflict warnings.
* `PosConcessionCard.jsx`: Touch-friendly F&B card for counter sales.
* `CameraQrScannerModal.jsx`: Camera scanner modal for ticket gate validation (< 1s latency).
* `RevenueChart.jsx`: Recharts multi-metric graph displaying box office and concession trends.
