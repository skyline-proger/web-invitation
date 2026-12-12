/**
 * Dynamic Open Graph HTML responder for social & messenger link crawlers
 * (WhatsApp, Telegram, Instagram, Facebook, VK, iMessage/Applebot).
 * Routed via vercel.json User-Agent rewrite -> GET /api/og/:uid.
 */

import { Hono } from "hono";
import { zValidator } from "@hono/zod-validator";
import { invitationQuerySchema, uidParamSchema } from "../../schemas.js";
import { getDbClient } from "../../lib/db-client.js";
import { logOperationError } from "../../lib/logger.js";
import { formatInvitationResponse } from "./mapper.js";

const DEFAULT_SITE_ORIGIN = "https://myshaqyru.kz";
const DEFAULT_BRAND_OG_IMAGE = "/brand/logo-icon-emerald-card.png";
const LEGACY_MISSING_OG_IMAGES = new Set(["/images/og-image.jpg"]);
const DEFAULT_TITLE = "MyShaqyru.kz — Онлайн шақыру билеттері";
const DEFAULT_DESCRIPTION =
  "Үйлену тойы, қыз ұзату, сүндет той және мерейтойға арналған заманауи онлайн шақыру билеттері.";

const HTML_ESCAPE_MAP = {
  "&": "&amp;",
  "<": "&lt;",
  ">": "&gt;",
  '"': "&quot;",
  "'": "&#39;",
};

/**
 * Escape untrusted strings for safe interpolation into HTML text & attributes.
 * @param {unknown} value
 * @returns {string}
 */
export function escapeHtml(value) {
  return String(value ?? "").replace(/[&<>"']/g, (ch) => HTML_ESCAPE_MAP[ch]);
}

/**
 * Resolve public request origin (respecting Vercel proxy headers).
 * @param {import('hono').Context} c
 * @returns {string}
 */
export function resolveRequestOrigin(c) {
  const forwardedHost = c.req
    .header("x-forwarded-host")
    ?.split(",")[0]
    ?.trim();
  const host = forwardedHost || c.req.header("host")?.trim();
  const forwardedProto = c.req
    .header("x-forwarded-proto")
    ?.split(",")[0]
    ?.trim();

  if (host && /^[a-z0-9.-]+(?::\d+)?$/i.test(host)) {
    const proto =
      forwardedProto === "http" || forwardedProto === "https"
        ? forwardedProto
        : host.startsWith("localhost") || host.startsWith("127.0.0.1")
          ? "http"
          : "https";
    return `${proto}://${host}`;
  }

  try {
    const parsed = new URL(c.req.url);
    if (parsed.protocol === "http:" || parsed.protocol === "https:") {
      return parsed.origin;
    }
  } catch {
    // Fall through to default production origin
  }

  return DEFAULT_SITE_ORIGIN;
}

/**
 * Pick the best available invitation preview image and convert it to an absolute URL.
 * Ignores the legacy non-existent `/images/og-image.jpg` placeholder.
 * @param {object|null} invitationData
 * @param {string} origin
 * @returns {string}
 */
export function resolveOgImageUrl(invitationData, origin) {
  const media = invitationData?.content?.media || {};
  const candidates = [
    media.og_image,
    media.hero_image,
    media.couple_photo,
    media.cover_image,
    invitationData?.ogImage,
  ];

  let chosen = DEFAULT_BRAND_OG_IMAGE;
  for (const candidate of candidates) {
    if (typeof candidate !== "string") continue;
    const trimmed = candidate.trim();
    if (!trimmed || LEGACY_MISSING_OG_IMAGES.has(trimmed)) continue;
    chosen = trimmed;
    break;
  }

  if (/^https?:\/\//i.test(chosen)) {
    return chosen;
  }

  const normalizedPath = chosen.startsWith("/") ? chosen : `/${chosen}`;
  return `${origin}${normalizedPath}`;
}

/**
 * Render minimal valid HTML5 with Open Graph + Twitter Card tags for link previews.
 */
export function renderOgHtml({
  title,
  description,
  imageUrl,
  pageUrl,
  locale = "kk_KZ",
}) {
  const safeTitle = escapeHtml(title || DEFAULT_TITLE);
  const safeDesc = escapeHtml(description || DEFAULT_DESCRIPTION);
  const safeImage = escapeHtml(imageUrl);
  const safeUrl = escapeHtml(pageUrl);
  const htmlLang = locale === "ru" ? "ru" : "kk";
  const ogLocale = locale === "ru" ? "ru_RU" : "kk_KZ";

  return `<!doctype html>
<html lang="${htmlLang}">
  <head>
    <meta charset="UTF-8" />
    <title>${safeTitle}</title>
    <meta name="description" content="${safeDesc}" />
    <meta name="robots" content="noindex, nofollow, noarchive" />
    <meta property="og:type" content="website" />
    <meta property="og:site_name" content="MyShaqyru.kz" />
    <meta property="og:locale" content="${ogLocale}" />
    <meta property="og:url" content="${safeUrl}" />
    <meta property="og:title" content="${safeTitle}" />
    <meta property="og:description" content="${safeDesc}" />
    <meta property="og:image" content="${safeImage}" />
    <meta name="twitter:card" content="summary_large_image" />
    <meta name="twitter:title" content="${safeTitle}" />
    <meta name="twitter:description" content="${safeDesc}" />
    <meta name="twitter:image" content="${safeImage}" />
  </head>
  <body>
    <p><a href="${safeUrl}">${safeTitle}</a></p>
  </body>
</html>`;
}

const ogRoutes = new Hono();

/**
 * GET /api/og/:uid
 * Returns server-rendered Open Graph HTML for messenger link crawlers.
 */
ogRoutes.get(
  "/:uid",
  zValidator("param", uidParamSchema),
  zValidator("query", invitationQuerySchema),
  async (c) => {
    const { uid } = c.req.valid("param");
    const { lang } = c.req.valid("query");
    const origin = resolveRequestOrigin(c);
    const pageUrl = `${origin}/${uid}`;

    try {
      const pool = await getDbClient(c);
      const result = await pool.query(
        `SELECT id, uid, event_type, template_id, is_active,
                TO_CHAR(event_date, 'YYYY-MM-DD') AS event_date,
                content
         FROM invitations
         WHERE uid = $1 AND is_active = TRUE`,
        [uid],
      );

      if (result.rows.length === 0) {
        c.header("Cache-Control", "no-store");
        return c.html(
          renderOgHtml({
            title: DEFAULT_TITLE,
            description: DEFAULT_DESCRIPTION,
            imageUrl: `${origin}${DEFAULT_BRAND_OG_IMAGE}`,
            pageUrl: origin,
            locale: lang || "kz",
          }),
          404,
        );
      }

      const data = formatInvitationResponse(result.rows[0], [], lang);
      const html = renderOgHtml({
        title: data.title || DEFAULT_TITLE,
        description: data.description || DEFAULT_DESCRIPTION,
        imageUrl: resolveOgImageUrl(data, origin),
        pageUrl,
        locale: data.locale || "kz",
      });

      c.header(
        "Cache-Control",
        "public, s-maxage=300, stale-while-revalidate=600",
      );
      return c.html(html, 200);
    } catch (error) {
      logOperationError(c, "get_og_preview", error, { uid });
      c.header("Cache-Control", "no-store");
      return c.html(
        renderOgHtml({
          title: DEFAULT_TITLE,
          description: DEFAULT_DESCRIPTION,
          imageUrl: `${origin}${DEFAULT_BRAND_OG_IMAGE}`,
          pageUrl,
        }),
        500,
      );
    }
  },
);

export default ogRoutes;
