# Common infrastructure and cross-cutting module

Package `com.example.cinem.common` provides infrastructure shared by all
bounded contexts. It is not a business use-case module.

- `config/`: Spring Security, CORS, Redis, JPA auditing, and application
  configuration.
- `security/`: JWT token provider/filter, user principal, and user details
  loading.
- `exception/`: `GlobalExceptionHandler` and domain HTTP exceptions.
- `response/`: `ApiResponse<T>`, pagination types, and structured errors.
- `audit/`: audit-log writing used by identity administration.
- `util/`: HMAC and date/time helpers.

The success/error envelope is:

```json
{
  "success": true,
  "message": "...",
  "data": {},
  "timestamp": "2026-12-13T10:00:00Z"
}
```

The `data` value depends on the controller DTO. Validation and business errors
are normalized by `GlobalExceptionHandler`; callers should not depend on raw
stack traces or repository exceptions.
