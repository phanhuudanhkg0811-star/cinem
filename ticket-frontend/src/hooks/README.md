# 🪝 Custom React Hooks (`src/hooks/`)

Reusable stateful logic and lifecycle hooks encapsulating common domain behaviors.

---

## 📂 Core Custom Hooks:

1. `useAuth.js`:
   * Convenience hook accessing `AuthContext`:
     ```javascript
     const { currentUser, isAuthenticated, logout } = useAuth();
     ```
2. `useSeatLock.js`:
   * Manages 5-minute seat reservation countdowns:
   * Emits warnings when lock TTL drops below 60 seconds and auto-releases selection upon expiration.
3. `useCinemBot.js`:
   * Handles Server-Sent Events (SSE) / streaming fetch connections with Google Gemini RAG backend.
   * Tracks `messages`, `isGenerating`, `error`, and exposes `sendMessage(prompt)`.
4. `useDebounce.js`:
   * Debounces real-time search queries to prevent flooding backend movie search endpoints.
5. `useCountdown.js`:
   * General-purpose countdown timer for payment windows, seat locks, and showtime alarms.
