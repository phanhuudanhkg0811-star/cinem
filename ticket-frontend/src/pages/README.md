# 📄 Route Pages (`src/pages/`)

Contains route-level container components bound to application URLs.

---

## 📂 Subdirectory Architecture:

```
src/pages/
├── customer/            # Customer web portal screens
├── admin/               # Theater administration and backoffice screens
├── pos/                 # Counter point-of-sale & Gate check-in screens
└── auth/                # Identity and credentials screens
```

---

### 1. `customer/` (Customer Experience)
* `HomePage.jsx`: Hero Banner Carousel, Film Strip date selector, Now Showing / Coming Soon movie catalogs.
* `MovieDetailPage.jsx`: Full movie synopsis, age rating badge, trailer modal, and AI Review Summary card.
* `BookingSeatPage.jsx`: 2D interactive curved seat matrix with real-time selection and countdown timer.
* `CheckoutPage.jsx`: Concession F&B add-ons, member discount vouchers, payment gateway selector (VNPAY, MoMo, VietQR, Mock).
* `PaymentCallbackPage.jsx`: Return URL handling gateway redirect responses and verifying transaction state.
* `ETicketPage.jsx`: Confirmed booking pass displaying encrypted HMAC-SHA256 signed QR code and PDF download button.
* `BookingHistoryPage.jsx`: Customer booking ledger ordered from newest to oldest.
* `LoyaltyMemberPage.jsx`: Membership tier badge (Silver, Gold, Platinum), accrued points, and concession voucher redemption.

### 2. `admin/` (Theater Operations & Executive)
* `DashboardPage.jsx`: KPI metric cards (gross revenue, tickets sold, average occupancy) and AI operational insights.
* `MovieManagePage.jsx`: Movie catalog table, creation/editing modals, genre tags, and screening status lifecycle.
* `RoomManagePage.jsx`: Auditorium manager (2D, 3D, IMAX) with interactive seat layout designer.
* `ShowtimeSchedulePage.jsx`: Room-by-room calendar scheduler with automated collision detection (< 300ms) and 15m turnaround buffer.
* `PricingRulePage.jsx`: Flexible price matrix editor (base tariffs, peak hours, weekends, holidays, member discounts).
* `UserManagePage.jsx`: User account administration, role assignment (RBAC), and session eviction.

### 3. `pos/` (On-Site Staff Portals)
* `CounterPosPage.jsx`: Fast touch-screen POS interface for walk-in counter F&B sales and online pre-order pickups.
* `GateCheckinPage.jsx`: Camera-based QR ticket scanner verifying cryptographic signatures in under 1 second.

### 4. `auth/` (Authentication)
* `LoginPage.jsx`: Sign-in portal supporting Customer, Staff, and Administrator credentials.
* `RegisterPage.jsx`: Customer account onboarding with client-side validation.
* `ForgotPasswordPage.jsx`: Password recovery workflow using email OTP verification.
