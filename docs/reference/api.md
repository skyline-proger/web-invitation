# API Reference

All API endpoints live under `/api` (served via `api/index.js` -> `src/server/index.js`), use Zod validation, enforce an explicit CORS origin allowlist (`myshaqyru.kz`, `*.vercel.app`, `localhost`, plus `ALLOWED_ORIGINS`), and attach an `X-Request-Id` correlation header.

## Invitations & Link Previews

### GET `/api/invitation/:uid`

Retrieves an active invitation (`is_active = TRUE`) with localized copy and ordered agenda items. Never exposes `stats_token`.

| Parameter | Location | Description |
| :--- | :--- | :--- |
| `uid` | path | Lowercase slug (`^[a-z0-9-]+$`, max 100 chars) |
| `lang` | query (optional) | `kz` or `ru` (defaults to `content.default_locale` -> `kz`) |
| `preview` | query (optional) | `1` or `true` — when paired with a valid `ms_admin_session` cookie, also returns draft (`is_active = FALSE`) invitations with `Cache-Control: no-store` |

### GET `/api/og/:uid`

Returns minimal HTML5 with escaped Open Graph and Twitter Card tags for WhatsApp, Telegram, Instagram, and other link crawlers (routed automatically from `/:uid` via `vercel.json` User-Agent matching).

- Active invitation: `200 text/html` (`Cache-Control: public, s-maxage=300, stale-while-revalidate=600`), falling back from missing/placeholder images to `/brand/logo-icon-emerald-card.png`.
- Missing/inactive invitation: `404 text/html` (`Cache-Control: no-store`) with default brand OG metadata.

## Wishes / Family-Aware RSVP

### GET `/api/:uid/wishes`

Retrieves paginated **public** wishes (`is_public = TRUE`) for an active invitation.

| Parameter | Default | Description |
| :--- | :--- | :--- |
| `limit` | `50` | Max `100` |
| `offset` | `0` | Non-negative offset |

### POST `/api/:uid/wishes` (and flat alias `POST /api/wishes`)

Creates a family-aware wish/RSVP. Supports canonical fields and legacy aliases (`name`, `attendance`). For `POST /api/wishes`, pass `uid` (or `invitation_uid`) in the JSON body.

| Field | Rules |
| :--- | :--- |
| `guest_name` / `name` | Required, trimmed, 1–100 chars (case-insensitive unique per invitation -> `409 DUPLICATE_WISH`) |
| `message` | Required, trimmed, 1–500 chars |
| `attendance_status` / `attendance` | `ATTENDING`, `NOT_ATTENDING`, or `MAYBE` (default: `MAYBE`) |
| `adults_count` | Integer `0–20` (default: `1`; coerced to `0` when `NOT_ATTENDING`) |
| `children_count` | Integer `0–20` (default: `0`; coerced to `0` when `NOT_ATTENDING`) |
| `is_public` | Boolean (default: `true`) |
| `idempotency_key` (or `X-Idempotency-Key` header) | Optional `8–64` alphanumeric/`-`/`_` token; duplicate replays return `200` with the existing row |

Rate limit: max 5 submissions per hashed client IP per 15 minutes per invitation (`429 RATE_LIMITED`).

### GET `/api/:uid/wishes/check/:name`

Case-insensitive check returning `{ success: true, hasSubmitted: boolean }`.

## Host Endpoints (Protected by `stats_token`)

All host endpoints set `Cache-Control: no-store` and verify the invitation's `stats_token` in constant time via the `X-Stats-Key` header (recommended; `?key=` query parameter is also accepted for compatibility).

### DELETE `/api/:uid/wishes/:id`

Deletes a wish by numeric `id` scoped to `:uid`.
- **Auth:** Always requires a valid `X-Stats-Key` (`stats_token`), **including for `demo` / `demo-*` UIDs** (`403 FORBIDDEN` when missing or invalid).

### GET `/api/:uid/stats`

Returns RSVP counts (including private RSVPs) and family headcounts: `attending`, `not_attending`, `maybe`, `total`, `attending_adults`, `attending_children`, `attending_guests`.
- **Auth:** Requires valid `X-Stats-Key` (`stats_token`). Public demos (`demo`, `demo-*`) bypass token checks for read-only previews.

### GET `/api/:uid/guests`

Returns all guest responses/wishes — including private (`is_public = FALSE`) entries — ordered newest first.
- **Auth:** Requires valid `X-Stats-Key` (`stats_token`). Public demos (`demo`, `demo-*`) bypass token checks for read-only previews.

| Parameter | Default | Description |
| :--- | :--- | :--- |
| `limit` | `500` | Max `1000` |
| `offset` | `0` | Non-negative offset |
| `status` | _(none)_ | Optional filter: `ATTENDING`, `NOT_ATTENDING`, or `MAYBE` |

## Operator Admin Endpoints (`/api/admin/*`)

All `/api/admin/*` responses set `Cache-Control: no-store`, validate `Origin` on mutating requests (`403 FORBIDDEN_ORIGIN`), and protect `/api/admin/invitations*` with a stateless HMAC-SHA256 `HttpOnly; SameSite=Lax; Path=/api` session cookie (`ms_admin_session`, `Secure` on HTTPS/prod).

### Auth (`POST /api/admin/auth/login`, `POST /api/admin/auth/logout`, `GET /api/admin/auth/session`)

- `POST /api/admin/auth/login` — verifies `{ secret }` against `ADMIN_SECRET` in constant time (`503 ADMIN_NOT_CONFIGURED` if unset). Rate-limited via PostgreSQL `admin_login_attempts` to **5 failed attempts / 15 minutes** per salted IP hash (`429 RATE_LIMITED`).
- `GET /api/admin/auth/session` — returns `{ authenticated, configured, expiresAt? }`.
- `POST /api/admin/auth/logout` — clears `ms_admin_session`.

### Invitation & Agenda CRUD (requires valid `ms_admin_session` cookie)

| Endpoint | Behavior |
| :--- | :--- |
| `GET /api/admin/invitations` | List/search active & draft invitations (`q`, `event_type`, `template_id`, `is_active`, `limit`, `offset`) with RSVP totals and `stats_token` |
| `POST /api/admin/invitations` | Transactionally create invitation + optional initial `agenda` items; rejects reserved slugs (`400`) and duplicates (`409 UID_ALREADY_EXISTS`) |
| `GET /api/admin/invitations/:uid` | Fetch full invitation detail (active or draft) with raw bilingual `content`, ordered `agenda`, `stats_token`, and RSVP summary |
| `PATCH /api/admin/invitations/:uid` | Partially update metadata, `is_active`, or `content` JSONB (deep-merges nested locales/maps/media) |
| `PUT /api/admin/invitations/:uid/agenda` | Transactionally replace & reorder localized agenda items (`sort_order` normalized `1..N`) |
| `POST /api/admin/invitations/:uid/rotate-stats-token` | Regenerate 32-char hex host `stats_token` |
| `DELETE /api/admin/invitations/:uid` | Soft-deactivate (`is_active = FALSE`) by default; `?hard=true` permanently deletes non-demo records (`400 PROTECTED_DEMO` for `demo`/`demo-*`) |

## Error Envelope & Status Codes

```json
{
  "success": false,
  "error": "Message",
  "code": "ERROR_CODE",
  "correlationId": "uuid"
}
```

`200` OK / Idempotent Replay | `201` Created | `400` Validation Error | `403` Forbidden | `404` Not Found / Inactive | `409` Duplicate Wish | `429` Rate Limited | `500` Server Error
