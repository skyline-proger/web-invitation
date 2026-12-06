# API Reference

All API endpoints live under `/api` (served via `api/index.js` -> `src/server/index.js`), use Zod validation, and attach an `X-Request-Id` correlation header.

## Invitations

### GET `/api/invitation/:uid`

Retrieves an active invitation (`is_active = TRUE`) with localized copy and ordered agenda items. Preserves all legacy frontend keys alongside SaaS fields (`id`, `uid`, `event_type`, `template_id`, `is_active`, `event_date`, `content`).

| Parameter | Location | Description |
| --- | --- | --- |
| `uid` | path | Lowercase slug (`^[a-z0-9-]+$`, max 100 chars) |
| `lang` | query (optional) | `kz` or `ru` (defaults to `content.default_locale` -> `kz`) |

## Wishes / Family-Aware RSVP

### GET `/api/:uid/wishes`

Retrieves paginated **public** wishes (`is_public = TRUE`) for an active invitation.

| Parameter | Default | Description |
| --- | --- | --- |
| `limit` | `50` | Max `100` |
| `offset` | `0` | Non-negative offset |

### POST `/api/:uid/wishes` (and flat alias `POST /api/wishes`)

Creates a family-aware wish/RSVP. Supports canonical fields and legacy aliases (`name`, `attendance`). For `POST /api/wishes`, pass `uid` (or `invitation_uid`) in the JSON body.

| Field | Rules |
| --- | --- |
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

### DELETE `/api/:uid/wishes/:id`

Deletes a wish by numeric `id` scoped to `:uid` (admin operation).

### GET `/api/:uid/stats`

Returns RSVP counts (including private RSVPs) and family headcounts (`Cache-Control: no-store`): `attending`, `not_attending`, `maybe`, `total`, `attending_adults`, `attending_children`, `attending_guests`.

### GET `/api/:uid/guests`

Host endpoint returning all guest responses/wishes — including private (`is_public = FALSE`) entries — ordered newest first (`Cache-Control: no-store`). Public `GET /api/:uid/wishes` continues hiding private wishes.

| Parameter | Default | Description |
| --- | --- | --- |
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

`200` OK / Idempotent Replay | `201` Created | `400` Validation Error | `404` Not Found / Inactive | `409` Duplicate Wish | `429` Rate Limited | `500` Server Error
