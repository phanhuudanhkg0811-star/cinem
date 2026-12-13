# Cinem database migrations, seeds, and tests

This directory contains the PostgreSQL schema changes, local seed data, and
database-level tests used by Cinem. The default repository stack uses the
`pgvector/pgvector:pg16` Docker image and publishes PostgreSQL on host port
`5433`; the Supabase CLI workflow remains available as an optional local
workflow.

## Directory structure

```
supabase/
├── migrations/                    # Ordered SQL migrations
├── seeds/
│   ├── demo-data.sql              # Core demo accounts and cinema data
│   ├── analytics-history.sql      # 120-day UC18/UC17 history (idempotent)
│   └── uc17-test-fixtures.sql     # UC17 acceptance fixtures
├── tests/database/
│   ├── system_health.test.sql
│   └── uc17_history_seed.test.sql
├── config.toml                    # Optional Supabase CLI configuration
├── seed.sql                       # Legacy psql entrypoint
└── README.md
```

## Default Docker/Makefile workflow

Run these commands from the repository root:

```bash
make dev-db
make db-migrate
make db-seed
make db-seed-analytics       # Optional UC18/UC17 history
make db-check-rag-pgvector
make db-shell
```

The default connection is:

```text
host=localhost port=5433 dbname=cinem_db user=cinem_user
jdbc:postgresql://localhost:5433/cinem_db
```

Credentials come from the root `.env`; do not put real credentials in this
README or commit `.env`.

## Optional Supabase CLI workflow

When using the local Supabase CLI rather than the repository Compose database:

```bash
npx supabase start
npx supabase db reset
npx supabase test db
npx supabase stop
```

The CLI uses the ports in `config.toml` (which are different from the default
Compose port). Do not mix a CLI-managed database with the Compose connection
string above. `make supabase-start`, `make supabase-reset`, and
`make supabase-stop` are aliases for this optional workflow.

## Migration and seed boundaries

Migrations are applied in filename order. Existing Docker volumes do not
automatically replay a newly added migration; use `make db-migrate` or recreate
the local volume when appropriate. The analytics seed supplies history for
UC18 and the UC17 model/heatmap path; it does not represent production data.
