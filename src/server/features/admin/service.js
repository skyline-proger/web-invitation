/**
 * Admin Invitation & Agenda CRUD persistence layer (PostgreSQL).
 */

import { formatAgendaRow, normalizeDateOnly } from "../invitation/mapper.js";
import {
  deepMergeContent,
  formatAdminInvitationDetail,
  formatAdminInvitationSummary,
  generateStatsToken,
  isProtectedDemoUid,
  normalizeAgendaItems,
} from "./helpers.js";

const INVITATION_SELECT_COLUMNS = `
  id, uid, owner_id, event_type, template_id, is_active, stats_token,
  TO_CHAR(event_date, 'YYYY-MM-DD') AS event_date,
  content, created_at, updated_at
`;

const AGENDA_SELECT_COLUMNS = `
  id, sort_order,
  TO_CHAR(event_date, 'YYYY-MM-DD') AS event_date,
  time_label, start_time, end_time,
  title, description, location, address
`;

/**
 * Run a multi-statement DB mutation inside an explicit PostgreSQL transaction.
 * @template T
 * @param {import('pg').Pool} pool
 * @param {(client: import('pg').PoolClient | import('pg').Pool) => Promise<T>} callback
 * @returns {Promise<T>}
 */
export async function withTransaction(pool, callback) {
  if (typeof pool.connect !== "function") {
    return callback(pool);
  }

  const client = await pool.connect();
  try {
    await client.query("BEGIN");
    const result = await callback(client);
    await client.query("COMMIT");
    return result;
  } catch (error) {
    await client.query("ROLLBACK").catch(() => {});
    throw error;
  } finally {
    client.release?.();
  }
}

async function fetchAgendaRows(db, invitationId) {
  const result = await db.query(
    `SELECT ${AGENDA_SELECT_COLUMNS}
     FROM agenda
     WHERE invitation_id = $1
     ORDER BY sort_order ASC, id ASC`,
    [invitationId],
  );
  return result.rows;
}

async function fetchRsvpSummary(db, invitationId) {
  const result = await db.query(
    `SELECT
       COUNT(*)::int AS total_wishes,
       COUNT(*) FILTER (WHERE attendance_status = 'ATTENDING')::int AS attending_count,
       COALESCE(SUM(adults_count + children_count) FILTER (WHERE attendance_status = 'ATTENDING'), 0)::int AS attending_guests
     FROM wishes
     WHERE invitation_id = $1`,
    [invitationId],
  );
  return result.rows[0] || {
    total_wishes: 0,
    attending_count: 0,
    attending_guests: 0,
  };
}

/**
 * List/search all invitations (active + inactive) with RSVP headcount aggregates.
 * @param {import('pg').Pool} pool
 * @param {{ q?: string, event_type?: string, template_id?: string, is_active?: string, limit?: number, offset?: number }} [query]
 */
export async function listAdminInvitations(pool, query = {}) {
  const {
    q = "",
    event_type,
    template_id,
    is_active,
    limit = 50,
    offset = 0,
  } = query;

  const conditions = [];
  const params = [];

  if (q && q.trim()) {
    params.push(`%${q.trim()}%`);
    const idx = params.length;
    conditions.push(`(
      i.uid ILIKE $${idx}
      OR COALESCE(i.content->'locales'->'kz'->>'title', '') ILIKE $${idx}
      OR COALESCE(i.content->'locales'->'ru'->>'title', '') ILIKE $${idx}
      OR COALESCE(i.content->'locales'->'kz'->'venue'->>'name', '') ILIKE $${idx}
      OR COALESCE(i.content->'locales'->'ru'->'venue'->>'name', '') ILIKE $${idx}
    )`);
  }

  if (event_type) {
    params.push(event_type);
    conditions.push(`i.event_type = $${params.length}`);
  }

  if (template_id) {
    params.push(template_id);
    conditions.push(`i.template_id = $${params.length}`);
  }

  if (is_active === "true" || is_active === "false") {
    params.push(is_active === "true");
    conditions.push(`i.is_active = $${params.length}`);
  }

  const whereClause =
    conditions.length > 0 ? `WHERE ${conditions.join(" AND ")}` : "";
  const limitIndex = params.length + 1;
  const offsetIndex = params.length + 2;

  const [listResult, countResult] = await Promise.all([
    pool.query(
      `SELECT
         i.id, i.uid, i.event_type, i.template_id, i.is_active, i.stats_token,
         TO_CHAR(i.event_date, 'YYYY-MM-DD') AS event_date,
         i.content, i.created_at, i.updated_at,
         COALESCE(w.total_wishes, 0)::int AS total_wishes,
         COALESCE(w.attending_count, 0)::int AS attending_count,
         COALESCE(w.attending_guests, 0)::int AS attending_guests
       FROM invitations i
       LEFT JOIN (
         SELECT
           invitation_id,
           COUNT(*)::int AS total_wishes,
           COUNT(*) FILTER (WHERE attendance_status = 'ATTENDING')::int AS attending_count,
           COALESCE(SUM(adults_count + children_count) FILTER (WHERE attendance_status = 'ATTENDING'), 0)::int AS attending_guests
         FROM wishes
         GROUP BY invitation_id
       ) w ON w.invitation_id = i.id
       ${whereClause}
       ORDER BY i.created_at DESC, i.uid ASC
       LIMIT $${limitIndex} OFFSET $${offsetIndex}`,
      [...params, limit, offset],
    ),
    pool.query(
      `SELECT COUNT(*)::int AS count
       FROM invitations i
       ${whereClause}`,
      params,
    ),
  ]);

  return {
    ok: true,
    status: 200,
    data: listResult.rows.map(formatAdminInvitationSummary),
    pagination: {
      total: Number(countResult.rows[0]?.count ?? 0),
      limit,
      offset,
    },
  };
}

