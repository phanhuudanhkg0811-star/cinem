# React context (`src/context`)

The current context layer contains `AuthContext.jsx` and its
`authContextInstance.js` singleton wiring. It is intentionally small: booking
seat/F&B state is owned by the relevant pages and services rather than by a
non-existent global `BookingContext`.

`AuthContext` coordinates login, registration, refresh-cookie restoration,
logout, and the current authenticated profile. `useAuth.js` is the public hook
for consuming that context. Admin sessions are kept separately by
`services/adminSession.js` so admin token wiring does not create an import
cycle with the generic API client.

Do not document `BookingContext.jsx` or `ToastContext.jsx` as current modules;
they are not present in this checkout. Toast notifications are exposed through
`useToast.js` and the existing Sonner/common toast implementation.
