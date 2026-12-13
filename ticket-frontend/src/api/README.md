# Frontend API clients

The API layer contains the two HTTP clients used by the application. Both use
`VITE_API_BASE_URL` when provided and otherwise call the Vite/nginx `/api`
proxy. Services add the `/v1/...` path segments.

## `client.js`

`apiClient` is the customer/general client. It:

- sends JSON with `withCredentials: true` so the refresh cookie is included;
- keeps the access token in memory and adds a Bearer header;
- queues concurrent `401` responses while `/v1/auth/refresh` runs;
- retries the original request with the refreshed access token; and
- dispatches `cinem:auth_expired` if refresh fails.

The access token is not persisted by this module. Authentication behavior is
implemented by `AuthContext` and `authService`.

## `httpClient.js`

`httpClient` is the lightweight client used by admin and operational services.
`configureHttpClient` injects the token provider and unauthorized callback from
`adminSession.js`. Successful responses are unwrapped from the backend
`ApiResponse<T>` envelope to `T`; failures are normalized to an `Error` with
`status` and validation `data` fields.

There is no `axiosClient.js` or `endpoints.js` in the current source tree. Add
new endpoint calls in the relevant service module rather than inventing a
second client or duplicating refresh logic.
