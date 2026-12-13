# UC17 P6 — Test case matrix

| ID | Scenario | Expected | Observed | Result | Evidence |
|---|---|---|---|---|---|
| P4-UI-01 | Admin opens `/admin/showtimes` and AI tab | AI panel available to admin | System Administrator / ROLE_ADMIN; AI tab visible | PASS | `ui-before-apply.png` |
| P4-PROP-01 | Future week proposal | Correct Monday/week and candidate proposal | `2026-12-21`; initial 102 items, 100 new, 2 locked | PASS | `p6-live-health-model-propose-apply.log` |
| P4-RULE-01 | Week/date range | No item outside 21–27/12 | API invariant check passed | PASS | `p6-request-response.compact.json` |
| P4-RULE-02 | Opening time | No start before 08:00 | API invariant check passed; DB before-08:00 count 0 | PASS | `p6-database-readback.txt` |
| P4-RULE-03 | Room overlap | No overlapping blocks | API invariant check passed | PASS | `p6-live-health-model-propose-apply.log` |
| P4-RULE-04 | Movie/room format | Every candidate matches room format | API invariant check passed | PASS | `p6-live-health-model-propose-apply.log` |
| P4-RULE-05 | Final-state cap | Max `max(1, floor(N/2))`, including a one-movie day | API invariant check passed | PASS | `p6-live-health-model-propose-apply.log` |
| P4-RULE-06 | Locked showtime | Locked items are not resent | Fixture IDs `99001`, `99002` remained locked; Apply sent 0 locked items | PASS | `p6-request-response.compact.json` |
| P4-APPLY-01 | Deselect and Apply | Selected subset persists | 98 selected; HTTP 200; 98 SCHEDULED rows | PASS | `ui-after-apply.png`, `p6-database-readback.txt` |
| P4-RELOAD-01 | Reload schedule page | Applied rows remain visible | 21/12 schedule visible after reload | PASS | `ui-schedule-after-reload.png` |
| P5-01 | Existing occupied slot | Reject with conflict and no insert | HTTP 409; no row | PASS | `p6-rollback-results.json` |
| P5-02 | Room maintenance before Apply | Reject and no insert | HTTP 400; no row | PASS | `p6-rollback-results.json` |
| P5-03 | Movie archived before Apply | Reject and no insert | HTTP 400; no row | PASS | `p6-rollback-results.json` |
| P5-04 | Forecast service down | Return 503 | HTTP 503; service restored | PASS | `p6-rollback-results.json` |
| P5-05 | Model not ready | Return 503 | `/model ready=false`; propose 503; restored | PASS | `p6-rollback-results.json` |
| P5-06 | Gemini unavailable | Proposal remains usable | HTTP 200; `explanation=null` | PASS | `p6-rollback-results.json` |
| P5-07 | One valid + one invalid item | Roll back entire batch | HTTP 400; both rows absent; count unchanged | PASS | `p6-rollback-results.json`, `p6-database-readback.txt` |

## Evidence limits

- The PNG files are UI evidence. They do not independently prove production
  persistence.
- Persistence is proven by PostgreSQL readback and the post-reload schedule
  view together.
- The analytics history used by UC17 is simulated/demo data and is explicitly
  not production traffic.
- This matrix is the P6 snapshot; the later P7 release gate is recorded in
  `p7-release-gate.md`. It does not claim that a commit or PR was created.