/**
 * Fetch a single invitation (active or draft) with full content, agenda, and RSVP counts.
 * @param {import('pg').Pool} pool
 * @param {string} uid
 */
export async function getAdminInvitationByUid(pool, uid) {
  const result = await pool.query(
    `SELECT ${INVITATION_SELECT_COLUMNS}
     FROM invitations
     WHERE uid = $1`,
    [uid],
  );

  if (result.rows.length === 0) {
    return {
      ok: false,
      status: 404,
      error: "Invitation not found",
      code: "NOT_FOUND",
    };
  }

  const invitation = result.rows[0];
  const [agendaRows, statsRow] = await Promise.all([
    fetchAgendaRows(pool, invitation.id),
    fetchRsvpSummary(pool, invitation.id),
  ]);

  return {
    ok: true,
    status: 200,
    data: formatAdminInvitationDetail(invitation, agendaRows, statsRow),
  };
}

/**
 * Insert normalized agenda rows for an invitation using an active DB client.
 */
async function insertAgendaRows(client, invitationId, items, fallbackDate) {
  const normalized = normalizeAgendaItems(items, fallbackDate);
  const inserted = [];

  for (const item of normalized) {
    const res = await client.query(
      `INSERT INTO agenda (
         invitation_id, sort_order, event_date, time_label,
         start_time, end_time, title, description, location, address
       )
       VALUES ($1, $2, $3, $4, $5, $6, $7::jsonb, $8::jsonb, $9, $10)
       RETURNING ${AGENDA_SELECT_COLUMNS}`,
      [
        invitationId,
        item.sort_order,
        item.event_date,
        item.time_label,
        item.start_time,
        item.end_time,
        JSON.stringify(item.title),
        JSON.stringify(item.description),
        item.location,
        item.address,
      ],
    );
    if (res.rows[0]) {
      inserted.push(res.rows[0]);
    }
  }

  return inserted;
}

/**
 * Create a new invitation (and optional initial agenda items) transactionally.
 * @param {import('pg').Pool} pool
 * @param {object} payload - Validated adminCreateInvitationSchema payload
 */
export async function createAdminInvitation(pool, payload) {
  const statsToken = generateStatsToken();
  const contentWithDefaults = deepMergeContent(
    { default_locale: "kz", locales: { kz: {}, ru: {} }, maps: {}, media: {}, banks: [], theme: {} },
    payload.content || {},
  );

  try {
    const created = await withTransaction(pool, async (client) => {
      const insertRes = await client.query(
        `INSERT INTO invitations (
           uid, event_type, template_id, is_active, stats_token, event_date, content
         )
         VALUES ($1, $2, $3, $4, $5, $6, $7::jsonb)
         RETURNING ${INVITATION_SELECT_COLUMNS}`,
        [
          payload.uid,
          payload.event_type,
          payload.template_id,
          payload.is_active,
          statsToken,
          payload.event_date,
          JSON.stringify(contentWithDefaults),
        ],
      );

      const invitation = insertRes.rows[0];
      const agendaRows =
        Array.isArray(payload.agenda) && payload.agenda.length > 0
          ? await insertAgendaRows(
              client,
              invitation.id,
              payload.agenda,
              payload.event_date,
            )
          : [];

      return { invitation, agendaRows };
    });

    return {
      ok: true,
      status: 201,
      data: formatAdminInvitationDetail(created.invitation, created.agendaRows),
    };
  } catch (error) {
    if (error?.code === "23505") {
      return {
        ok: false,
        status: 409,
        error: "An invitation with this UID already exists",
        code: "UID_ALREADY_EXISTS",
      };
    }
    throw error;
  }
}

/**
 * Partially update an existing invitation (merging `content` JSONB cleanly).
 * @param {import('pg').Pool} pool
 * @param {string} uid
 * @param {object} patch - Validated adminUpdateInvitationSchema payload
 */
