# AGENTS.md - AI Agent Guidelines for MyShaqyru.kz (Sakeenah)

Guidelines for AI coding agents working in this repository.

## Pre-Task Mandatory Check

**IMPORTANT: Before executing ANY task, agents MUST review the `.agent/` directory:**

### 1. `.agent/rules/` - Mandatory Implementations

These rules are **mandatory** and must be followed for all implementations:

| Rule File | Purpose |
|-----------|---------|
| `rugged-software-constitution.md` | Core software quality principles |
| `core-design-principles.md` | Fundamental design guidelines |
| `error-handling-principles.md` | Error handling requirements |
| `security-principles.md` | Security requirements |
| `security-mandate.md` | Security enforcement rules |
| `testing-strategy.md` | Testing requirements |
| `api-design-principles.md` | API design standards |
| `code-organization-principles.md` | Code structure requirements |
| `code-idioms-and-conventions.md` | Coding conventions |
| `code-completion-mandate.md` | Code completion requirements |
| `project-structure.md` | Project organization rules |
| `architectural-pattern.md` | Architecture guidelines |
| `avoid-circular-dependencies.md` | Dependency rules |
| `dependency-management-principles.md` | Package management |
| `configuration-management-principles.md` | Config handling |
| `logging-and-observability-principles.md` | Logging standards |
| `logging-and-observability-mandate.md` | Logging enforcement |
| `documentation-principles.md` | Documentation standards |
| `documentation-update-mandate.md` | Documentation requirements |
| `concurrency-and-threading-principles.md` | Async/concurrency rules |
| `concurrency-and-threading-mandate.md` | Concurrency enforcement |
| `performance-optimization-principles.md` | Performance guidelines |
| `resources-and-memory-management-principles.md` | Resource management |
| `data-serialization-and-interchange-principles.md` | Data handling |
| `command-execution-principles.md` | Command execution rules |

### 2. `.agent/skills/` - Additional Implementation Resources

These skills provide **additional techniques and patterns** to enhance implementation quality:

| Skill | Purpose |
|-------|---------|
| `sequential-thinking/SKILL.md` | Structured problem-solving approach |
| `frontend-design/SKILL.md` | Frontend design patterns and practices |
| `debugging-protocol/SKILL.md` | Systematic debugging methodology |

### 3. `.agent/workflows/` - Agent-Decided Implementation Workflows

These workflows are **optional** - agents decide when to apply them based on task complexity:

| Workflow | Purpose |
|----------|---------|
| `orchestrator.md` | Main workflow orchestration |
| `1-research.md` | Research phase workflow |
| `2-implement.md` | Implementation phase workflow |
| `3-integrate.md` | Integration phase workflow |
| `4-verify.md` | Verification phase workflow |
| `5-commit.md` | Commit phase workflow |
| `e2e-test.md` | End-to-end testing workflow |

### Pre-Task Checklist

Before starting any task:

1. [ ] Review relevant rules in `.agent/rules/` for the task type
2. [ ] Check if any skills in `.agent/skills/` apply to the task
3. [ ] Consider if a structured workflow from `.agent/workflows/` would help
4. [ ] Ensure understanding of mandatory principles before writing code

---

## Project Overview

Multi-tenant wedding invitation platform (`myshaqyru.kz`, customized from the Sakeenah template):

- **Frontend**: React 18 + Vite 6 + Tailwind CSS (Kazakh UI, monochrome theme, fixed background transitions, served as an SPA)
- **Backend**: Hono 4 REST API in `src/server/` (`api/index.js` as the single Vercel Serverless Function entrypoint in production; `src/server/server.js` on Bun locally)
- **Database**: Neon PostgreSQL with multi-tenant architecture (`pg` connection pool via `DATABASE_URL`)
- **Deployment**: Vercel (`vercel.json` rewrites `/api/(.*)` to `/api/index.js` and `/(.*)` to `/index.html`)

