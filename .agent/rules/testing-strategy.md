---
trigger: model_decision
description: When writing tests, organizing test files, implementing test doubles, or setting up testing infrastructure
---

## Pragmatic Testing Strategy

### Core Rules

1. **Test critical paths only:** Write and maintain concise tests for high-value behavior:
   - API input validation (Zod schemas, malformed payloads, boundary errors)
   - Core database queries and multi-tenant isolation
   - Primary invitation and RSVP/wishes flows
2. **No test bloat:** Never generate repetitive or trivial unit tests for simple helpers, constants, getters, or boilerplate wrappers.
3. **Keep the suite lean during refactors:** Delete or consolidate obsolete tests immediately when refactoring schemas, routes, or modules.

### Running Tests

Always use `bun` (never `npm` or `yarn`):

```bash
bun run test                          # Run all tests (Vitest, mocked DB)
bun run test:unit                     # Run server unit tests (src/server/**/*.spec.js)
bun run test:e2e                      # Run API E2E tests (e2e/**/*.e2e.spec.js)
bunx vitest run path/to/file.spec.js  # Run a single test file
```

### Organization & Style

- **Co-locate unit tests** next to source files (`*.spec.js`); place API flow tests in `e2e/` (`*.e2e.spec.js`).
- **Mock external I/O** (e.g., PostgreSQL pool) so unit and API tests run fast and deterministically without live infrastructure.
- **Keep tests readable:** Use simple Arrange-Act-Assert structure and clear test names (`should reject empty wish message`).
- **Cover happy path + key failure mode** (e.g., invalid input, not found) without over-testing every permutation.
