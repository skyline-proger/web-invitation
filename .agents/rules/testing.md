---
trigger: glob
globs: "**/*.spec.js, **/*.test.js, e2e/**, vitest.config.js"
description: "Pragmatic Bun + Vitest testing discipline for MyShaqyru.kz."
---

# Testing Rules

## Pragmatic Scope
- Test **critical paths only**: Zod input validation, auth/multi-tenant boundaries, core DB queries, primary invitation/RSVP/stats/CSV flows, and regression tests for fixed bugs.
- No test bloat: never write repetitive unit tests for trivial constants, getters, or boilerplate wrappers.
- Delete or consolidate obsolete tests immediately when refactoring schemas, routes, or modules.

## Commands (Bun Only)
```bash
bun run test                          # All unit & API E2E tests (mocked DB)
bun run test:unit                     # Server unit tests (src/server/**/*.spec.js)
bun run test:e2e                      # Consolidated API E2E tests (e2e/**/*.e2e.spec.js)
bunx vitest run path/to/file.spec.js  # Single test file
```

## Style & Isolation
- Co-locate unit tests (`*.spec.js`) beside source files; keep consolidated API flow tests in `e2e/*.e2e.spec.js`.
- Mock external I/O (`pg.Pool` via `src/server/test-utils.js`) so tests run fast and deterministically without touching live Neon DB.
- Use concise Arrange-Act-Assert structure covering the happy path plus key failure modes (`400`, `403`, `404`, `409`, `429`, `500`).