### URL Routing & Data Source

- Root `/` (when no UID is in URL or `localStorage`) shows the Coming Soon page (`MyShaqury.kz`).
- Invitations are opened via `/<uid>` (e.g., `/atyrau-toy-2026`) or legacy `/?uid=<uid>` with optional `?guest=<base64>`.
- There is **no static fallback config** (`src/config/config.js` was removed); all invitation data is fetched from Neon PostgreSQL via `/api/invitation/:uid`.

## Environment Variables

Local development uses `.env.local` (gitignored via `*.local` and automatically loaded by both Bun and Vite). Do **not** rely on `.dev.vars` (legacy Cloudflare Wrangler file, ignored by Bun).

| Variable              | Required | Scope    | Description                                                                                 |
| --------------------- | -------- | -------- | ------------------------------------------------------------------------------------------- |
| `DATABASE_URL`        | **Yes**  | Backend  | Neon PostgreSQL connection string (`postgresql://...?sslmode=require`)                      |
| `PORT`                | No       | Backend  | Local API server port (default: `3000`; `vite.config.js` `/api` proxy reads the same value) |
| `VITE_API_URL`        | No       | Frontend | Optional API origin override; leave unset so `/api/*` uses Vite proxy locally & Vercel in prod |
| `VITE_INVITATION_UID` | No       | Frontend | Optional default UID fallback; leave unset in prod so `/` renders the Coming Soon page      |

Pull variables from Vercel into `.env.local`:

```bash
vercel env pull .env.local
```

## Build, Lint, and Test Commands

### Development

```bash
bun run dev           # Run Vite client (5173, proxies /api -> 3000) and Hono API server (src/server/server.js on 3000)
bun run dev:client    # Start Vite dev server only (http://localhost:5173)
bun run dev:server    # Start Hono API server only (bun src/server/server.js on http://localhost:3000)
```

### Build and Lint

```bash
bun run build         # Production build with Vite (outputs to dist/)
bun run lint          # Run ESLint on all files
bun run lint:fix      # Run ESLint with auto-fix
bun run format        # Format files with Prettier
bun run preview       # Preview production build locally
```

### Deployment (Vercel + Neon PostgreSQL)

Production is hosted on **Vercel** with **Neon PostgreSQL**:

- `vercel.json` routes `/api/(.*)` to `/api/index.js` (Hono app) and all other routes to `/index.html` (SPA fallback).
- Production environment variables (`DATABASE_URL`) are configured in the Vercel project dashboard.
- Pushing to the connected Git branch deploys automatically, or deploy manually with Vercel CLI:

```bash
vercel                # Preview deployment
vercel --prod         # Production deployment
vercel dev            # Run full Vercel local emulation (optional alternative to bun run dev)
```

> **Note:** Legacy `deploy`, `cf:dev`, `cf:deploy`, and `cf:tail` scripts in `package.json` are unused remnants from the original Cloudflare Workers template.

### Testing (Vitest)

Vitest is configured via `vitest.config.js`:

```bash
bun run test          # Run all unit and E2E tests (mocked DB)
bun run test:watch    # Run Vitest in watch mode
bun run test:unit     # Run unit tests (src/server/**/*.spec.js)
bun run test:e2e      # Run API E2E tests (e2e/**/*.e2e.spec.js)
bun run test:coverage # Run tests with V8 coverage report
bunx vitest run path/to/file.spec.js  # Run a single test file
```

- Co-locate unit tests with source: `*.spec.js`, integration: `*.integration.spec.js`
- E2E tests live in `/e2e`

## Code Style Guidelines

### File Naming

- **All files**: `kebab-case.js` or `kebab-case.jsx`
- **Components**: `hero.jsx`, `events-card.jsx`
- **Hooks**: `use-config.js`, `use-invitation.js`

### Naming Conventions

