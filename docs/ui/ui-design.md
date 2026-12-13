# 🎨 UI/UX Design & Design System

This document describes the interface specifications, design system, user flows, and responsive layouts for the **Cinem** web application.

---

## 1. Design Principles & Theme: *Cinema Dark Luxury*

The visual language follows modern high-end cinema aesthetics:
* **Dark Immersion:** Deep charcoal and obsidian backgrounds to replicate the cinema hall ambiance.
* **Golden Accents:** Amber, warm bronze, and emerald highlights for VIP status, active buttons, and premium touchpoints.
* **Glassmorphism & Depth:** Subtle translucent backdrops, frosted glass blurs, and layered elevations to create modern visual hierarchy.
* **Responsive Fluidity:** Adaptive layouts supporting desktop (1920x1080), tablet (768x1024), and mobile viewport dimensions (375x812).

---

## 2. Design System

### 2.1 Color Palette

| Token Name | Hex Code | Purpose / Usage |
|---|---|---|
| **Background Dark** | `#0B0F19` | Main page background |
| **Surface Dark** | `#161F30` | Card containers, sidebar panels, modals |
| **Surface Elevated** | `#202D45` | Dropdowns, table headers, hover states |
| **Primary Gold** | `#E5A93C` | Primary brand call-to-actions, stars, awards |
| **Emerald Selected**| `#10B981` | Selected seats, verified buyer badge, success |
| **Amber Held** | `#F59E0B` | Seats temporarily locked by others, warnings |
| **Crimson Danger** | `#EF4444` | Booked seats, error alerts, void actions |
| **Text Primary** | `#F9FAFB` | Main headings, movie titles, high-contrast text |
| **Text Secondary** | `#9CA3AF` | Subtitles, metadata, timestamps |

### 2.2 Typography

* **Headings:** Modern geometric sans-serif (e.g., `Inter`, `Montserrat`) with bold weights (600, 700).
* **Body & Numbers:** Clean monospaced or high-legibility sans-serif for currency figures, seat numbers, and countdown timers.

---

## 3. End-to-End User Flow

```mermaid
graph TD
    A["Homepage (Hero & Trending Movies)"] --> B["Movie Detail & Film Strip Dates"]
    B --> C["Select Showtime Slot"]
    C --> D["Seat Map (Redis Real-time Lock)"]
    D --> E["Concessions & F&B Combos"]
    E --> F["Payment Gateway (VNPAY / Mock)"]
    F --> G["Booking Confirmation & Dynamic QR E-Ticket"]
    G --> H["Theater Entrance Check-in (Scan QR)"]
```

---

## 4. Screen Wireframe Specifications

### 4.1 Customer Portal Views
1. **Home / Discovery (`/`):**
   * Top Navigation bar (Search, Genre filters, Ambient TV Mode toggle, User profile / Login).
   * Hero Carousel: Big cinematic trailer visuals, release countdowns.
   * Movie Cards: Title, age rating badge (P, C13, C16, C18), format tags (2D, 3D, IMAX), star rating.
2. **Movie Details (`/movies/:id`):**
   * Backdrop header, trailer video player embed, synopsis, director, cast.
   * Horizontal date timeline ("Film Strip") with time slot buttons.
   * Gemini AI Review Summary widget (Pros, Cons, Consensus).
3. **Seat Selection (`/booking/:showtimeId`):**
   * 3D curved screen indicator.
   * Visual seat grid with real-time status colors (Available, Held, Booked, Selected).
   * Bottom sticky summary bar: Selected seats list, subtotal, 5-minute countdown timer.
   * "Group Booking" auto-cluster selection toggle.
4. **F&B, Payment & E-Ticket (`/booking/:showtimeId/fnb`, `/payment/mock-checkout`, `/payment/callback`, `/my-tickets`):**
   * F&B concession selector.
   * Payment method selection (VNPAY, MoMo, VietQR, Mock).
   * Tear-off cinema ticket stub with cryptographic QR code pass.

### 4.2 Admin & Staff Portal Views
1. **Showtime Scheduling and UC17 AI suggestions (`/admin/showtimes`):** Multi-room calendar grid with conflict detection overlay, 15-minute buffer enforcement, proposal review, and Apply through UC14.
2. **Auditorium Seat Layout Editor (`/admin/rooms`):** Grid tool to configure standard, VIP, couple seats, and blocked seats.
3. **Staff QR Scanner (`/staff/checkin`):** Camera scanner viewfinder with instant emerald (admit) / crimson (rejected) sensory feedback.
4. **F&B handover (`/staff/fnb`):** Staff lookup, QR/code verification, one-click fulfillment, and handover history.
5. **Executive Dashboard (`/admin/dashboard`):** Real-time gross revenue KPI cards, occupancy gauges, and top-grossing movie charts.
6. **Promotions and landing content (`/admin/promotions`, `/admin/landing`):** Admin campaign/voucher management and landing-page content management.
7. **RBAC administration (`/admin/users`):** Admin-only user role and account management.

---

## 5. Revision History

| Version | Date | Author | Description |
|---|---|---|---|
| 1.0 | 24/10/2026 | Group 01 | Initial UI guidelines. |
| 2.0 | 30/10/2026 | Group 01 | Translated to English, aligned with Cinema Dark Luxury design system and the initial screen set. |
