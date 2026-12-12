/**
 * Operator Admin Feature - Hono API Routes
 * Mounts under `/api/admin`.
 */

import { Hono } from "hono";
import { zValidator } from "@hono/zod-validator";
import {
  adminCreateInvitationSchema,
  adminDeleteQuerySchema,
  adminInvitationsQuerySchema,
  adminLoginSchema,
  adminReplaceAgendaSchema,
  adminUpdateInvitationSchema,
  uidParamSchema,
} from "../../schemas.js";
import { getDbClient } from "../../lib/db-client.js";
import { errorResponse, logOperationError } from "../../lib/logger.js";
import {
  ADMIN_LOGIN_WINDOW_MINUTES,
  checkLoginRateLimit,
  clearAdminSessionCookie,
  clearLoginAttempts,
  computeLoginClientHash,
  createAdminSessionToken,
  getAdminSecret,
  getAdminSession,
  recordFailedLoginAttempt,
  requireAdminAuth,
  requireTrustedOrigin,
  setAdminSessionCookie,
  verifyAdminSecret,
} from "./auth.js";
import {
  createAdminInvitation,
  deleteAdminInvitation,
  getAdminInvitationByUid,
  listAdminInvitations,
  replaceAdminAgenda,
  rotateAdminStatsToken,
  updateAdminInvitation,
} from "./service.js";

const adminRoutes = new Hono();

// CSRF origin validation on all mutating admin endpoints
adminRoutes.use("*", requireTrustedOrigin());

// ============ Auth Routes ============

/**
 * GET /api/admin/auth/session
 * Returns current operator authentication status (never caches).
 */
adminRoutes.get("/auth/session", (c) => {
  c.header("Cache-Control", "no-store");
  const configured = Boolean(getAdminSecret(c));
  const session = getAdminSession(c);

  return c.json({
    success: true,
    data: {
      authenticated: session.valid,
      configured,
      ...(session.valid ? { expiresAt: session.expiresAt } : {}),
    },
  });
});

/**
 * POST /api/admin/auth/login
 * Verifies ADMIN_SECRET with serverless-safe rate limiting and issues an HttpOnly cookie.
 */
adminRoutes.post(
  "/auth/login",
  zValidator("json", adminLoginSchema),
  async (c) => {
    c.header("Cache-Control", "no-store");
    const adminSecret = getAdminSecret(c);
    if (!adminSecret) {
      return errorResponse(
        c,
        503,
        "Operator authentication is not configured on this server",
        "ADMIN_NOT_CONFIGURED",
      );
    }

    const { secret } = c.req.valid("json");
    const clientHash = computeLoginClientHash(c, adminSecret);

    try {
      const pool = await getDbClient(c);
      const { limited } = await checkLoginRateLimit(pool, clientHash);
      if (limited) {
        c.header("Retry-After", String(ADMIN_LOGIN_WINDOW_MINUTES * 60));
        return errorResponse(
          c,
          429,
          "Too many failed login attempts. Please try again later.",
          "RATE_LIMITED",
        );
      }

      if (!verifyAdminSecret(secret, adminSecret)) {
        await recordFailedLoginAttempt(pool, clientHash);
        return errorResponse(
          c,
          401,
          "Invalid operator secret",
          "INVALID_CREDENTIALS",
        );
      }

      await clearLoginAttempts(pool, clientHash);
      const issued = createAdminSessionToken(c);
      if (!issued) {
        return errorResponse(
          c,
          503,
          "Operator authentication is not configured on this server",
          "ADMIN_NOT_CONFIGURED",
        );
      }

      setAdminSessionCookie(c, issued.token, issued.maxAgeSeconds);
      return c.json({
        success: true,
        data: {
          authenticated: true,
          expiresAt: issued.expiresAt,
        },
      });
    } catch (error) {
      logOperationError(c, "admin_login", error);
      return errorResponse(c, 500, "Internal server error", "INTERNAL_ERROR");
    }
  },
);

/**
 * POST /api/admin/auth/logout
 * Clears the operator session cookie.
 */
adminRoutes.post("/auth/logout", (c) => {
  c.header("Cache-Control", "no-store");
  clearAdminSessionCookie(c);
  return c.json({
    success: true,
    data: { authenticated: false },
  });
});

// ============ Protected Invitation CRUD Routes ============

adminRoutes.use("/invitations", requireAdminAuth());
adminRoutes.use("/invitations/*", requireAdminAuth());

/**
 * GET /api/admin/invitations
 * List and search all invitations (active + inactive) with RSVP totals.
 */
adminRoutes.get(
  "/invitations",
  zValidator("query", adminInvitationsQuerySchema),
  async (c) => {
    const query = c.req.valid("query");

    try {
      const pool = await getDbClient(c);
      const outcome = await listAdminInvitations(pool, query);
      return c.json({
        success: true,
        data: outcome.data,
        pagination: outcome.pagination,
      });
    } catch (error) {
      logOperationError(c, "admin_list_invitations", error);
      return errorResponse(c, 500, "Internal server error", "INTERNAL_ERROR");
    }
  },
);

