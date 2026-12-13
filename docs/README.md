# Cinem project documentation

This directory contains the requirements, design, API, UI, testing, evidence,
and project-management documents for Cinem. Formal specifications describe the
intended product contract; implementation-specific notes and evidence describe
what is currently verified in the repository.

## Directory structure

```
docs/
├── development-phases.md       # Release phases and roadmap
├── requirements/               # SRS and use-case specifications
│   ├── SRS.md
│   └── use-cases.md
├── design/                     # Architecture and database design
│   ├── architecture.md
│   └── cinem-schema.dbml
├── api/                        # REST API specification
│   └── api-specification.md
├── ui/                         # UI/UX specification and assets
│   └── ui-design.md
├── testing/                    # Test plan and executed evidence
│   ├── test-plan.md
│   └── evidence/               # PA4 and UC17 evidence snapshots
├── reports/                    # Progress and submission reports
├── superpowers/plans/          # Implementation plans and review plans
├── TEAM_TASK_ALLOCATION.md     # Team ownership and task allocation
├── REMAINING_USE_CASES_PLAN.md # Scope tracking for remaining use cases
└── README.md
```

## Documentation conventions

- Keep formal requirements, API contracts, and design claims aligned with the
  current code or label them explicitly as planned behavior.
- Use Markdown and repository-relative links so documents render in GitHub and
  local editors.
- Store images and other assets beside the document or in its designated asset
  directory.
- Prefer Mermaid for diagrams that need to render in GitHub and IDEs.
- Maintain a revision-history section when the document already defines one.
  Evidence snapshots instead record their execution date, status, and source
  commands; they do not need a synthetic revision table.
- Formal specifications may be in English. Vietnamese or bilingual wording is
  retained where it is part of the product/UI evidence or an agreed team record.

## UC17 documentation boundary

UC17 documentation must distinguish the read-only Python forecast service from
the Spring Boot revenue module and the UC14 transactional apply flow. The
frontend mock is suitable for isolated UI tests only and must not be presented
as PostgreSQL persistence evidence. Current UC17 decisions and verification
artifacts live under [`testing/evidence/uc17/`](testing/evidence/uc17/).
