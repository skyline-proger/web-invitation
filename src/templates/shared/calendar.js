/**
 * Pure calendar & agenda formatting helpers shared across all templates.
 */

/**
 * Resolve concise start time label for an agenda item.
 * @param {object} eventData
 * @returns {string}
 */
export function getAgendaDisplayTime(eventData) {
  if (!eventData) return "";
  return (
    eventData.startTime?.substring(0, 5) ||
    eventData.time_label?.split("-")[0]?.trim() ||
    eventData.time_label ||
    ""
  );
}

/**
 * Resolve full time range label (e.g., "18:00 – 19:00") for schedule cards.
 * @param {object} eventData
 * @returns {string}
 */
export function getAgendaTimeRange(eventData) {
  if (!eventData) return "";
  if (eventData.time_label) {
    return eventData.time_label;
  }
  const start = eventData.startTime?.substring(0, 5) || "";
  const end = eventData.endTime?.substring(0, 5) || "";
  if (start && end && end !== start) {
    return `${start} – ${end}`;
  }
  return start;
}

/**
 * Build a Google Calendar "Add Event" URL for an agenda item.
 * @param {object} eventData
 * @returns {string}
 */
export function buildGoogleCalendarUrl(eventData) {
  if (!eventData) return "https://calendar.google.com/calendar/render";

  const datePart = String(eventData.date || "").slice(0, 10);
  const startPart = (eventData.startTime || "18:00").substring(0, 5);
  const endPart = (eventData.endTime || startPart).substring(0, 5);
  const startDate = new Date(`${datePart}T${startPart}:00`);
  const endDate = new Date(`${datePart}T${endPart}:00`);

  const formatDate = (date) =>
    Number.isNaN(date.getTime())
      ? ""
      : date.toISOString().replace(/-|:|\.\d+/g, "");

  const datesParam =
    formatDate(startDate) && formatDate(endDate)
      ? `&dates=${formatDate(startDate)}/${formatDate(endDate)}`
      : "";

  const timeZone = eventData.timeZone || "Asia/Almaty";
  return `https://calendar.google.com/calendar/render?action=TEMPLATE&text=${encodeURIComponent(
    eventData.title || "",
  )}${datesParam}&details=${encodeURIComponent(
    eventData.description || "",
  )}&location=${encodeURIComponent(
    eventData.location || "",
  )}&ctz=${encodeURIComponent(timeZone)}`;
}
