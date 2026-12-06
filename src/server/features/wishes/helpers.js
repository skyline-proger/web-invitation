/**
 * Pure helpers for Wishes / RSVP formatting and privacy-preserving rate-limit hashing.
 */

import crypto from "node:crypto";

export const RATE_LIMIT_MAX_SUBMISSIONS = 5;
export const RATE_LIMIT_WINDOW_MINUTES = 15;
export const PUBLIC_STATS_DEMO_UID = "demo";

/**
 * Check whether an invitation UID is a public demo preview (`demo` or `demo-*`).
 * Demo invitations bypass `stats_token` verification on host stats/guests endpoints.
 * @param {unknown} uid
 * @returns {boolean}
 */
export function isPublicStatsDemoUid(uid) {
  if (typeof uid !== "string") {
    return false;
  }
  const normalized = uid.trim().toLowerCase();
  return (
    normalized === PUBLIC_STATS_DEMO_UID ||
    normalized.startsWith(`${PUBLIC_STATS_DEMO_UID}-`)
  );
}

const IDEMPOTENCY_KEY_PATTERN = /^[a-zA-Z0-9_-]{8,64}$/;

/**
 * Format a wish DB row exposing both canonical SaaS fields and legacy aliases.
 * @param {object} row
 */
export function formatWishRow(row) {
  const guestName = row.guest_name ?? row.name ?? "";
  const attendanceStatus = row.attendance_status ?? row.attendance ?? "MAYBE";

  return {
    id: row.id,
    invitation_id: row.invitation_id,
    guest_name: guestName,
    name: guestName,
    attendance_status: attendanceStatus,
    attendance: attendanceStatus,
    adults_count: Number(row.adults_count ?? 1),
    children_count: Number(row.children_count ?? 0),
    message: row.message ?? "",
    is_public: row.is_public !== false,
    created_at:
      row.created_at instanceof Date
        ? row.created_at.toISOString()
        : row.created_at,
  };
}

/**
 * Extract an optional client idempotency key from body or X-Idempotency-Key header.
 * @param {import('hono').Context} c
 * @param {string|undefined} bodyKey
 * @returns {string|null}
 */
export function extractIdempotencyKey(c, bodyKey) {
  const candidate =
    bodyKey || c.req?.header?.("x-idempotency-key")?.trim() || null;
  if (!candidate || !IDEMPOTENCY_KEY_PATTERN.test(candidate)) {
    return null;
  }
  return candidate;
}

/**
 * Compute a non-PII SHA-256 hash of client IP scoped to an invitation ID
 * for serverless-safe sliding-window rate limiting.
 * Returns null when no proxy IP header is present (e.g., local unit tests).
 * @param {import('hono').Context} c
 * @param {string} invitationId
 * @returns {string|null}
 */
export function computeSubmitterHash(c, invitationId) {
  const forwardedFor = c.req?.header?.("x-forwarded-for");
  const rawIp =
    forwardedFor?.split(",")[0]?.trim() ||
    c.req?.header?.("x-real-ip")?.trim() ||
    c.req?.header?.("cf-connecting-ip")?.trim() ||
    "";

  if (!rawIp) {
    return null;
  }

  return crypto
    .createHash("sha256")
    .update(`${invitationId}:${rawIp}`)
    .digest("hex");
}

/**
 * Format RSVP attendance + headcount aggregation stats.
 * Preserves legacy row-count keys and adds family headcount totals.
 * @param {object} row
 */
export function formatStatsRow(row = {}) {
  const attendingAdults = Number(row.attending_adults ?? 0);
  const attendingChildren = Number(row.attending_children ?? 0);
  const attendingGuests =
    row.attending_guests !== undefined
      ? Number(row.attending_guests)
      : attendingAdults + attendingChildren;

  return {
    attending: String(row.attending ?? 0),
    not_attending: String(row.not_attending ?? 0),
    maybe: String(row.maybe ?? 0),
    total: String(row.total ?? 0),
    attending_adults: attendingAdults,
    attending_children: attendingChildren,
    attending_guests: attendingGuests,
  };
}

/**
 * Extract host stats access key from `?key=` query parameter or `x-stats-key` header.
 * @param {import('hono').Context} c
 * @returns {string}
 */
export function extractStatsKey(c) {
  const queryKey = c.req?.query?.("key")?.trim();
  if (queryKey) {
    return queryKey;
  }
  return c.req?.header?.("x-stats-key")?.trim() || "";
}

/**
 * Constant-time comparison for per-invitation host stats access tokens.
 * @param {unknown} providedKey
 * @param {unknown} expectedToken
 * @returns {boolean}
 */
export function verifyStatsToken(providedKey, expectedToken) {
  if (typeof providedKey !== "string" || typeof expectedToken !== "string") {
    return false;
  }

  const trimmedProvided = providedKey.trim();
  const trimmedExpected = expectedToken.trim();
  if (!trimmedProvided || !trimmedExpected) {
    return false;
  }

  const providedBuffer = Buffer.from(trimmedProvided, "utf8");
  const expectedBuffer = Buffer.from(trimmedExpected, "utf8");

  if (providedBuffer.length !== expectedBuffer.length) {
    return false;
  }

  return crypto.timingSafeEqual(providedBuffer, expectedBuffer);
}
