# 🗄️ Cinem Supabase Database & Migrations

This directory manages the PostgreSQL database, versioned migrations, seeds, and tests for the **Cinem** system using the **Supabase** development workflow.

---

## 1. Directory Structure

```
supabase/
├── migrations/          # Versioned SQL migrations (0001_..., 20261030_...)
├── seeds/               # Modular seed datasets
│   └── demo-data.sql
├── tests/               # Database unit tests (pgTAP)
│   └── database/
│       └── system_health.test.sql
├── config.toml          # Supabase CLI project configuration
├── seed.sql             # Legacy psql entrypoint; CLI seed path is in config.toml
└── README.md
```

---

## 2. Common CLI Commands

| Action | Command |
|---|---|
| **Start local Supabase** | `npx supabase start` |
| **Stop local Supabase** | `npx supabase stop` |
| **Reset DB & Apply Seeds** | `npx supabase db reset` |
| **Create new migration** | `npx supabase migration new <name>` |
| **Apply pending migrations**| `npx supabase db push` |
| **Run database tests** | `npx supabase test db` |
| **Open Supabase Studio** | Navigate to `http://localhost:54323` |

Supabase CLI reads the demo seed directly from `[db.seed].sql_paths` in
`config.toml`. The separate `seeds/analytics-history.sql` file is optional and
is loaded explicitly by `make db-seed-analytics` when UC17/UC18 history is needed.

---

## 3. Connection Strings for Spring Boot

* **Local Supabase DB:**
  * Host: `localhost`
  * Port: `54322`
  * User: `postgres`
  * Password: `postgres`
  * Database: `postgres`
  * URL: `jdbc:postgresql://localhost:54322/postgres`

* **Supabase Cloud:**
  * Configure credentials in `application-dev.properties` or `application-prod.properties`.

