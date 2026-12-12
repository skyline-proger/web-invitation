# API Reference

All API endpoints live under `/api` (served via `api/index.js` -> `src/server/index.js`), use Zod validation, enforce an explicit CORS origin allowlist (`myshaqyru.kz`, `*.vercel.app`, `localhost`, plus `ALLOWED_ORIGINS`), and attach an `X-Request-Id` correlation header.

## Invitations & Link Previews

### GET `/api/invitation/:uid`

Retrieves an active invitation (`is_active = TRUE`) with localized copy and ordered agenda items. Never exposes `stats_token`.

| Parameter | Location | Description |
| :--- | :--- | :--- |
| `uid` | path | Lowercase slug (`^[a-z0-9-]+$`, max 100 chars) |
| `lang` | query (optional) | `kz` or `ru` (defaults to `content.default_locale` -> `kz`) |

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
