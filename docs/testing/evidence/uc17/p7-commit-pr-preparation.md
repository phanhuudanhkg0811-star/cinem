# UC17 P7 — Commit/PR preparation

## Repository state

- Branch: `feat/fe-uc17-showtime-optimization`
- Target branch: `dev`
- HEAD at gate start: `0820b11 fix(uc17): calculate movie cap from actual showtimes`
- Branch relation at inspection: ahead of `origin/dev` by 15 commits.
- Worktree contains the UC17 implementation, tests, fixtures, P0–P6 evidence,
  and one unrelated-looking untracked `SKILL.md` that must be reviewed before
  staging.

## Proposed PR structure

The current branch already contains the implementation history. Before a
commit/PR is created, review the complete diff and stage only the intended UC17
scope:

1. `feat(ml): add UC17 forecast contract and optimizer regressions`
2. `feat(be): integrate UC17 proposal validation and atomic apply`
3. `feat(fe): integrate UC17 AI proposal flow and API error handling`
4. `test(uc17): add live fixtures and phase evidence`

Suggested PR title:

`feat(uc17): complete AI showtime optimization integration`

Suggested PR body should link:

- P0 business decisions;
- P1 blocker resolution;
- P2 automated tests;
- P3 environment preparation;
- P4 live E2E and database persistence;
- P5 failure/rollback checks;
- P6 evidence package;
- P7 release-gate results.

## Action boundary

P7 prepared the commit/PR plan only. No files were staged, no commit was
created, and no push or PR was opened. This preserves the existing dirty
worktree and leaves final staging/commit ownership for explicit approval.
