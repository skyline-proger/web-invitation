/**
 * Pure mappers transforming PostgreSQL invitation + agenda rows into
 * backward-compatible frontend payloads enriched with SaaS metadata.
 */

const FALLBACK_LOCALE_ORDER = ["kz", "ru"];

/**
 * Resolve a localized string from a JSONB map (`{ kz, ru }`) or plain string.
 * @param {string|Record<string, string>|null|undefined} value
 * @param {string} [lang="kz"]
 * @returns {string}
 */
export function resolveLocalized(value, lang = "kz") {
  if (typeof value === "string") {
    return value;
  }
  if (!value || typeof value !== "object") {
    return "";
  }

  const candidates = [
    lang,
    ...FALLBACK_LOCALE_ORDER.filter((l) => l !== lang),
    ...Object.keys(value),
  ];

  for (const key of candidates) {
    const candidate = value[key];
    if (typeof candidate === "string" && candidate.trim().length > 0) {
      return candidate;
    }
  }

  return "";
}

/**
 * Pick a nested field from `content.locales[lang]` with locale fallback.
 * @param {object} content
 * @param {string} lang
 * @param {string[]} pathSegments
 * @returns {string}
 */
function pickLocaleField(content, lang, pathSegments) {
  const locales = content?.locales;
  if (!locales || typeof locales !== "object") {
    return "";
  }

  const order = [
    lang,
    ...FALLBACK_LOCALE_ORDER.filter((l) => l !== lang),
    ...Object.keys(locales),
  ];

  for (const code of order) {
    let cursor = locales[code];
    for (const seg of pathSegments) {
      cursor = cursor?.[seg];
    }
    if (typeof cursor === "string" && cursor.trim().length > 0) {
      return cursor;
    }
  }

  return "";
}

/**
 * Normalize a PostgreSQL DATE (string or Date) to YYYY-MM-DD without timezone drift.
 * @param {string|Date|null|undefined} value
 * @returns {string}
 */
export function normalizeDateOnly(value) {
  if (!value) return "";
  if (typeof value === "string") {
    if (/^\d{4}-\d{2}-\d{2}$/.test(value)) {
      return value;
    }
    return value.slice(0, 10);
  }
  if (value instanceof Date && !Number.isNaN(value.getTime())) {
    return value.toISOString().slice(0, 10);
  }
  return "";
}

/**
 * Format a single normalized agenda row for both legacy and localized consumers.
 * @param {object} row
 * @param {string} [lang="kz"]
 * @param {string} [fallbackDate=""]
 */
export function formatAgendaRow(row, lang = "kz", fallbackDate = "") {
  const titleI18n =
    row.title && typeof row.title === "object"
      ? row.title
      : { kz: row.title || "", ru: "" };
  const descriptionI18n =
    row.description && typeof row.description === "object"
      ? row.description
      : { kz: row.description || "", ru: "" };

  const startTime = row.start_time || "";
  const endTime = row.end_time || "";
  const timeLabel =
    row.time_label ||
    (startTime && endTime ? `${startTime} - ${endTime}` : startTime);

  const [labelStart = "", labelEnd = ""] = timeLabel
    .split("-")
    .map((part) => part.trim());

  return {
    id: row.id,
    sort_order: Number(row.sort_order ?? 0),
    time_label: timeLabel,
    title: resolveLocalized(titleI18n, lang),
    description: resolveLocalized(descriptionI18n, lang),
    title_i18n: titleI18n,
    description_i18n: descriptionI18n,
    date: normalizeDateOnly(row.event_date) || fallbackDate,
    startTime: startTime || labelStart,
    endTime: endTime || labelEnd,
    location: row.location || "",
    address: row.address || "",
  };
}

/**
 * Build GET /api/invitation/:uid payload preserving all existing frontend keys
 * while exposing SaaS metadata (`id`, `uid`, `event_type`, `template_id`, `is_active`, `event_date`, `content`).
 * @param {object} invitation
 * @param {object[]} [agendaRows=[]]
 * @param {string} [requestedLang]
 */
export function formatInvitationResponse(
  invitation,
  agendaRows = [],
  requestedLang,
) {
  const content =
    invitation.content && typeof invitation.content === "object"
      ? invitation.content
      : {};

  const lang = requestedLang || content.default_locale || "kz";
  const eventDate = normalizeDateOnly(invitation.event_date);
  const maps = content.maps || {};
  const media = content.media || {};
  const banks = Array.isArray(content.banks) ? content.banks : [];

  return {
    // Canonical SaaS metadata
    id: invitation.id,
    uid: invitation.uid,
    event_type: invitation.event_type || "wedding",
    template_id: invitation.template_id || "classic-floral",
    is_active: invitation.is_active !== false,
    event_date: eventDate,
    locale: lang,
    content,

    // Backward-compatible flat fields expected by the existing SPA
    title: pickLocaleField(content, lang, ["title"]),
    description: pickLocaleField(content, lang, ["description"]),
    groomName: pickLocaleField(content, lang, ["hosts", "groom_name"]),
    brideName: pickLocaleField(content, lang, ["hosts", "bride_name"]),
    parentGroom: pickLocaleField(content, lang, ["hosts", "parent_groom"]),
    parentBride: pickLocaleField(content, lang, ["hosts", "parent_bride"]),
    date: eventDate,
    time: pickLocaleField(content, lang, ["venue", "time_label"]),
    location: pickLocaleField(content, lang, ["venue", "name"]),
    address: pickLocaleField(content, lang, ["venue", "address"]),
    maps_url: maps.url || "",
    maps_embed: maps.embed || "",
    ogImage: media.og_image ?? null,
    favicon: media.favicon ?? null,
    audio: media.audio ?? null,

    // Related schedule & optional banks
    agenda: agendaRows.map((row) => formatAgendaRow(row, lang, eventDate)),
    banks,
  };
}
