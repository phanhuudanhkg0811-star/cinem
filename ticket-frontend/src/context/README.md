# 📦 Global State Contexts (`src/context/`)

Manages client-side shared state across the component tree using React Context API.

---

## 📂 Core Contexts:

### 1. `AuthContext.jsx`
* **Managed State:** `currentUser` (id, email, fullName, role), `isAuthenticated`, `isLoading`, `accessToken`.
* **Exposed Actions:**
  * `login(email, password)`: Authenticates against `/api/v1/auth/login`, stores tokens, and updates user state.
  * `register(data)`: Signs up a new customer account.
  * `logout()`: Revokes token on backend, purges client storage, and resets state.
  * `checkAuthStatus()`: Re-authenticates session on initial page load / refresh.

### 2. `BookingContext.jsx`
* **Managed State:**
  * `selectedMovie`, `selectedShowtime`.
  * `selectedSeats`: Array of currently chosen seats (enforcing maximum 8 seats limit).
  * `selectedFnbItems`: Array of ordered concession combos.
  * `lockSessionId`: Redis distributed hold session identifier.
  * `lockExpiresAt`: Epoch timestamp marking expiration of the 5-minute hold.
* **Exposed Actions:**
  * `toggleSeat(seat)`: Dispatches seat hold/release API calls.
  * `clearSeats()`: Releases all acquired holds when navigating away.
  * `calculateTotal()`: Computes subtotal for tickets, F&B, and discounts.

### 3. `ToastContext.jsx` (or Sonner Integration)
* Global dispatcher for toast notifications: `toast.success()`, `toast.error()`, `toast.warning()`.
