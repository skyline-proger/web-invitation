# AGENTS.md — MyShaqyru.kz

Guidelines for AI coding agents working in this repository.

## Project & Stack

Multi-tenant Kazakh/Russian digital event invitation SaaS (`myshaqyru.kz`):
- **Runtime & Package Manager**: Strictly `bun` — never `npm` or `yarn`.
- **Frontend**: React 18 + Vite 6 + Tailwind CSS + TanStack Query + Framer Motion (SPA; mobile-first 360–430px invitations).
- **Backend**: Consolidated Hono 4 REST API under `src/server/` with `api/index.js` as the single Vercel Serverless Function entrypoint (`src/server/server.js` for local Bun dev).
- **Database**: Neon PostgreSQL (`pg.Pool` via `DATABASE_URL`).
- **Deployment**: Vercel (`vercel.json` rewrites `/api/(.*)` -> `/api/index.js` and `/(.*)` -> `/index.html`).

## Routing & Core Architecture

- `/` — Bilingual (`ҚАЗ`/`РУС`) boutique showcase landing page (`src/pages/landing-page.jsx`) with WhatsApp ordering (`src/lib/whatsapp.js`).
- `/:uid` & legacy `/?uid=` — Public invitation viewer (`src/app.jsx` + `InvitationProvider`) backed by DB-only `GET /api/invitation/:uid` and lazy templates in `src/templates/` (`classic-floral`, `kazakh-royal`, `minimal-editorial`). `?template=` override is locked to `demo`/`demo-*`.
- `/:uid/stats` & `/:uid/guests` — Token-protected bilingual host dashboard (`src/features/stats/`) with KPI headcounts, search/filters, and Excel-safe CSV export.
- `/admin` — Protected bilingual Internal Operator Studio (`src/features/admin/`) for WhatsApp order assembly, live mobile draft preview (`?preview=1`), and one-click guest/host link delivery.
- **API**: `GET /api/invitation/:uid`, `GET/POST/DELETE /api/:uid/wishes`, `POST /api/wishes`, `GET /api/:uid/wishes/check/:name`, `GET /api/:uid/stats`, `GET /api/:uid/guests`, `/api/admin/auth/*`, `/api/admin/invitations/*`.

## Commands (Bun Only)

```bash
bun run dev           # Vite (5173, proxies /api -> 3000) + Hono API (3000)
bun run build         # Production Vite build (dist/)
bun run lint          # ESLint check (`bun run lint:fix` to auto-fix)
bun run test          # All Vitest unit & API E2E tests (mocked DB)
bun run test:unit     # Server unit tests (src/server/**/*.spec.js)
bun run test:e2e      # API E2E tests (e2e/**/*.e2e.spec.js)
bun run db:migrate    # Run idempotent PostgreSQL migrations
bun run db:seed:demo  # Seed/reset demo, demo-uzatu, demo-sundet
```

## Environment Variables (`.env.local` locally; Vercel in prod)

| Variable | Required | Scope | Purpose |
| :--- | :---: | :---: | :--- |
| `DATABASE_URL` | Yes | Backend | Neon PostgreSQL connection string (`sslmode=require`) |
| `ADMIN_SECRET` | Prod | Backend | Operator studio login secret (`POST /api/admin/auth/login`; fail-closed if unset) |
| `ADMIN_SESSION_SECRET` | No | Backend | Optional explicit HMAC signing key for `ms_admin_session` cookie (derived from `ADMIN_SECRET` if omitted) |
| `PORT` | No | Backend | Local API port (default `3000`; matched by `vite.config.js` proxy) |
| `VITE_WHATSAPP_PHONE` | Prod | Frontend | WhatsApp order destination digits (e.g. `77011234567`) |
| `VITE_API_URL` | No | Frontend | Leave unset to use Vite proxy locally & Vercel `/api/*` in prod |
| `VITE_INVITATION_UID` | No | Frontend | Leave unset in prod so `/` renders the showcase landing page |

## Working Rules & Delegation

1. **Plan First**: For multi-file or DB schema tasks, draft a concise `PLAN.md` and wait for approval before modifying code.
2. **Verify Before Done**: Run `bun run test` and `bun run lint` (and `bun run build` for UI/config changes) before completing work. Keep plans, summaries, and commits short and direct.
3. **Scoped Rules & Skills**: Stack rules auto-load by glob from `.agents/rules/` (`backend-api.md`, `frontend-templates.md`, `db-migrations.md`, `testing.md`). Reusable workflows live in `.agents/skills/` (`frontend-design`, `debugging-protocol`).
4. **Local Worker Delegation (`.agents/agents/local-worker.md` / `Qwen4-35B-A3B`)**:
   - **Delegate**: Isolated single-file edits, pure helpers, focused unit tests, and doc/hygiene scrubs.
   - **Keep on Primary Model**: Security/auth design, DB migrations, cross-cutting refactors, and visual template architecture.
   - **Ticket Contract**: Every handoff must name exact target file(s), acceptance criteria, preserved invariants, and exact Bun verification command.
   - **2-Iteration Circuit Breaker**: `local-worker` gets at most 2 edit/verify attempts; if attempt 2 fails, stop delegation immediately and take over directly.
