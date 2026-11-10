# 🎟️ Cinem - Customer Web & Admin Portal Frontend

Frontend Single-Page Application (SPA) for the **Cinem** ticket booking and theater management platform, built with **React 19**, **Vite 8**, and **Tailwind CSS**.

---

## 🏗️ 1. Source Directory Structure (`src/`)

```
src/
├── api/                   # Centralized HTTP client (Axios instance, JWT interceptors)
├── assets/                # Static assets (images, cinema logo, mock posters)
├── components/            # Reusable UI components grouped by feature domain
│   ├── common/            # Generic components (Button, Modal, Input, Badge, Spinner)
│   ├── layout/            # Navbar, Sidebar, Footer, Layout wrappers
│   ├── auth/              # Login/Register forms, ProtectedRoute, RoleGuard
│   ├── booking/           # 2D Seat Map, 5-minute countdown timer, QR ticket card
│   ├── bot/               # Floating CinemBot RAG chat widget, message bubbles
│   └── admin/             # Seat layout designer, showtime calendar grid, POS items
├── context/               # Global state contexts (AuthContext, BookingContext)
├── hooks/                 # Custom reusable React hooks (useAuth, useSeatLock, useCinemBot)
├── pages/                 # Route-level page components
│   ├── customer/          # Home, Movie Details, Seat Selection, Checkout, Pass, Loyalty
│   ├── admin/             # Dashboard, Movies, Rooms, Showtimes, Pricing Rules
│   ├── pos/               # Counter F&B POS touch interface & Camera QR check-in
│   └── auth/              # Login, Registration, Forgot Password
├── routes/                # Central AppRoutes tree with role-based route guards
├── services/              # Domain-specific API services matching backend bounded contexts
└── utils/                 # Currency formatting (VND), date helpers, PDF export
```

---

## 📦 2. Essential NPM Packages Plan

A curated list of modern, battle-tested dependencies fully compatible with **React 19** and **Vite 8**:

### A. Routing & Navigation
* **`react-router-dom` (^7.x / ^6.x):** Client-side routing, URL parameters (`/movies/:id`, `/booking/:showtimeId`), and nested layout guards without page reloads.

### B. Styling, Design System & Icons
* **`tailwindcss` & `@tailwindcss/vite` (or PostCSS):** Utility-first CSS framework for responsive cinema theme (Dark/Light mode).
* **`lucide-react`:** Clean, lightweight SVG icon set covering cinema domain concepts (tickets, seats, popcorn, calendar, QR scanner, user).
* **`clsx` & `tailwind-merge`:** Utility to conditionally join and merge Tailwind CSS classes safely.

### C. Networking & API Client
* **`axios`:** Robust HTTP client supporting global request/response interceptors to automatically attach Bearer JWTs and perform silent refresh on `401 Unauthorized`.

### D. Form Handling & Schema Validation
* **`react-hook-form`:** High-performance, re-render isolated form state management for authentication and catalog editing.
* **`zod`:** TypeScript-first schema declaration and client-side validation library.

### E. Feedback & Motion
* **`sonner`** (or `react-hot-toast`): Elegant toast notification queue for instant feedback (seat locked, checkout success, invalid voucher).
* **`framer-motion`:** Production-ready animations for concession drawers, modal dialogues, and seat selection transitions.

### F. Cinema-Specific Utilities
* **`qrcode.react`:** Dynamic client-side QR code renderer for e-tickets verified with HMAC-SHA256 signatures.
* **`@yudiel/react-qr-scanner`** (or `html5-qrcode`): Fast camera QR code stream decoder for admission gate check-in (< 1s roundtrip).
* **`jspdf` & `html2canvas`:** Browser-side PDF generation allowing customers to download printable tickets.
* **`recharts`:** Composable SVG chart library for executive analytics (daily revenue, ticket/F&B breakdown, occupancy rates).
* **`date-fns`:** Functional date formatting and relative countdown calculations.

---

## 🚀 3. Quick Start

```bash
# Install all project dependencies
npm install

# Start local development server (Port 5173)
npm run dev

# Run linter verification
npm run lint

# Compile production bundle
npm run build
```
