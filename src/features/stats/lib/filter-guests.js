/**
 * Pure search & filter helpers for the Host Guest Statistics Dashboard.
 */

export const GUEST_FILTERS = {
  ALL: "ALL",
  ATTENDING: "ATTENDING",
  NOT_ATTENDING: "NOT_ATTENDING",
  MAYBE: "MAYBE",
  PRIVATE: "PRIVATE",
};

/**
 * Count guests per filter category in a single pass.
 * @param {Array<object>} guests
 */
export function countGuestFilters(guests = []) {
  const counts = {
    [GUEST_FILTERS.ALL]: guests.length,
    [GUEST_FILTERS.ATTENDING]: 0,
    [GUEST_FILTERS.NOT_ATTENDING]: 0,
    [GUEST_FILTERS.MAYBE]: 0,
    [GUEST_FILTERS.PRIVATE]: 0,
  };

  for (const guest of guests) {
    const status = guest.attendance_status || guest.attendance || "MAYBE";
    if (status === GUEST_FILTERS.ATTENDING) {
      counts[GUEST_FILTERS.ATTENDING] += 1;
    } else if (status === GUEST_FILTERS.NOT_ATTENDING) {
      counts[GUEST_FILTERS.NOT_ATTENDING] += 1;
    } else {
      counts[GUEST_FILTERS.MAYBE] += 1;
    }

    if (guest.is_public === false) {
      counts[GUEST_FILTERS.PRIVATE] += 1;
    }
  }

  return counts;
}

/**
 * Filter guest responses by status/privacy mode and free-text query (name or wish text).
 * @param {Array<object>} guests
 * @param {{ filter?: string, query?: string }} [criteria]
 * @returns {Array<object>}
 */
export function filterGuests(guests = [], criteria = {}) {
  const { filter = GUEST_FILTERS.ALL, query = "" } = criteria;
  const normalizedQuery = query.trim().toLowerCase();

  return guests.filter((guest) => {
    const status = guest.attendance_status || guest.attendance || "MAYBE";

    if (filter === GUEST_FILTERS.PRIVATE) {
      if (guest.is_public !== false) return false;
    } else if (filter !== GUEST_FILTERS.ALL && status !== filter) {
      return false;
    }

    if (!normalizedQuery) {
      return true;
    }

    const name = String(guest.guest_name || guest.name || "").toLowerCase();
    const message = String(guest.message || "").toLowerCase();
    return name.includes(normalizedQuery) || message.includes(normalizedQuery);
  });
}