/**
 * POST /api/admin/invitations
 * Create a new invitation (and optional initial agenda items) transactionally.
 */
adminRoutes.post(
  "/invitations",
  zValidator("json", adminCreateInvitationSchema),
  async (c) => {
    const payload = c.req.valid("json");

    try {
      const pool = await getDbClient(c);
      const outcome = await createAdminInvitation(pool, payload);

      if (!outcome.ok) {
        return errorResponse(c, outcome.status, outcome.error, outcome.code);
      }

      return c.json({ success: true, data: outcome.data }, outcome.status);
    } catch (error) {
      logOperationError(c, "admin_create_invitation", error, {
        uid: payload.uid,
      });
      return errorResponse(c, 500, "Internal server error", "INTERNAL_ERROR");
    }
  },
);

/**
 * GET /api/admin/invitations/:uid
 * Fetch full invitation detail (active or draft) with agenda and stats_token.
 */
adminRoutes.get(
  "/invitations/:uid",
  zValidator("param", uidParamSchema),
  async (c) => {
    const { uid } = c.req.valid("param");

    try {
      const pool = await getDbClient(c);
      const outcome = await getAdminInvitationByUid(pool, uid);

      if (!outcome.ok) {
        return errorResponse(c, outcome.status, outcome.error, outcome.code);
      }

      return c.json({ success: true, data: outcome.data });
    } catch (error) {
      logOperationError(c, "admin_get_invitation", error, { uid });
      return errorResponse(c, 500, "Internal server error", "INTERNAL_ERROR");
    }
  },
);

/**
 * PATCH /api/admin/invitations/:uid
 * Update invitation metadata, bilingual content, or active status.
 */
adminRoutes.patch(
  "/invitations/:uid",
  zValidator("param", uidParamSchema),
  zValidator("json", adminUpdateInvitationSchema),
  async (c) => {
    const { uid } = c.req.valid("param");
    const patch = c.req.valid("json");

    try {
      const pool = await getDbClient(c);
      const outcome = await updateAdminInvitation(pool, uid, patch);

      if (!outcome.ok) {
        return errorResponse(c, outcome.status, outcome.error, outcome.code);
      }

      return c.json({ success: true, data: outcome.data });
    } catch (error) {
      logOperationError(c, "admin_update_invitation", error, { uid });
      return errorResponse(c, 500, "Internal server error", "INTERNAL_ERROR");
    }
  },
);

/**
 * PUT /api/admin/invitations/:uid/agenda
 * Transactionally replace and reorder localized agenda items.
 */
adminRoutes.put(
  "/invitations/:uid/agenda",
  zValidator("param", uidParamSchema),
  zValidator("json", adminReplaceAgendaSchema),
  async (c) => {
    const { uid } = c.req.valid("param");
    const { agenda } = c.req.valid("json");

    try {
      const pool = await getDbClient(c);
      const outcome = await replaceAdminAgenda(pool, uid, agenda);

      if (!outcome.ok) {
        return errorResponse(c, outcome.status, outcome.error, outcome.code);
      }

      return c.json({ success: true, data: outcome.data });
    } catch (error) {
      logOperationError(c, "admin_replace_agenda", error, { uid });
      return errorResponse(c, 500, "Internal server error", "INTERNAL_ERROR");
    }
  },
);

/**
 * POST /api/admin/invitations/:uid/rotate-stats-token
 * Regenerate the invitation's host stats magic key.
 */
adminRoutes.post(
  "/invitations/:uid/rotate-stats-token",
  zValidator("param", uidParamSchema),
  async (c) => {
    const { uid } = c.req.valid("param");

    try {
      const pool = await getDbClient(c);
      const outcome = await rotateAdminStatsToken(pool, uid);

      if (!outcome.ok) {
        return errorResponse(c, outcome.status, outcome.error, outcome.code);
      }

      return c.json({ success: true, data: outcome.data });
    } catch (error) {
      logOperationError(c, "admin_rotate_stats_token", error, { uid });
      return errorResponse(c, 500, "Internal server error", "INTERNAL_ERROR");
    }
  },
);

/**
 * DELETE /api/admin/invitations/:uid
 * Soft-deactivate by default (`is_active = FALSE`); `?hard=true` permanently
 * deletes non-demo records.
 */
adminRoutes.delete(
  "/invitations/:uid",
  zValidator("param", uidParamSchema),
  zValidator("query", adminDeleteQuerySchema),
  async (c) => {
    const { uid } = c.req.valid("param");
    const { hard } = c.req.valid("query");

    try {
      const pool = await getDbClient(c);
      const outcome = await deleteAdminInvitation(pool, uid, {
        hard: hard === "true" || hard === "1",
      });

      if (!outcome.ok) {
        return errorResponse(c, outcome.status, outcome.error, outcome.code);
      }

      return c.json({ success: true, data: outcome.data });
    } catch (error) {
      logOperationError(c, "admin_delete_invitation", error, { uid });
      return errorResponse(c, 500, "Internal server error", "INTERNAL_ERROR");
    }
  },
);

export default adminRoutes;