| Type                | Convention           | Example                        |
| ------------------- | -------------------- | ------------------------------ |
| Components          | PascalCase           | `Hero`, `LandingPage`          |
| Functions/Variables | camelCase            | `formatEventDate`, `guestName` |
| Constants           | SCREAMING_SNAKE_CASE | `API_URL`, `ATTENDING`         |
| Hooks               | `use` prefix         | `useConfig`, `useInvitation`   |

### Imports

```javascript
// External dependencies first
import { useState, useEffect } from "react";
import { motion } from "framer-motion";
// Internal imports using @ alias (maps to src/)
import { useInvitation } from "@/features/invitation";
import { cn } from "@/lib/utils";
```

### Component Structure

```jsx
export default function ComponentName() {
  // 1. Hooks at the top
  const config = useConfig();
  const [state, setState] = useState(initialValue);
  // 2. Effects
  useEffect(() => {
    /* Side effects */
  }, [dependencies]);
  // 3. Event handlers
  const handleClick = () => {
    /* ... */
  };
  // 4. Render
  return (
    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
      {/* JSX content */}
    </motion.div>
  );
}
```

### Styling with Tailwind CSS

```javascript
import { cn } from "@/lib/utils";
// Use cn() helper for conditional classes
<div className={cn("flex items-center", isActive && "border-rose-500")} />;
```

### State Management

- **Local state**: React `useState`
- **Server state**: TanStack Query (`@tanstack/react-query`)
- **Global state**: React Context (`InvitationProvider`)

## Error Handling

1. **Never fail silently** - No empty catch blocks
2. **Fail fast** - Validate at system boundaries
3. **Provide context** - Include error codes for debugging
4. **Sanitize externally** - Don't expose internals to users

### Backend Error Response Format

```javascript
// Success
return c.json({ success: true, data: result });
// Error
return c.json(
  { success: false, error: "Message", code: "ERROR_CODE" },
  statusCode,
);
```

### HTTP Status Codes

`200` Success | `201` Created | `204` No Content | `400` Validation | `404` Not Found | `409` Conflict | `500` Server Error

## API Design (Hono)

### Request Validation with Zod

```javascript
import { zValidator } from "@hono/zod-validator";
import { z } from "zod";

const createWishSchema = z.object({
  name: z.string().min(1, "Name is required").max(100).trim(),
  message: z.string().min(1).max(500).trim(),
  attendance: z.enum(["ATTENDING", "NOT_ATTENDING", "MAYBE"]).default("MAYBE"),
});

api.post(
  "/:uid/wishes",
  zValidator("param", uidParamSchema),
  zValidator("json", createWishSchema),
  async (c) => {
    const { uid } = c.req.valid("param");
    const { name, message } = c.req.valid("json");
    // ...
  },
);
```

- Mount API routes under `/api` prefix
- Use resource-based URLs: `/api/:uid/wishes`
- Validate all inputs with Zod schemas

## Project Structure

**Feature-based organization for scalability** (vertical slices over horizontal layers):

