# 📏 Team Contributing Guidelines

This document outlines the branching strategy, commit conventions, pull request workflows, and quality standards for all developers contributing to the **Cinem** project.

---

## 1. Branch Naming Strategy

### Structure
```
<type>/<scope>-<short-description>
```

| Component | Description | Allowed Values |
|---|---|---|
| `type` | Nature of the work | `feat`, `fix`, `hotfix`, `refactor`, `docs`, `chore`, `test` |
| `scope` | Affected subsystem | `fe` (frontend), `be` (backend), `db` (database), or omitted if global |
| `short-description`| Hyphen-separated concise summary | e.g., `login-page`, `add-jwt-auth`, `redis-seat-lock` |

### Examples
* `feat/fe-login-page` — Customer login UI (frontend)
* `feat/be-auth-api` — Authentication & JWT endpoints (backend)
* `feat/be-redis-seat-lock` — Distributed seat lock service (backend)
* `feat/fe-seat-map` — Interactive seat selection grid (frontend)
* `feat/db-init-schema` — PostgreSQL relational schema creation (database)
* `fix/fe-booking-button-crash` — Resolve crash on booking submission (frontend)
* `fix/be-jwt-expired` — Handle token expiration edge cases (backend)
* `docs/update-api-spec` — Update API documentation (docs)
* `refactor/be-service-layer` — Refactor booking transactional boundaries (backend)

---

## 2. Git Flow & Workflow

### Protected Branches
* `main` — **Production Release Branch**. Strictly locked; merges occur only from `dev` for official release milestones (R0.1, R0.5, R0.9, R1.0).
* `dev` — **Integration Branch**. All feature branches and bugfixes merge here via Pull Request.

### Workflow Diagram
```
main ────────────────────────────────── ● release (v1.0)
  │                                    ↑
  └── dev ──────────────────────────── ● merge PR
           │         │         ↑   ↑
           ├── feat/fe-xxx ──→ ┘   │
           └── feat/be-yyy ──────→ ┘
```

### Step-by-Step Task Execution
1. Always start from the latest `dev` branch:
   ```bash
   git checkout dev
   git pull origin dev
   ```
2. Create your isolated feature/fix branch:
   ```bash
   git checkout -b feat/fe-login-page
   ```
3. Implement code, write tests, and verify linting locally:
   * Frontend: `cd ticket-frontend && npm run lint && npm run build`
   * Backend: `cd cinem-backend && ./mvnw compile test-compile`
4. Stage and commit changes following Conventional Commits:
   ```bash
   git add .
   git commit -m "feat(fe): add login page with client validation"
   ```
5. Push to the remote repository and open a Pull Request targeting `dev`:
   ```bash
   git push origin feat/fe-login-page
   ```

---

## 3. Commit Convention (Conventional Commits)

Commits must follow the [Conventional Commits](https://www.conventionalcommits.org/) specification.

### Format
```
<type>(<scope>): <short description>
```

### Commit Types
* `feat`: New feature or capability.
* `fix`: Bug fix.
* `docs`: Documentation addition or modification.
* `style`: Code style, formatting, missing semicolons (no logic change).
* `refactor`: Code change that neither fixes a bug nor adds a feature.
* `test`: Adding missing unit/integration tests or updating test suites.
* `chore`: Build scripts, CI workflow configs, dependency updates.

### Golden Rules for Commits
1. **One task per commit** — Avoid grouping unrelated modifications into a single commit.
2. **Always write in English** — Keep repository history internationally readable.
3. **Use imperative present tense** — Write `add`, `fix`, `update`; never `added`, `fixed`, `updates`.
4. **No trailing period** — e.g., `feat(fe): add login page` ✅ (not `feat(fe): add login page.`)

---

## 4. Pull Request (PR) Requirements

* **Target Branch:** Always `dev` (never submit a PR directly against `main`).
* **PR Title Format:**
  * `[FE] Implement customer login screen`
  * `[BE] Add Redis distributed seat lock prototype`
  * `[DOCS] Add project development phases documentation`
* **Automated CI Validation:**
  Every PR automatically triggers `.github/workflows/ci-dev.yml`:
  1. Frontend: `npm ci` ➔ `npm run lint` ➔ `npm run build`
  2. Backend: `./mvnw compile -B` ➔ `./mvnw test-compile -B`
  *A PR cannot be merged if any CI check fails.*
* **Branch Cleanup:** Delete your feature branch immediately after it is merged to keep the repository clean.

---

## 5. Security & Sensitive Information

* **Never commit `.env` files** containing real database credentials, JWT secrets, or API keys.
* Only commit `.env.example` with non-sensitive placeholder values.
