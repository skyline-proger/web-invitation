/**
 * Wishes / RSVP data access & domain orchestration shared across routes.
 */

import {
  isPublicStatsDemoUid,
  RATE_LIMIT_MAX_SUBMISSIONS,
  RATE_LIMIT_WINDOW_MINUTES,
  computeSubmitterHash,
  extractIdempotencyKey,
  formatStatsRow,
  formatWishRow,
  verifyStatsToken,
} from "./helpers.js";

const WISH_SELECT_COLUMNS = `
  id, invitation_id, guest_name, attendance_status,
  adults_count, children_count, message, is_public, created_at
`;

/**
 * Resolve an active invitation's UUID from its public slug UID.
 * @param {import('pg').Pool} pool
 * @param {string} uid
 * @returns {Promise<{id: string, uid: string}|null>}
 */
export async function resolveActiveInvitation(pool, uid) {
  const result = await pool.query(
    "SELECT id, uid FROM invitations WHERE uid = $1 AND is_active = TRUE",
    [uid],
  );
  return result.rows[0] || null;
}

/**
 * Create a family-aware wish/RSVP with idempotency, rate-limiting, and
 * case-insensitive duplicate guest protection.
 * @param {import('hono').Context} c
 * @param {import('pg').Pool} pool
 * @param {string} uid
 * @param {object} payload - Validated createWishSchema payload
 */
export async function createWishForUid(c, pool, uid, payload) {
  const invitation = await resolveActiveInvitation(pool, uid);
  if (!invitation) {
    return {
      ok: false,
      status: 404,
      error: "Invitation not found",
      code: "NOT_FOUND",
    };
  }

  const invitationId = invitation.id;
  const idempotencyKey = extractIdempotencyKey(c, payload.idempotency_key);

  // 1. Idempotency replay check: absorb double-taps / retries cleanly
  if (idempotencyKey) {
    const replay = await pool.query(
      `SELECT ${WISH_SELECT_COLUMNS}
       FROM wishes
       WHERE invitation_id = $1 AND idempotency_key = $2`,
      [invitationId, idempotencyKey],
    );
    if (replay.rows.length > 0) {
      return {
        ok: true,
        status: 200,
        data: formatWishRow(replay.rows[0]),
        deduplicated: true,
      };
    }
  }

  // 2. Sliding-window rate limit per hashed IP + invitation
  const submitterHash = computeSubmitterHash(c, invitationId);
  if (submitterHash) {
    const rateResult = await pool.query(
      `SELECT COUNT(*)::int AS recent_count
       FROM wishes
       WHERE invitation_id = $1
         AND submitter_hash = $2
         AND created_at >= CURRENT_TIMESTAMP - ($3::int * INTERVAL '1 minute')`,
      [invitationId, submitterHash, RATE_LIMIT_WINDOW_MINUTES],
    );

    const recentCount = Number(rateResult.rows[0]?.recent_count ?? 0);
    if (recentCount >= RATE_LIMIT_MAX_SUBMISSIONS) {
      return {
        ok: false,
        status: 429,
        error: "Too many submissions. Please try again later.",
        code: "RATE_LIMITED",
      };
    }
  }

  // 3. Case-insensitive trimmed duplicate guest guard
  const existingGuest = await pool.query(
    `SELECT id FROM wishes
     WHERE invitation_id = $1
       AND LOWER(BTRIM(guest_name)) = LOWER(BTRIM($2))`,
    [invitationId, payload.guest_name],
  );

  if (existingGuest.rows.length > 0) {
    return {
      ok: false,
      status: 409,
      error:
        "You have already submitted a wish. Each guest can only send one wish.",
      code: "DUPLICATE_WISH",
    };
  }

  // 4. Persist wish with UTC timestamp
  try {
    const inserted = await pool.query(
      `INSERT INTO wishes (
          invitation_id, guest_name, attendance_status,
          adults_count, children_count, message,
          is_public, idempotency_key, submitter_hash
       )
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)
       RETURNING ${WISH_SELECT_COLUMNS}`,
      [
        invitationId,
        payload.guest_name,
        payload.attendance_status,
        payload.adults_count,
        payload.children_count,
        payload.message,
        payload.is_public,
        idempotencyKey,
        submitterHash,
      ],
    );

    return {
      ok: true,
      status: 201,
      data: formatWishRow(inserted.rows[0]),
      deduplicated: false,
    };
  } catch (error) {
    // Handle concurrent race on unique indexes (double-tap arriving simultaneously)
    if (error.code === "23505") {
      if (idempotencyKey) {
        const winner = await pool.query(
          `SELECT ${WISH_SELECT_COLUMNS}
           FROM wishes
           WHERE invitation_id = $1 AND idempotency_key = $2`,
          [invitationId, idempotencyKey],
        );
        if (winner.rows.length > 0) {
          return {
            ok: true,
            status: 200,
            data: formatWishRow(winner.rows[0]),
            deduplicated: true,
          };
        }
      }

      return {
        ok: false,
        status: 409,
        error:
          "You have already submitted a wish. Each guest can only send one wish.",
        code: "DUPLICATE_WISH",
      };
    }

    throw error;
  }
}

/**
 * Resolve an active invitation's UUID and stats access token for host endpoints.
 * @param {import('pg').Pool} pool
 * @param {string} uid
 * @returns {Promise<{id: string, uid: string, stats_token?: string}|null>}
 */