```
api/
└── index.js                     # Single Vercel Serverless Function entrypoint (re-exports src/server/index.js)

src/
├── server/                      # Backend API (Hono — Vercel prod & local dev)
│   ├── features/                # Feature-based API routes
│   │   ├── invitation/          # GET /api/invitation/:uid
│   │   │   ├── routes.js
│   │   │   └── index.js
│   │   └── wishes/              # CRUD /api/:uid/wishes
│   │       ├── routes.js
│   │       └── index.js
│   ├── lib/
│   │   └── db-client.js         # Neon PostgreSQL Pool helper (reads process.env.DATABASE_URL)
│   ├── db/                      # SQL schema & migrations
│   │   ├── index.js
│   │   ├── schema.sql.example
│   │   └── migrations/
│   ├── index.js                 # Hono app definition
│   ├── server.js                # Local Node/Bun HTTP server entry (port 3000)
│   └── schemas.js               # Zod validation schemas
├── features/                    # Business features (vertical slices)
│   ├── invitation/              # Core invitation display & state
│   │   ├── components/          # Feature-specific components
│   │   │   ├── hero.jsx         # Hero section with couple info & countdown
│   │   │   ├── landing-page.jsx # Entry page with invitation open
│   │   │   └── main-content.jsx # Main invitation content wrapper
│   │   ├── hooks/
│   │   │   └── use-config.js    # Config accessor hook (DB-only, no static fallback)
│   │   ├── invitation-context.jsx  # Global invitation state & URL/localStorage UID sync
│   │   └── index.js             # Public exports
│   ├── wishes/                  # Guest wishes/RSVP
│   │   ├── components/
│   │   │   └── wishes.jsx       # Wishes marquee, modal, and RSVP form
│   │   └── index.js
│   ├── events/                  # Wedding events/agenda
│   │   ├── components/
│   │   │   ├── events.jsx       # Inverted dark events section
│   │   │   └── events-card.jsx  # Timeline event cards with Google Calendar modal
│   │   └── index.js
│   └── location/                # Venue and maps
│       ├── components/
│       │   └── location.jsx     # Map embed and details
│       └── index.js
├── components/                  # Shared UI components
│   ├── ui/                      # Reusable primitives (shadcn/ui)
│   │   └── marquee.jsx
│   └── layout/                  # Layout components
│       ├── layout.jsx           # App layout wrapper & audio controls
│       ├── bottom-bar.jsx       # Fixed bottom navigation bar
│       └── index.js
├── hooks/
│   └── use-audio.js             # Audio playback hook
├── lib/                         # Shared utilities
│   ├── utils.js                 # cn() helper for Tailwind
│   ├── api.js                   # Lightweight API helper
│   ├── base64.js                # Base64 encoding for guest names
│   ├── format-event-date.js     # Date formatting (Asia/Almaty, Kazakh months/days)
│   └── invitation-storage.js    # localStorage helpers (30-day TTL)
├── services/                    # Active API service layer
│   └── api.js                   # HTTP client for /api/* endpoints
├── app.jsx                      # Root app component (Coming Soon, background observer, views)
├── main.jsx                     # React entry point
└── index.css                    # Global styles & fixed background themes

vercel.json                      # Vercel rewrites (/api/* -> /api/index.js, /* -> /index.html)
vite.config.js                   # Vite config with /api proxy to local Hono server
functions/                       # Unused legacy Cloudflare Pages Functions remnant
```

### Feature Module Pattern

Each feature exports its public API via `index.js`:

```javascript
// features/invitation/index.js
export { InvitationProvider, useInvitation } from "./invitation-context";
export { useConfig } from "./hooks/use-config";
export { default as Hero } from "./components/hero";
export { default as LandingPage } from "./components/landing-page";
export { default as MainContent } from "./components/main-content";

// Usage in other files
import { useInvitation, useConfig } from "@/features/invitation";
import { Wishes } from "@/features/wishes";
```

## Key Dependencies

| Package                 | Purpose                 |
| ----------------------- | ----------------------- |
| `react`                 | UI framework            |
| `hono`                  | Backend API framework   |
| `@tanstack/react-query` | Server state management |
| `framer-motion`         | Animations              |
| `zod`                   | Schema validation       |
| `tailwindcss`           | Utility-first CSS       |
| `lucide-react`          | Icons                   |

## Additional Guidelines

This project has extensive AI agent rules in `.agent/rules/`. Key principles:

1. **Write idiomatic JavaScript/React code** - Follow community conventions
2. **Organize by feature, not layer** - Vertical slices over horizontal layers
3. **Test pyramid**: 70% unit, 20% integration, 10% E2E
4. **TDD cycle**: Red-Green-Refactor when adding new features
5. **Security**: Never expose stack traces or SQL queries to users

See `.agent/rules/` for guidelines on error handling, testing, API design, and project structure.
