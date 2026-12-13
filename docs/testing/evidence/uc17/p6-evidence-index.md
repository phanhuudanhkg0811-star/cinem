# UC17 P6 — Evidence package

Execution and capture dates:

- Live P4/P5 execution: 2026-12-12, Asia/Ho_Chi_Minh.
- UI screenshot capture and evidence packaging: 2026-12-13, Asia/Ho_Chi_Minh.

## Scope

This package records the production-mode local-stack evidence for UC17. The
frontend used the real backend service (`VITE_MOCK_UC17=false`). The analytics
history used by the forecast model is simulated/demo history; it is not
production traffic.

## Files

| Evidence | File | Meaning |
|---|---|---|
| Health, model, propose, Apply log | `p6-live-health-model-propose-apply.log` | Redacted execution timeline; no token or credential |
| Compact request/response JSON | `p6-request-response.compact.json` | Relevant fields only |
| Database readback | `p6-database-readback.txt` | PostgreSQL result for applied and rollback rows |
| Rollback/failure results | `p6-rollback-results.json` | HTTP result and post-test persistence checks |
| Test matrix | `p6-test-case-pass-fail.md` | P5 failure scenarios and evidence references |
| Contract alignment audit | `contract-alignment-audit.md` | Current code/document contract, role mapping, cap rule, mock boundary and regression verification |
| Release gate | `p7-release-gate.md` | ML, frontend, backend, diff, and credential checks |
| Commit/PR preparation | `p7-commit-pr-preparation.md` | Target branch and proposed commit/PR scope |
| UI before Apply | `ui-before-apply.png` | Live proposal screen; UI evidence only |
| UI after Apply | `ui-after-apply.png` | Live schedule screen after Apply; UI evidence only |
| UI after reload | `ui-schedule-after-reload.png` | Schedule screen after browser reload; UI evidence only |

The `ui-before-apply.png` capture is a live proposal state captured on
2026-12-13 after the earlier 98-item Apply had already been persisted; it
shows the remaining `19/19` selectable items before a subsequent Apply. The
exact initial P4 state (`102` items, `100` new, `2` locked) is retained in the
log and compact JSON. Reconstructing that exact pre-Apply state would require
deleting or rolling back persisted production rows, which was intentionally
not done.

The two schedule screenshots are not the database proof by themselves. The
database proof is the SQL readback in `p6-database-readback.txt`.

## Safety boundary

No Docker volume was reset and no database row was deleted for P6. The 98
showtimes were created during the approved P4 live E2E. P5 failure cases left
no additional showtime rows. A temporary backend container with an empty
Gemini key was removed after the optional-explanation fallback test.
