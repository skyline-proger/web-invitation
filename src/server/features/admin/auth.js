/**
 * Operator Authentication, Signed Session Cookie, CSRF Origin Guard,
 * and Serverless-Safe Login Rate Limiting.
 */

import crypto from "node:crypto";
import { deleteCookie, getCookie, setCookie } from "hono/cookie";
import { resolveAllowedCorsOrigin } from "../../lib/cors.js";
import { errorResponse } from "../../lib/logger.js";

export const ADMIN_SESSION_COOKIE = "ms_admin_session";
export const ADMIN_SESSION_COOKIE_PATH = "/api";
export const ADMIN_LOGIN_MAX_ATTEMPTS = 5;
export const ADMIN_LOGIN_WINDOW_MINUTES = 15;
export const DEFAULT_SESSION_TTL_HOURS = 24;

const SESSION_KEY_DERIVATION_CONTEXT = "myshaqyru-admin-session-v1";
const SESSION_VERSION = 1;

/**
 * Read configured ADMIN_SECRET from Hono env or process.env.
 * @param {import('hono').Context} [c]
 * @returns {string}
 */
export function getAdminSecret(c) {
  const raw = c?.env?.ADMIN_SECRET ?? process.env.ADMIN_SECRET ?? "";
  return typeof raw === "string" ? raw.trim() : "";
}

/**
 * Resolve session lifetime in seconds (clamped between 1h and 168h).
 * @param {import('hono').Context} [c]
 * @returns {number}
 */
export function getSessionTtlSeconds(c) {
  const raw =
    c?.env?.ADMIN_SESSION_TTL_HOURS ?? process.env.ADMIN_SESSION_TTL_HOURS;
  const hours = Number(raw);
  if (Number.isFinite(hours) && hours >= 1 && hours <= 168) {
    return Math.floor(hours * 3600);
  }
  return DEFAULT_SESSION_TTL_HOURS * 3600;
}

/**
 * Derive an HMAC signing key from ADMIN_SESSION_SECRET (if set) or ADMIN_SECRET
 * so the raw operator secret is never used directly as the cookie HMAC key.
 * @param {import('hono').Context} c
 * @param {string} [adminSecret]
 * @returns {Buffer | null}
 */
export function deriveSessionSigningKey(c, adminSecret = getAdminSecret(c)) {
  if (!adminSecret) {
    return null;
  }

  const explicitSessionSecret =
    c?.env?.ADMIN_SESSION_SECRET ?? process.env.ADMIN_SESSION_SECRET ?? "";
  const baseSecret =
    typeof explicitSessionSecret === "string" && explicitSessionSecret.trim()
      ? explicitSessionSecret.trim()
      : adminSecret;

  return crypto
    .createHmac("sha256", baseSecret)
    .update(SESSION_KEY_DERIVATION_CONTEXT)
    .digest();
}

/**
 * Constant-time verification of operator secret via SHA-256 digests
 * (avoids length side-channel leakage).
 * @param {unknown} provided
 * @param {unknown} expected
 * @returns {boolean}
 */
export function verifyAdminSecret(provided, expected) {
  if (typeof provided !== "string" || typeof expected !== "string") {
    return false;
  }

  const a = provided.trim();
  const b = expected.trim();
  if (!a || !b) {
    return false;
  }

  const hashA = crypto.createHash("sha256").update(a, "utf8").digest();
  const hashB = crypto.createHash("sha256").update(b, "utf8").digest();
  return crypto.timingSafeEqual(hashA, hashB);
}

/**
 * Mint a stateless HMAC-SHA256 signed session token.
 * @param {import('hono').Context} c
 * @param {{ nowMs?: number, ttlSeconds?: number }} [options]
 * @returns {{ token: string, expiresAt: string, maxAgeSeconds: number } | null}
 */
