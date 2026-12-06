/**
 * Wishes Feature - API Routes
 * Handles public wishes feed, family-aware RSVP submission, duplicate check, and admin deletion.
 */

import { Hono } from "hono";
import { zValidator } from "@hono/zod-validator";
import {
  createWishSchema,
  uidParamSchema,
  wishIdParamSchema,
  wishesQuerySchema,
} from "../../schemas.js";
import { getDbClient } from "../../lib/db-client.js";
import { errorResponse, logOperationError } from "../../lib/logger.js";
import { formatWishRow } from "./helpers.js";
import { createWishForUid, resolveActiveInvitation } from "./service.js";

const wishesRoutes = new Hono();

/**
 * GET /api/:uid/wishes
 * Get paginated public wishes for an active invitation.
 */
wishesRoutes.get(
  "/",
  zValidator("param", uidParamSchema),
  zValidator("query", wishesQuerySchema),
  async (c) => {
    const { uid } = c.req.valid("param");
    const { limit, offset } = c.req.valid("query");

    try {
      const pool = await getDbClient(c);
      const invitation = await resolveActiveInvitation(pool, uid);

      if (!invitation) {
        return errorResponse(c, 404, "Invitation not found", "NOT_FOUND");
      }

      const result = await pool.query(
        `SELECT id, invitation_id, guest_name, attendance_status,
                adults_count, children_count, message, is_public, created_at
         FROM wishes
         WHERE invitation_id = $1 AND is_public = TRUE
         ORDER BY created_at DESC, id DESC
         LIMIT $2 OFFSET $3`,
        [invitation.id, limit, offset],
      );

      const countResult = await pool.query(
        `SELECT COUNT(*) AS count
         FROM wishes
         WHERE invitation_id = $1 AND is_public = TRUE`,
        [invitation.id],
      );

      return c.json({
        success: true,
        data: result.rows.map(formatWishRow),
        pagination: {
          total: parseInt(countResult.rows[0]?.count ?? "0", 10),
          limit,
          offset,
        },
      });
    } catch (error) {
      logOperationError(c, "list_wishes", error, { uid });
      return errorResponse(c, 500, "Internal server error", "INTERNAL_ERROR");
    }
  },
);

/**
 * POST /api/:uid/wishes
 * Create a new wish/RSVP with idempotency, deduplication, and rate-limit protection.
 */
wishesRoutes.post(
  "/",
  zValidator("param", uidParamSchema),
  zValidator("json", createWishSchema),
  async (c) => {
    const { uid } = c.req.valid("param");
    const payload = c.req.valid("json");

    try {
      const pool = await getDbClient(c);
      const outcome = await createWishForUid(c, pool, uid, payload);

      if (!outcome.ok) {
        return errorResponse(c, outcome.status, outcome.error, outcome.code);
      }

      return c.json({ success: true, data: outcome.data }, outcome.status);
    } catch (error) {
      logOperationError(c, "create_wish", error, { uid });
      return errorResponse(c, 500, "Internal server error", "INTERNAL_ERROR");
    }
  },
);

/**
 * GET /api/:uid/wishes/check/:name
 * Check (case-insensitive) whether a guest has already submitted a wish.
 */
wishesRoutes.get(
  "/check/:name",
  zValidator("param", uidParamSchema),
  async (c) => {
    const { uid } = c.req.valid("param");
    const name = c.req.param("name");

    if (!name || name.trim().length === 0) {
      return errorResponse(c, 400, "Name is required", "VALIDATION_ERROR");
    }

    try {
      const pool = await getDbClient(c);
      const invitation = await resolveActiveInvitation(pool, uid);

      if (!invitation) {
        return errorResponse(c, 404, "Invitation not found", "NOT_FOUND");
      }

      const existingWish = await pool.query(
        `SELECT id FROM wishes
         WHERE invitation_id = $1
           AND LOWER(BTRIM(guest_name)) = LOWER(BTRIM($2))`,
        [invitation.id, name.trim()],
      );

      return c.json({
        success: true,
        hasSubmitted: existingWish.rows.length > 0,
      });
    } catch (error) {
      logOperationError(c, "check_wish", error, { uid });
      return errorResponse(c, 500, "Internal server error", "INTERNAL_ERROR");
    }
  },
);

/**
 * DELETE /api/:uid/wishes/:id
 * Delete a wish scoped to its invitation (admin operation).
 */
wishesRoutes.delete(
  "/:id",
  zValidator("param", wishIdParamSchema),
  async (c) => {
    const { uid, id } = c.req.valid("param");

    try {
      const pool = await getDbClient(c);
      const result = await pool.query(
        `DELETE FROM wishes
         WHERE id = $1
           AND invitation_id = (SELECT id FROM invitations WHERE uid = $2)
         RETURNING id`,
        [id, uid],
      );

      if (result.rows.length === 0) {
        return errorResponse(c, 404, "Wish not found", "NOT_FOUND");
      }

      return c.json({ success: true, message: "Wish deleted" });
    } catch (error) {
      logOperationError(c, "delete_wish", error, { uid, wishId: id });
      return errorResponse(c, 500, "Internal server error", "INTERNAL_ERROR");
    }
  },
);

export default wishesRoutes;
