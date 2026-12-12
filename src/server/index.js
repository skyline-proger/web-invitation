/**
 * MyShaqyru.kz (Sakeenah) API Server
 * Consolidated Hono REST API for multi-tenant event invitations & RSVPs.
 */

import { Hono } from "hono";
import { cors } from "hono/cors";
import { zValidator } from "@hono/zod-validator";

import { adminRoutes } from "./features/admin/index.js";
import { invitationRoutes, ogRoutes } from "./features/invitation/index.js";
import {
  wishesRoutes,
  createWishForUid,
  extractStatsKey,
  getHostWishesForUid,
  getStatsForUid,
} from "./features/wishes/index.js";
import {
  createWishWithUidSchema,
  hostWishesQuerySchema,
  uidParamSchema,
} from "./schemas.js";
import { resolveAllowedCorsOrigin } from "./lib/cors.js";
import { getDbClient } from "./lib/db-client.js";
import {
  errorResponse,
  logOperationError,
  requestObservability,
} from "./lib/logger.js";

export { resolveAllowedCorsOrigin };

const app = new Hono();
const api = new Hono();

// ============ Middleware ============

app.use("*", requestObservability());
app.use(
  "*",
  cors({
    origin: (origin) => resolveAllowedCorsOrigin(origin),
    allowMethods: ["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
    allowHeaders: [
      "Content-Type",
      "Authorization",
      "X-Idempotency-Key",
      "X-Request-Id",
      "X-Stats-Key",
    ],
    credentials: true,
  }),
);

// ============ Error Fallback ============

app.onError((error, c) => {
  logOperationError(c, "unhandled_api_error", error);
  return errorResponse(c, 500, "Internal server error", "INTERNAL_ERROR");
});

// ============ Mount Feature Routes ============

// Operator admin routes: /api/admin/* (mounted before /:uid/* wildcard routes)
api.route("/admin", adminRoutes);

// Invitation routes: GET /api/invitation/:uid
api.route("/invitation", invitationRoutes);

// Crawler Open Graph HTML responder: GET /api/og/:uid
api.route("/og", ogRoutes);

// Flat RSVP alias: POST /api/wishes (accepts uid or invitation_uid in JSON body)
api.post("/wishes", zValidator("json", createWishWithUidSchema), async (c) => {
  const { uid, ...payload } = c.req.valid("json");

  try {
    const pool = await getDbClient(c);
    const outcome = await createWishForUid(c, pool, uid, payload);

    if (!outcome.ok) {
      return errorResponse(c, outcome.status, outcome.error, outcome.code);
    }

    return c.json({ success: true, data: outcome.data }, outcome.status);
  } catch (error) {
    logOperationError(c, "create_wish_alias", error, { uid });
    return errorResponse(c, 500, "Internal server error", "INTERNAL_ERROR");
  }
});

// Scoped wishes routes: /api/:uid/wishes/*
api.route("/:uid/wishes", wishesRoutes);

// Attendance & family headcount stats: GET /api/:uid/stats
api.get("/:uid/stats", zValidator("param", uidParamSchema), async (c) => {
  const { uid } = c.req.valid("param");
  const accessKey = extractStatsKey(c);

  try {
    const pool = await getDbClient(c);
    const outcome = await getStatsForUid(pool, uid, accessKey);

    if (!outcome.ok) {
      return errorResponse(c, outcome.status, outcome.error, outcome.code);
    }

    c.header("Cache-Control", "no-store");
    return c.json({ success: true, data: outcome.data });
  } catch (error) {
    logOperationError(c, "get_stats", error, { uid });
    return errorResponse(c, 500, "Internal server error", "INTERNAL_ERROR");
  }
});

// Host guest/wishes list (includes private entries): GET /api/:uid/guests
api.get(
  "/:uid/guests",
  zValidator("param", uidParamSchema),
  zValidator("query", hostWishesQuerySchema),
  async (c) => {
    const { uid } = c.req.valid("param");
    const query = c.req.valid("query");
    const key = extractStatsKey(c);

    try {
      const pool = await getDbClient(c);
      const outcome = await getHostWishesForUid(pool, uid, { ...query, key });

      if (!outcome.ok) {
        return errorResponse(c, outcome.status, outcome.error, outcome.code);
      }

      c.header("Cache-Control", "no-store");
      return c.json({
        success: true,
        data: outcome.data,
        pagination: outcome.pagination,
      });
    } catch (error) {
      logOperationError(c, "list_host_guests", error, { uid });
      return errorResponse(c, 500, "Internal server error", "INTERNAL_ERROR");
    }
  },
);

// ============ Mount API Routes ============

app.route("/api", api);

export default app;
