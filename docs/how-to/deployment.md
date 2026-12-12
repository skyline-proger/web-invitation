# Deployment Guide — MyShaqyru.kz

MyShaqyru.kz deploys as a **React 18 + Vite SPA** paired with a **single Hono Serverless Function** (`api/index.js` -> `src/server/index.js`) on **Vercel**, backed by **Neon PostgreSQL**.

## Prerequisites

- [Bun](https://bun.sh) installed locally (`bun` only — never `npm` or `yarn`)
- A [Neon PostgreSQL](https://neon.tech) database (`sslmode=require`)
- A [Vercel](https://vercel.com) project connected to this repository

## Environment Variables

Configure these in **Vercel Project Settings -> Environment Variables** (and in `.env.local` for local development; never commit `.env.local`):

| Variable | Required | Scope | Example / Notes |
| :--- | :---: | :---: | :--- |
| `DATABASE_URL` | Yes | Backend | `postgresql://<user>:<password>@<neon-pooler-host>/<db>?sslmode=require` |
| `ADMIN_SECRET` | Prod | Backend | Long random secret unlocking `/admin` Operator Studio (fail-closed `503` if unset) |
| `ADMIN_SESSION_SECRET` | No | Backend | Optional dedicated HMAC cookie signing secret (derived from `ADMIN_SECRET` by default) |
| `ADMIN_SESSION_TTL_HOURS` | No | Backend | Operator session cookie lifetime in hours (`1–168`, default `24`) |
| `VITE_WHATSAPP_PHONE` | Prod | Frontend | Digits only, e.g. `77011234567` (used by landing page order CTAs) |
| `ALLOWED_ORIGINS` | No | Backend | Optional comma-separated extra CORS origins beyond `myshaqyru.kz` and `*.vercel.app` |
| `PORT` | No | Local | Local Hono dev port (default `3000`, proxied by `vite.config.js`) |
| `VITE_API_URL` | No | Frontend | Leave unset to use Vite `/api` proxy locally and Vercel `/api/*` in prod |
| `VITE_INVITATION_UID` | No | Frontend | Leave unset in prod so `/` serves the showcase landing page |

## Database Setup & Migrations

Run idempotent migrations against your Neon database (using `DATABASE_URL` from `.env.local` or your shell environment):

```bash
bun run db:migrate      # Applies idempotent PostgreSQL migrations
bun run db:seed:demo    # Seeds/resets demo, demo-uzatu, demo-sundet (never touches client rows)
```

## Vercel Routing (`vercel.json`)

- `/api/(.*)` -> `/api/index.js` (single consolidated Hono serverless function)
- `/:uid([a-z0-9-]+)` for social/messenger crawlers (WhatsApp, Telegram, Instagram, Facebook, VK, Applebot, Viber) -> `/api/og/:uid` (server-rendered Open Graph preview cards)
- `/(.*)` -> `/index.html` (SPA fallback for browsers)

## Verification Before Deploy

```bash
bun run lint
bun run test
bun run build
```

Push to `main` (or run `vercel --prod`) to deploy automatically.
