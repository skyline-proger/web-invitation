/**
 * Explicit CORS / Origin allowlist shared by API middleware and admin CSRF checks.
 */

const STATIC_ALLOWED_ORIGINS = new Set([
  "https://myshaqyru.kz",
  "https://www.myshaqyru.kz",
]);

const DYNAMIC_ALLOWED_ORIGIN_PATTERNS = [
  /^https:\/\/[a-z0-9-]+\.vercel\.app$/i,
  /^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/i,
];

/**
 * Resolve whether an incoming Origin header is trusted.
 * Returns the normalized origin string if allowed, or null if blocked.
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
