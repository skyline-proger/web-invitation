---
trigger: glob
globs: "src/server/**, api/**"
description: "Hono API, Zod validation, PostgreSQL pool, structured logging, and multi-tenant auth rules for MyShaqyru.kz."
---

# Backend API Rules (`src/server/`, `api/`)

## Architecture & Entrypoints
- Keep `api/index.js` as the single Vercel Serverless Function entrypoint re-exporting `src/server/index.js`. Local Bun dev uses `src/server/server.js`.
- Organize routes as vertical feature slices under `src/server/features/<feature>/` (`routes.js`, `service.js`, `helpers.js`/`mapper.js`, `index.js`, `routes.spec.js`).
- Keep pure transformations and formatting in `helpers.js`/`mapper.js` separate from DB I/O.

## Validation & Response Contract
- Validate all `param`, `query`, and `json` inputs at route boundaries with Zod schemas from `src/server/schemas.js` via `@hono/zod-validator`.
- Success envelope: `c.json({ success: true, data, ...(pagination ? { pagination } : {}) }, status)`.
- Error envelope: always use `errorResponse(c, status, message, code)` from `src/server/lib/logger.js` (`{ success: false, error, code, correlationId }`). Never leak stack traces, SQL queries, or internal errors.

## Database & Security
- Acquire DB connections via `getDbClient(c)` (cached `pg.Pool`). Always use parameterized queries (`$1, $2...`); never interpolate user input into SQL.
- Enforce multi-tenant scoping (`invitation_id` / `owner_id`) on every query.
- Require explicit server-side authorization (`authorizeHostAccess` via `X-Stats-Key`/`stats_token`, or admin session) on **all** host read routes and **all** mutating/admin routes (`POST` admin, `PATCH`, `DELETE`).
- Never expose `stats_token` or secrets in public invitation responses. Set `Cache-Control: no-store` on host/admin responses.
- Restrict CORS origins to explicit trusted domains (never reflect arbitrary origins with `credentials: true`).

## Observability
- Rely on `requestObservability()` middleware for request lifecycle timing and `X-Request-Id` headers; log handler errors with `logOperationError(c, operation, error, context)`.
- Never log PII, auth tokens, passwords, or raw request bodies.