export function createAdminSessionToken(c, options = {}) {
  const signingKey = deriveSessionSigningKey(c);
  if (!signingKey) {
    return null;
  }

  const nowSec = Math.floor((options.nowMs ?? Date.now()) / 1000);
  const maxAgeSeconds = options.ttlSeconds ?? getSessionTtlSeconds(c);
  const exp = nowSec + maxAgeSeconds;

  const payload = {
    sub: "operator",
    v: SESSION_VERSION,
    iat: nowSec,
    exp,
  };

  const encodedPayload = Buffer.from(JSON.stringify(payload), "utf8").toString(
    "base64url",
  );
  const signature = crypto
    .createHmac("sha256", signingKey)
    .update(encodedPayload)
    .digest("base64url");

  return {
    token: `${encodedPayload}.${signature}`,
    expiresAt: new Date(exp * 1000).toISOString(),
    maxAgeSeconds,
  };
}

/**
 * Verify a signed operator session token (signature + schema + expiration).
 * @param {import('hono').Context} c
 * @param {unknown} token
 * @param {{ nowMs?: number }} [options]
 * @returns {{ valid: true, expiresAt: string, payload: object } | { valid: false }}
 */
export function verifyAdminSessionToken(c, token, options = {}) {
  if (typeof token !== "string" || !token.includes(".")) {
    return { valid: false };
  }

  const signingKey = deriveSessionSigningKey(c);
  if (!signingKey) {
    return { valid: false };
  }

  const parts = token.split(".");
  if (parts.length !== 2 || !parts[0] || !parts[1]) {
    return { valid: false };
  }

  const [encodedPayload, providedSig] = parts;
  const expectedSig = crypto
    .createHmac("sha256", signingKey)
    .update(encodedPayload)
    .digest("base64url");

  const providedBuf = Buffer.from(providedSig, "utf8");
  const expectedBuf = Buffer.from(expectedSig, "utf8");
  if (
    providedBuf.length !== expectedBuf.length ||
    !crypto.timingSafeEqual(providedBuf, expectedBuf)
  ) {
    return { valid: false };
  }

  try {
    const payload = JSON.parse(
      Buffer.from(encodedPayload, "base64url").toString("utf8"),
    );

    const nowSec = Math.floor((options.nowMs ?? Date.now()) / 1000);
    if (
      !payload ||
      payload.v !== SESSION_VERSION ||
      payload.sub !== "operator" ||
      typeof payload.exp !== "number" ||
      payload.exp <= nowSec
    ) {
      return { valid: false };
    }

    return {
      valid: true,
      expiresAt: new Date(payload.exp * 1000).toISOString(),
      payload,
    };
  } catch {
    return { valid: false };
  }
}

/**
 * Inspect the current request's admin session cookie.
 * @param {import('hono').Context} c
 */
export function getAdminSession(c) {
  const token = getCookie(c, ADMIN_SESSION_COOKIE);
  return verifyAdminSessionToken(c, token);
}

/**
 * Quick boolean check used by draft preview support on GET /api/invitation/:uid.
 * @param {import('hono').Context} c
 * @returns {boolean}
 */
export function hasValidAdminSession(c) {
  return getAdminSession(c).valid;
}

/**
 * Determine whether cookies should carry the `Secure` attribute.
 * @param {import('hono').Context} c
 * @returns {boolean}
 */
export function isSecureRequest(c) {
  const forwardedProto = c.req
    ?.header?.("x-forwarded-proto")
    ?.split(",")[0]
    ?.trim()
    .toLowerCase();
  if (forwardedProto === "https") {
    return true;
  }
  if (forwardedProto === "http") {
    return false;
  }

  try {
    const parsed = new URL(c.req.url);
    if (parsed.protocol === "https:") {
      return true;
    }
    if (
      parsed.hostname === "localhost" ||
      parsed.hostname === "127.0.0.1"
    ) {
      return false;
    }
  } catch {
    // Fallback to NODE_ENV check below
  }

  return process.env.NODE_ENV === "production";
}

/**
 * Attach signed HttpOnly session cookie scoped to `/api`.
 * @param {import('hono').Context} c
 * @param {string} token
 * @param {number} maxAgeSeconds
 */
export function setAdminSessionCookie(c, token, maxAgeSeconds) {
  setCookie(c, ADMIN_SESSION_COOKIE, token, {
    httpOnly: true,
    sameSite: "Lax",
    secure: isSecureRequest(c),
    path: ADMIN_SESSION_COOKIE_PATH,
    maxAge: maxAgeSeconds,
  });
}

