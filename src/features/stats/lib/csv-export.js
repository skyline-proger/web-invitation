/**
 * Pure CSV serialization & UTF-8 BOM download helpers for host guest export.
 * Protects against RFC-4180 delimiter/newline breakage and Excel formula injection.
 */

import { DEFAULT_STATS_LANG, getStatsCopy } from "./i18n.js";

export const ATTENDANCE_STATUS_LABELS = getStatsCopy("kz").statusLabels;

const FORMULA_PREFIX_PATTERN = /^[\t\r ]*[=+\-@]/;

/**
 * Format an ISO timestamp in Asia/Almaty timezone.
 * @param {string|Date|null|undefined} value
 * @param {"display" | "csv"} [mode="display"]
 * @returns {string}
 */
export function formatGuestTimestamp(value, mode = "display") {
  if (!value) return "";
  const date = value instanceof Date ? value : new Date(value);
  if (Number.isNaN(date.getTime())) return "";

  const parts = new Intl.DateTimeFormat("en-GB", {
    timeZone: "Asia/Almaty",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  }).formatToParts(date);

  const map = Object.fromEntries(parts.map((part) => [part.type, part.value]));
  if (mode === "csv") {
    return `${map.year}-${map.month}-${map.day} ${map.hour}:${map.minute}`;
  }
  return `${map.day}.${map.month}.${map.year}, ${map.hour}:${map.minute}`;
}

/**
 * Escape a single CSV cell per RFC-4180 and neutralize Excel formula triggers.
 * @param {unknown} rawValue
 * @returns {string}
 */
export function escapeCsvCell(rawValue) {
  if (rawValue === null || rawValue === undefined) {
    return "";
  }

  let text = String(rawValue);

  // Neutralize spreadsheet formula injection (=, +, -, @, leading tab/CR)
  if (
    FORMULA_PREFIX_PATTERN.test(text) ||
    text.startsWith("\t") ||
    text.startsWith("\r")
  ) {
    text = `'${text}`;
  }

  if (/[",\r\n]/.test(text)) {
    return `"${text.replace(/"/g, '""')}"`;
  }

  return text;
}

/**
 * Serialize guest/RSVP entries into a localized UTF-8 BOM CSV string ready for Microsoft Excel.
 * @param {Array<object>} guests
 * @param {"kz" | "ru"} [lang="kz"]
 * @returns {string}
 */
export function buildGuestsCsv(guests = [], lang = DEFAULT_STATS_LANG) {
  const copy = getStatsCopy(lang);
  const headerLine = copy.csvHeaders.map(escapeCsvCell).join(",");

  const dataLines = guests.map((guest) => {
    const status = guest.attendance_status || guest.attendance || "MAYBE";
    const statusLabel = copy.statusLabels[status] || status;
    const isNotAttending = status === "NOT_ATTENDING";
    const adults = isNotAttending ? 0 : Number(guest.adults_count ?? 1);
    const children = isNotAttending ? 0 : Number(guest.children_count ?? 0);
    const confirmedTotal = status === "ATTENDING" ? adults + children : 0;
    const visibility =
      guest.is_public === false
        ? copy.csvVisibilityPrivate
        : copy.csvVisibilityPublic;

    const row = [
      guest.guest_name || guest.name || "",
      statusLabel,
      adults,
      children,
      confirmedTotal,
      visibility,
      guest.message || "",
      formatGuestTimestamp(guest.created_at, "csv"),
    ];

    return row.map(escapeCsvCell).join(",");
  });

  return `\uFEFF${[headerLine, ...dataLines].join("\r\n")}\r\n`;
}

/**
 * Trigger browser download of the localized UTF-8 BOM guest CSV file.
 * @param {Array<object>} guests
 * @param {string} uid
 * @param {"kz" | "ru"} [lang="kz"]
 */
export function downloadGuestsCsv(guests, uid, lang = DEFAULT_STATS_LANG) {
  const csvContent = buildGuestsCsv(guests, lang);
  const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);

  const safeUid = String(uid || "event").replace(/[^a-z0-9-]/gi, "-");
  const dateStamp = new Date().toISOString().slice(0, 10);

  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = `guests-${safeUid}-${dateStamp}.csv`;
  document.body.appendChild(anchor);
  anchor.click();
  document.body.removeChild(anchor);
  URL.revokeObjectURL(url);
}
