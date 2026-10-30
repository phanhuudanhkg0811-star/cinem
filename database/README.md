# 🗄️ Cinem Database Initialization

This directory contains PostgreSQL initialization and database migration scripts for the **Cinem** system.

---

## 1. Directory Structure

```
database/
├── init.sql       # Initial schema creation script (mounted into PostgreSQL container)
└── README.md      # Database instructions (this file)
```

---

## 2. Container Execution Workflow

* When launching services via `docker compose up`, the PostgreSQL container automatically executes all `.sql` scripts found in this directory in **alphabetical order** during the container's initial startup.
* For multi-file schema organization, prefix script filenames sequentially:
  ```
  01_extensions.sql       # e.g., CREATE EXTENSION IF NOT EXISTS vector;
  02_create_tables.sql
  03_indexes_constraints.sql
  04_seed_master_data.sql
  ```

---

## 3. Important Operational Notes

1. **First-Run Only:** Scripts execute **only** when the `postgres_data` persistent Docker volume does not yet exist.
2. **Hard Database Reset:** To completely wipe and re-initialize the database from scratch:
   ```bash
   make db-reset
   # Or manually:
   docker compose down -v
   docker compose up -d postgres
   ```
3. **Connect to PostgreSQL CLI Shell:**
   ```bash
   make db-shell
   # Or manually:
   docker compose exec postgres psql -U cinem_user -d cinem_db
   ```
