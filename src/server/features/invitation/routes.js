/**
 * Invitation Feature - API Routes
 * Handles fetching active invitation data with normalized localized agenda.
 */

import { Hono } from "hono";
import { zValidator } from "@hono/zod-validator";
import { uidParamSchema, invitationQuerySchema } from "../../schemas.js";
import { getDbClient } from "../../lib/db-client.js";
import { errorResponse, logOperationError } from "../../lib/logger.js";
import { hasValidAdminSession } from "../admin/auth.js";
import { formatInvitationResponse } from "./mapper.js";

const invitationRoutes = new Hono();

/**
 * GET /api/invitation/:uid
 * Fetch an active invitation by slug UID with ordered agenda items.
 * When `?preview=1` (or `true`) is supplied alongside a valid operator session
 * cookie (`ms_admin_session`), inactive/draft invitations are also returned
 * with `Cache-Control: no-store`.
 */
invitationRoutes.get(
  "/:uid",
  zValidator("param", uidParamSchema),
  zValidator("query", invitationQuerySchema),
  async (c) => {
    const { uid } = c.req.valid("param");
    const { lang, preview } = c.req.valid("query");
    const allowInactivePreview = Boolean(preview) && hasValidAdminSession(c);

    try {
      const pool = await getDbClient(c);

      const invitationSql = allowInactivePreview
        ? `SELECT id, uid, owner_id, event_type, template_id, is_active,
                  TO_CHAR(event_date, 'YYYY-MM-DD') AS event_date,
                  content, created_at, updated_at
           FROM invitations
           WHERE uid = $1`
        : `SELECT id, uid, owner_id, event_type, template_id, is_active,
                  TO_CHAR(event_date, 'YYYY-MM-DD') AS event_date,
                  content, created_at, updated_at
           FROM invitations
           WHERE uid = $1 AND is_active = TRUE`;

      const invitationResult = await pool.query(invitationSql, [uid]);

      if (invitationResult.rows.length === 0) {
        return errorResponse(c, 404, "Invitation not found", "NOT_FOUND");
      }

      const invitation = invitationResult.rows[0];

      const agendaResult = await pool.query(
        `SELECT id, sort_order,
                TO_CHAR(event_date, 'YYYY-MM-DD') AS event_date,
                time_label, start_time, end_time,
                title, description, location, address
         FROM agenda
         WHERE invitation_id = $1
         ORDER BY sort_order ASC, id ASC`,
        [invitation.id],
      );

      const data = formatInvitationResponse(
        invitation,
        agendaResult.rows,
        lang,
      );

      if (allowInactivePreview) {
        c.header("Cache-Control", "no-store");
      }

      return c.json({ success: true, data });
    } catch (error) {
      logOperationError(c, "get_invitation", error, { uid });
      return errorResponse(c, 500, "Internal server error", "INTERNAL_ERROR");
    }
  },
);

export default invitationRoutes;