async function resolveHostInvitation(pool, uid) {
  const result = await pool.query(
    "SELECT id, uid, stats_token FROM invitations WHERE uid = $1 AND is_active = TRUE",
    [uid],
  );
  return result.rows[0] || null;
}

/**
 * Resolve and authorize host stats/guests/moderation access for an invitation.
 * Public demos (`uid === "demo"` or `uid.startsWith("demo-")`) bypass token verification
 * only when `allowDemoBypass` is true (read-only stats/guests); mutating operations
 * must always require a valid `stats_token`.
 * @param {import('pg').Pool} pool
 * @param {string} uid
 * @param {string} [accessKey]
 * @param {{ allowDemoBypass?: boolean }} [options]
 */
async function authorizeHostAccess(
  pool,
  uid,
  accessKey = "",
  { allowDemoBypass = true } = {},
) {
  const invitation = await resolveHostInvitation(pool, uid);
  if (!invitation) {
    return {
      ok: false,
      status: 404,
      error: "Invitation not found",
      code: "NOT_FOUND",
    };
  }

  const bypassForDemo = allowDemoBypass && isPublicStatsDemoUid(uid);
  if (!bypassForDemo && !verifyStatsToken(accessKey, invitation.stats_token)) {
    return {
      ok: false,
      status: 403,
      error: "Invalid or missing stats access key",
      code: "FORBIDDEN",
    };
  }

  return { ok: true, invitation };
}

/**
 * Delete a wish scoped to an active invitation after verifying the host's `stats_token`.
 * Never bypasses auth for `demo`/`demo-*` so anonymous callers cannot wipe demo RSVPs.
 * @param {import('pg').Pool} pool
 * @param {string} uid
 * @param {number} wishId
 * @param {string} [accessKey]
 */
export async function deleteWishForUid(pool, uid, wishId, accessKey = "") {
  const auth = await authorizeHostAccess(pool, uid, accessKey, {
    allowDemoBypass: false,
  });
  if (!auth.ok) {
    return auth;
  }

  const result = await pool.query(
    `DELETE FROM wishes
     WHERE id = $1
       AND invitation_id = $2
     RETURNING id`,
    [wishId, auth.invitation.id],
  );

  if (result.rows.length === 0) {
    return {
      ok: false,
      status: 404,
      error: "Wish not found",
      code: "NOT_FOUND",
    };
  }

  return {
    ok: true,
    status: 200,
    message: "Wish deleted",
  };
}

/**
 * Fetch attendance + family headcount stats for an active invitation.
 * Includes private RSVPs so hosts get accurate guest counts.
 * @param {import('pg').Pool} pool
 * @param {string} uid
 * @param {string} [accessKey]
 */
export async function getStatsForUid(pool, uid, accessKey = "") {
  const auth = await authorizeHostAccess(pool, uid, accessKey);
  if (!auth.ok) {
    return auth;
  }

  const result = await pool.query(
    `SELECT
        COUNT(*) FILTER (WHERE attendance_status = 'ATTENDING') AS attending,
        COUNT(*) FILTER (WHERE attendance_status = 'NOT_ATTENDING') AS not_attending,
        COUNT(*) FILTER (WHERE attendance_status = 'MAYBE') AS maybe,
        COUNT(*) AS total,
        COALESCE(SUM(adults_count) FILTER (WHERE attendance_status = 'ATTENDING'), 0)::int AS attending_adults,
        COALESCE(SUM(children_count) FILTER (WHERE attendance_status = 'ATTENDING'), 0)::int AS attending_children,
        COALESCE(SUM(adults_count + children_count) FILTER (WHERE attendance_status = 'ATTENDING'), 0)::int AS attending_guests
     FROM wishes
     WHERE invitation_id = $1`,
    [auth.invitation.id],
  );

  return {
    ok: true,
    status: 200,
    data: formatStatsRow(result.rows[0]),
  };
}

/**
 * Fetch full guest/RSVP list for hosts (includes private `is_public = FALSE` rows).
 * Public feed (`GET /api/:uid/wishes`) continues hiding private wishes.
 * @param {import('pg').Pool} pool
 * @param {string} uid
 * @param {{ limit?: number, offset?: number, status?: string, key?: string }} [options]
 */
export async function getHostWishesForUid(pool, uid, options = {}) {
  const { limit = 500, offset = 0, status, key = "" } = options;

  const auth = await authorizeHostAccess(pool, uid, key);
  if (!auth.ok) {
    return auth;
  }

  const invitation = auth.invitation;

  const filterSql = status
    ? "WHERE invitation_id = $1 AND attendance_status = $2"
    : "WHERE invitation_id = $1";
  const filterParams = status ? [invitation.id, status] : [invitation.id];
  const limitParamIndex = filterParams.length + 1;
  const offsetParamIndex = filterParams.length + 2;

  const [listResult, countResult] = await Promise.all([
    pool.query(
      `SELECT ${WISH_SELECT_COLUMNS}
       FROM wishes
       ${filterSql}
       ORDER BY created_at DESC, id DESC
       LIMIT $${limitParamIndex} OFFSET $${offsetParamIndex}`,
      [...filterParams, limit, offset],
    ),
    pool.query(
      `SELECT COUNT(*) AS count
       FROM wishes
       ${filterSql}`,
      filterParams,
    ),
  ]);

  return {
    ok: true,
    status: 200,
    data: listResult.rows.map(formatWishRow),
    pagination: {
      total: parseInt(countResult.rows[0]?.count ?? "0", 10),
      limit,
      offset,
    },
  };
}
