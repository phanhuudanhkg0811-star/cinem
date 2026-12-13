# Custom hooks (`src/hooks`)

The current hook modules are:

- `useAuth.js`: reads the authenticated user and auth actions from
  `AuthContext`.
- `useCinemBot.js`: manages the customer chat prompt, messages, loading state,
  cancellation, and errors while calling `botService`.
- `useQuery.js`: shared request lifecycle helper for loading, data, and error
  state.
- `useToast.js`: exposes the application's toast notification actions.

Seat locks, countdowns, and debounce behavior are implemented by the booking
pages/services and utility modules currently in the tree. There are no
`useSeatLock.js`, `useDebounce.js`, or `useCountdown.js` files in this
checkout, so they are not part of the supported hook API.
