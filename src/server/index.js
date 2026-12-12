/**
 * MyShaqyru.kz (Sakeenah) API Server
 * Consolidated Hono REST API for multi-tenant event invitations & RSVPs.
 */

import { Hono } from "hono";
import { cors } from "hono/cors";
import { zValidator } from "@hono/zod-validator";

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
import { getDbClient } from "./lib/db-client.js";
import {
  errorResponse,
  logOperationError,
  requestObservability,
} from "./lib/logger.js";

const STATIC_ALLOWED_ORIGINS = new Set([
  "https://myshaqyru.kz",
  "https://www.myshaqyru.kz",
]);

const DYNAMIC_ALLOWED_ORIGIN_PATTERNS = [
  /^https:\/\/[a-z0-9-]+\.vercel\.app$/i,
  /^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/i,
];

/**
 * Resolve whether an incoming CORS Origin header is trusted.
 * Returns the origin string if allowed, or null if blocked (never reflects arbitrary origins).
 * @param {string} origin
 * @param {string} [envOrigins]
 * @returns {string | null}
 */
export function resolveAllowedCorsOrigin(
  origin,
  envOrigins = process.env.ALLOWED_ORIGINS || "",
) {
  if (!origin || typeof origin !== "string") {
    return null;
  }

  const normalized = origin.trim().replace(/\/+$/, "");
  if (!normalized) {
    return null;
  }

  if (STATIC_ALLOWED_ORIGINS.has(normalized.toLowerCase())) {
    return normalized;
  }

  if (
    DYNAMIC_ALLOWED_ORIGIN_PATTERNS.some((pattern) => pattern.test(normalized))
  ) {
    return normalized;
  }

  if (envOrigins) {
    const configured = envOrigins
      .split(",")
      .map((item) => item.trim().replace(/\/+$/, "").toLowerCase())
      .filter(Boolean);
    if (configured.includes(normalized.toLowerCase())) {
      return normalized;
    }
  }

  return null;
}

const app = new Hono();
const api = new Hono();

// ============ Middleware ============

app.use("*", requestObservability());
app.use(
  "*",
  cors({
    origin: (origin) => resolveAllowedCorsOrigin(origin),
    allowMethods: ["GET", "POST", "PUT", "DELETE", "OPTIONS"],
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
