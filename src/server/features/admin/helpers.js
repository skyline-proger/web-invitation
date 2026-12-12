/**
 * Pure helpers & formatters for the Operator Admin API.
 */

import crypto from "node:crypto";
import {
  formatInvitationResponse,
  normalizeDateOnly,
  resolveLocalized,
} from "../invitation/mapper.js";

/**
 * Generate a 32-character lowercase hex stats access token.
 * @returns {string}
 */
export function generateStatsToken() {
  return crypto.randomBytes(16).toString("hex");
}

/**
 * Identify seeded demo UIDs (`demo` or `demo-*`) protected from accidental hard-delete.
 * @param {unknown} uid
 * @returns {boolean}
 */
export function isProtectedDemoUid(uid) {
  if (typeof uid !== "string") {
    return false;
  }
  const normalized = uid.trim().toLowerCase();
  return normalized === "demo" || normalized.startsWith("demo-");
}

function isPlainObject(value) {
  return Boolean(value && typeof value === "object" && !Array.isArray(value));
}

/**
 * Deeply merge incoming invitation `content` JSONB updates over an existing object
 * without clobbering untouched sibling locales, maps, or media keys.
 * Arrays and `null` explicitly replace the target key.
 * @param {object} existing
 * @param {object} incoming
 * @returns {object}
 */
export function deepMergeContent(existing, incoming) {
  const base = isPlainObject(existing) ? { ...existing } : {};
  if (!isPlainObject(incoming)) {
    return base;
  }

  for (const [key, value] of Object.entries(incoming)) {
    if (value === undefined) {
      continue;
    }
    if (isPlainObject(value) && isPlainObject(base[key])) {
      base[key] = deepMergeContent(base[key], value);
    } else {
      base[key] = value;
    }
  }

  return base;
}

/**
 * Normalize validated agenda items into DB-ready rows with sequential `sort_order`.
 * @param {Array<object>} items
 * @param {string|null} [fallbackDate]
 */
export function normalizeAgendaItems(items = [], fallbackDate = null) {
  return items.map((item, index) => {
    const startTime = item.start_time?.trim() || null;
    const endTime = item.end_time?.trim() || null;
    const derivedLabel =
      startTime && endTime ? `${startTime} - ${endTime}` : startTime || "";
    const timeLabel = item.time_label?.trim() || derivedLabel;
    const eventDate =
      item.event_date && item.event_date.trim()
        ? item.event_date.trim()
        : fallbackDate || null;

    const title = isPlainObject(item.title)
      ? {
          kz: String(item.title.kz ?? "").trim(),
          ru: String(item.title.ru ?? "").trim(),
        }
      : { kz: String(item.title ?? "").trim(), ru: "" };

    const description = isPlainObject(item.description)
      ? {
          kz: String(item.description.kz ?? "").trim(),
          ru: String(item.description.ru ?? "").trim(),
        }
      : { kz: String(item.description ?? "").trim(), ru: "" };

    return {
      sort_order: index + 1,
      event_date: eventDate,
      time_label: timeLabel,
      start_time: startTime,
      end_time: endTime,
      title,
      description,
      location: item.location?.trim() || null,
      address: item.address?.trim() || null,
    };
  });
}

function toIsoTimestamp(value) {
  if (!value) return null;
  if (value instanceof Date) return value.toISOString();
  return String(value);
}

/**
 * Format an invitation row with aggregated RSVP counts for `GET /api/admin/invitations`.
 * @param {object} row
 */
export function formatAdminInvitationSummary(row) {
  const content = isPlainObject(row.content) ? row.content : {};
  const locales = isPlainObject(content.locales) ? content.locales : {};
  const kzLocale = isPlainObject(locales.kz) ? locales.kz : {};
  const ruLocale = isPlainObject(locales.ru) ? locales.ru : {};
  const defaultLocale = content.default_locale || "kz";

  const titleKz = kzLocale.title || "";
  const titleRu = ruLocale.title || "";
  const title = resolveLocalized({ kz: titleKz, ru: titleRu }, defaultLocale);

  const venueName =
    resolveLocalized(
      { kz: kzLocale.venue?.name || "", ru: ruLocale.venue?.name || "" },
      defaultLocale,
    ) || "";

  const groomName =
    resolveLocalized(
      {
        kz: kzLocale.hosts?.groom_name || "",
        ru: ruLocale.hosts?.groom_name || "",
      },
      defaultLocale,
    ) || "";
  const brideName =
    resolveLocalized(
      {
        kz: kzLocale.hosts?.bride_name || "",
        ru: ruLocale.hosts?.bride_name || "",
      },
      defaultLocale,
    ) || "";

  return {
    id: row.id,
    uid: row.uid,
    event_type: row.event_type || "wedding",
    template_id: row.template_id || "classic-floral",
    is_active: row.is_active !== false,
    event_date: normalizeDateOnly(row.event_date),
    stats_token: row.stats_token,
    title,
    title_kz: titleKz,
    title_ru: titleRu,
    location: venueName,
    groomName,
    brideName,
    created_at: toIsoTimestamp(row.created_at),
    updated_at: toIsoTimestamp(row.updated_at),
    stats: {
      total_wishes: Number(row.total_wishes ?? 0),
      attending_count: Number(row.attending_count ?? 0),
      attending_guests: Number(row.attending_guests ?? 0),
    },
  };
}

/**
 * Format a full admin invitation detail payload reusing the canonical public
 * invitation mapper and adding admin-only metadata (`stats_token`, timestamps, RSVP counts).
 * @param {object} invitationRow
 * @param {object[]} [agendaRows=[]]
 * @param {object|null} [statsRow=null]
 */
export function formatAdminInvitationDetail(
  invitationRow,
  agendaRows = [],
  statsRow = null,
) {
  const base = formatInvitationResponse(invitationRow, agendaRows);

  return {
    ...base,
    stats_token: invitationRow.stats_token,
    created_at: toIsoTimestamp(invitationRow.created_at),
    updated_at: toIsoTimestamp(invitationRow.updated_at),
    stats: {
      total_wishes: Number(statsRow?.total_wishes ?? 0),
      attending_count: Number(statsRow?.attending_count ?? 0),
      attending_guests: Number(statsRow?.attending_guests ?? 0),
    },
  };
}