/**
 * Clear the operator session cookie.
 * @param {import('hono').Context} c
 */
export function clearAdminSessionCookie(c) {
  deleteCookie(c, ADMIN_SESSION_COOKIE, {
    httpOnly: true,
    sameSite: "Lax",
    secure: isSecureRequest(c),
    path: ADMIN_SESSION_COOKIE_PATH,
  });
}

/**
 * Compute a non-PII salted SHA-256 hash of client IP for serverless-safe
 * login rate limiting. Falls back to `"direct"` so unproxied callers still
 * get rate-limited fail-closed.
 * @param {import('hono').Context} c
 * @param {string} adminSecret
 * @returns {string}
 */
export function computeLoginClientHash(c, adminSecret) {
  const forwardedFor = c.req?.header?.("x-forwarded-for");
  const rawIp =
    forwardedFor?.split(",")[0]?.trim() ||
    c.req?.header?.("x-real-ip")?.trim() ||
    c.req?.header?.("cf-connecting-ip")?.trim() ||
    "direct";

  return crypto
    .createHmac("sha256", adminSecret)
    .update(`admin-login:${rawIp}`)
    .digest("hex");
}

/**
 * Check if a client hash has reached the sliding-window failed login cap.
 * @param {import('pg').Pool} pool
 * @param {string} clientHash
 * @returns {Promise<{ limited: boolean, recentCount: number }>}
 */
export async function checkLoginRateLimit(pool, clientHash) {
  const result = await pool.query(
    `SELECT COUNT(*)::int AS recent_count
     FROM admin_login_attempts
     WHERE client_hash = $1
       AND created_at >= CURRENT_TIMESTAMP - ($2::int * INTERVAL '1 minute')`,
    [clientHash, ADMIN_LOGIN_WINDOW_MINUTES],
  );

  const recentCount = Number(result.rows[0]?.recent_count ?? 0);
  return {
    limited: recentCount >= ADMIN_LOGIN_MAX_ATTEMPTS,
    recentCount,
  };
}

/**
 * Record a failed login attempt for rate-limit enforcement.
 * @param {import('pg').Pool} pool
 * @param {string} clientHash
 */
export async function recordFailedLoginAttempt(pool, clientHash) {
  await pool.query(
    `INSERT INTO admin_login_attempts (client_hash)
     VALUES ($1)`,
    [clientHash],
  );
}

/**
 * Clear failed login records for a client after successful sign-in (plus stale rows).
 * @param {import('pg').Pool} pool
 * @param {string} clientHash
 */
export async function clearLoginAttempts(pool, clientHash) {
  await pool.query(
    `DELETE FROM admin_login_attempts
     WHERE client_hash = $1
        OR created_at < CURRENT_TIMESTAMP - ($2::int * INTERVAL '1 minute')`,
    [clientHash, ADMIN_LOGIN_WINDOW_MINUTES],
  );
}

/**
 * CSRF defense-in-depth middleware: when an `Origin` header is present on
 * mutating requests, require it to be in the trusted CORS origin allowlist.
 */
export function requireTrustedOrigin() {
  return async (c, next) => {
    const method = c.req.method.toUpperCase();
    if (method !== "GET" && method !== "HEAD" && method !== "OPTIONS") {
      const origin = c.req.header("origin");
      if (origin && !resolveAllowedCorsOrigin(origin)) {
        c.header("Cache-Control", "no-store");
        return errorResponse(c, 403, "Untrusted request origin", "FORBIDDEN_ORIGIN");
      }
    }
    await next();
  };
}

/**
 * Fail-closed authentication middleware for protected `/api/admin/*` endpoints.
 */
export function requireAdminAuth() {
  return async (c, next) => {
    c.header("Cache-Control", "no-store");
    const session = getAdminSession(c);
    if (!session.valid) {
      return errorResponse(
        c,
        401,
        "Operator authentication required",
        "UNAUTHORIZED",
      );
    }
    c.set("adminSession", session);
    await next();
  };
}
