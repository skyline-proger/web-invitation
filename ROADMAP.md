# MyShaqyru.kz — Product Roadmap (Milestones 2–4)

> **Milestone 1** (P0 security, WhatsApp OG previews/SEO, and dead-code hygiene) is tracked in the active `PLAN.md` and ships before this backlog.

---

## Milestone 2: Internal Operator Studio (`/admin`) & Invitation CRUD

**Goal:** Eliminate raw SQL onboarding so incoming WhatsApp orders can be assembled, previewed, and delivered in under 10 minutes with a single click.

### Scope
1. **Operator Authentication & Sessions**
   - Use the existing `users` table (`src/server/db/schema.sql`) with an `admin` role or env-bootstrapped operator account.
   - Password hashing (Argon2id/scrypt) + `HttpOnly; Secure; SameSite=Lax` signed session cookie with strict login rate limiting (`5 attempts / 15 min`).
   - Middleware protecting all `/api/admin/*` routes (`401`/`403` fail-closed).
2. **Invitation & Agenda CRUD API (`src/server/features/admin/`)**
   - `GET /api/admin/invitations` — list/search client invitations with status (`is_active`), template, event date, and RSVP counts.
   - `POST /api/admin/invitations` — create invitation with Zod-validated bilingual `content` JSONB + auto-generated `stats_token`.
   - `PATCH /api/admin/invitations/:uid` — update copy, template, event date, venue/maps, media URLs, or toggle `is_active`.
   - `PUT /api/admin/invitations/:uid/agenda` — replace/reorder localized agenda items transactionally.
   - `POST /api/admin/invitations/:uid/rotate-stats-token` — regenerate host magic key if leaked.
   - `DELETE /api/admin/invitations/:uid` — soft-deactivate or hard-delete test records safely.
3. **Database Migration Tracking**
   - Add a `schema_migrations` table in `src/server/db/migrate.js` so numbered migrations execute once and record applied versions.
   - Remove legacy orphaned `001-add-unique-wish-constraint.sql` once superseded cleanly.
4. **Internal Operator Studio UI (`/admin`)**
   - Mobile/desktop-friendly form wizard: event type (`wedding`, `kyz_uzatu`, `sundet_toy`, `tusau_keser`, `jubilee`, `betashar`), slug generator, template selector, KZ/RU fields, venue + 2GIS/Google Maps embed helper, and ordered agenda editor.
   - Live preview frame + one-click copy buttons for:
     - Public guest URL (`https://myshaqyru.kz/<uid>`)
     - Private host stats magic URL (`https://myshaqyru.kz/<uid>/stats?key=<stats_token>`)

### Exit Criteria
- New client invitation can be created, edited, deactivated, and verified end-to-end via `/admin` without running manual SQL.
- All `/api/admin/*` endpoints covered by Zod validation + auth/multi-tenant unit and E2E tests.

---

## Milestone 3: Media Uploads, Curated Audio & Host Power Tools

**Goal:** Remove external hosting fragility (`archive.org`, manual image URLs) and upgrade the host dashboard into a complete event-day companion.

### Scope
1. **Object Storage Upload Pipeline (Vercel Blob or Cloudflare R2)**
   - Authenticated presigned upload endpoint (`POST /api/admin/media/upload`) with strict MIME allowlist (`image/webp`, `image/jpeg`, `image/png`, `audio/mpeg`), size caps, and automatic WebP optimization for couple hero photos, secondary photos, and custom WhatsApp OG cards.
2. **Self-Hosted Curated Kazakh Audio Library**
   - Replace the third-party `archive.org` fallback in `src/hooks/use-audio.js` and `seed-demo.sql` with 5–8 licensed/royalty-free Kazakh & instrumental tracks served from Vercel Blob/R2, selectable directly in `/admin` (plus custom MP3 upload).
3. **Host Dashboard v2 (`/:uid/stats`)**
   - **Wish moderation:** Wire authenticated delete (`DELETE /api/:uid/wishes/:id` with `X-Stats-Key`) and public/private visibility toggle (`PATCH /api/:uid/wishes/:id`) directly into each guest row with confirmation UI.
   - **Personalized Guest Link Generator tab:** Paste a list of VIP guest names -> generate `?guest=<base64>` links with one-click copy and pre-filled WhatsApp share buttons (retiring CLI `generate-links-example.js`).
   - **Wishes pagination:** Preserve `pagination` in `fetchWishes()` (`src/services/api.js`) and add "Load more" so invitations with >50 wishes show all public entries.
4. **Guest RSVP Update Flow & Optional Kaspi/Gift Block**
   - Allow guests who already submitted (via local receipt token or host link) to update attendance or family headcount instead of hitting a dead-end `409 DUPLICATE_WISH`.
   - Render `content.banks` (Kaspi / bank gift details) cleanly across templates when populated (hidden when empty).

### Exit Criteria
- Zero external third-party audio hotlinks remain in production defaults or seeds.
- Hosts can moderate spam wishes and generate personalized WhatsApp links entirely from `/:uid/stats`.

---

## Milestone 4: Bilingual Invitations (KZ/RU), Analytics & Self-Serve Scale

**Goal:** Deliver full Kazakh/Russian parity inside invitations, reduce template maintenance cost, add lightweight funnel telemetry, and optionally open self-serve checkout.

### Scope
1. **Full Bilingual Invitations (`ҚАЗ / РУС`)**
   - Add an in-invitation language toggle wired to `InvitationProvider` -> `GET /api/invitation/:uid?lang=kz|ru` (defaulting to `content.default_locale`).
   - Localize all shared template strings (`use-wishes-rsvp.js`, `invitation-meta.js`, `format-event-date.js`, template section headings/buttons) and retire the legacy `isJakartaTime` parameter.
   - Extract shared RSVP form & wish-modal primitives to cut the ~62 KB duplication across `src/templates/*/wishes.jsx`.
2. **Lightweight Conversion & Open Analytics**
   - Privacy-safe invitation view counter (`POST /api/:uid/events/view` with bot filtering / dedup) surfaced as an "Opens vs. RSVPs" conversion card in `/:uid/stats`.
3. **Verification & CI Maturity**
   - Add jsdom/React component tests for interactive critical paths (`HostStatsPage` 403/delete/CSV, `useWishesRsvp` submission/dedup).
   - Add a GitHub Actions workflow running `bun run lint`, `bun run test`, `bun run build`, and migration smoke tests against a disposable Neon branch.
4. **Optional Self-Serve Checkout (`/create`)**
   - When order volume outgrows WhatsApp concierge, expose a public subset of the Milestone 2 builder at `/create`: live draft preview (`is_active = FALSE`) -> Kaspi Pay / payment confirmation -> automatic activation + WhatsApp/email delivery of guest & host links.