export async function updateAdminInvitation(pool, uid, patch) {
  const existingRes = await pool.query(
    `SELECT ${INVITATION_SELECT_COLUMNS}
     FROM invitations
     WHERE uid = $1`,
    [uid],
  );

  if (existingRes.rows.length === 0) {
    return {
      ok: false,
      status: 404,
      error: "Invitation not found",
      code: "NOT_FOUND",
    };
  }

  const existing = existingRes.rows[0];
  const nextEventType = patch.event_type ?? existing.event_type;
  const nextTemplateId = patch.template_id ?? existing.template_id;
  const nextIsActive =
    patch.is_active !== undefined ? patch.is_active : existing.is_active;
  const nextEventDate =
    patch.event_date ?? normalizeDateOnly(existing.event_date);
  const nextContent =
    patch.content !== undefined
      ? deepMergeContent(existing.content, patch.content)
      : existing.content;

  const updatedRes = await pool.query(
    `UPDATE invitations
     SET event_type = $2,
         template_id = $3,
         is_active = $4,
         event_date = $5,
         content = $6::jsonb
     WHERE id = $1
     RETURNING ${INVITATION_SELECT_COLUMNS}`,
    [
      existing.id,
      nextEventType,
      nextTemplateId,
      nextIsActive,
      nextEventDate,
      JSON.stringify(nextContent),
    ],
  );

  const updated = updatedRes.rows[0];
  const [agendaRows, statsRow] = await Promise.all([
    fetchAgendaRows(pool, updated.id),
    fetchRsvpSummary(pool, updated.id),
  ]);

  return {
    ok: true,
    status: 200,
    data: formatAdminInvitationDetail(updated, agendaRows, statsRow),
  };
}

/**
 * Replace and reorder all agenda items for an invitation inside a DB transaction.
 * Works on both active and draft (`is_active = FALSE`) invitations.
 * @param {import('pg').Pool} pool
 * @param {string} uid
 * @param {Array<object>} agendaItems
 */
export async function replaceAdminAgenda(pool, uid, agendaItems) {
  const outcome = await withTransaction(pool, async (client) => {
    const invRes = await client.query(
      `SELECT id, uid, TO_CHAR(event_date, 'YYYY-MM-DD') AS event_date, content
       FROM invitations
       WHERE uid = $1`,
      [uid],
    );

    if (invRes.rows.length === 0) {
      return null;
    }

    const invitation = invRes.rows[0];
    await client.query("DELETE FROM agenda WHERE invitation_id = $1", [
      invitation.id,
    ]);

    const insertedRows = await insertAgendaRows(
      client,
      invitation.id,
      agendaItems,
      invitation.event_date,
    );

    const lang = invitation.content?.default_locale || "kz";
    return {
      uid: invitation.uid,
      agenda: insertedRows.map((row) =>
        formatAgendaRow(row, lang, invitation.event_date),
      ),
    };
  });

  if (!outcome) {
    return {
      ok: false,
      status: 404,
      error: "Invitation not found",
      code: "NOT_FOUND",
    };
  }

  return {
    ok: true,
    status: 200,
    data: outcome,
  };
}

/**
 * Cryptographically rotate the per-invitation host `stats_token`.
 * @param {import('pg').Pool} pool
 * @param {string} uid
 */
export async function rotateAdminStatsToken(pool, uid) {
  const nextToken = generateStatsToken();

  const result = await pool.query(
    `UPDATE invitations
     SET stats_token = $2
     WHERE uid = $1
     RETURNING uid, stats_token, updated_at`,
    [uid, nextToken],
  );

  if (result.rows.length === 0) {
    return {
      ok: false,
      status: 404,
      error: "Invitation not found",
      code: "NOT_FOUND",
    };
  }

  const row = result.rows[0];
  return {
    ok: true,
    status: 200,
    data: {
      uid: row.uid,
      stats_token: row.stats_token,
      updated_at:
        row.updated_at instanceof Date
          ? row.updated_at.toISOString()
          : row.updated_at,
    },
  };
}

/**
 * Soft-deactivate an invitation (`is_active = FALSE`) by default, or hard-delete
 * non-demo test records when `{ hard: true }`.
 * @param {import('pg').Pool} pool
 * @param {string} uid
 * @param {{ hard?: boolean }} [options]
 */
export async function deleteAdminInvitation(pool, uid, { hard = false } = {}) {
  if (hard && isProtectedDemoUid(uid)) {
    return {
      ok: false,
      status: 400,
      error: "Demo invitations cannot be permanently deleted",
      code: "PROTECTED_DEMO",
    };
  }

  if (hard) {
    const result = await pool.query(
      `DELETE FROM invitations
       WHERE uid = $1
       RETURNING uid`,
      [uid],
    );

    if (result.rows.length === 0) {
      return {
        ok: false,
        status: 404,
        error: "Invitation not found",
        code: "NOT_FOUND",
      };
    }

    return {
      ok: true,
      status: 200,
      data: {
        uid: result.rows[0].uid,
        mode: "hard",
        deleted: true,
      },
    };
  }

  const result = await pool.query(
    `UPDATE invitations
     SET is_active = FALSE
     WHERE uid = $1
     RETURNING uid, is_active`,
    [uid],
  );

  if (result.rows.length === 0) {
    return {
      ok: false,
      status: 404,
      error: "Invitation not found",
      code: "NOT_FOUND",
    };
  }

  return {
    ok: true,
    status: 200,
    data: {
      uid: result.rows[0].uid,
      mode: "soft",
      is_active: result.rows[0].is_active,
    },
  };
}
