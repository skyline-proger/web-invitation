const API_URL = import.meta.env.VITE_API_URL || "";

async function parseJsonSafe(response) {
  try {
    return await response.json();
  } catch {
    return {};
  }
}

function createApiError(response, json, fallbackMessage) {
  const error = new Error(json?.error || fallbackMessage);
  error.status = response.status;
  error.code = json?.code;
  return error;
}

/**
 * Fetch public wishes for an invitation
 * @param {string} uid - Invitation UID
 * @param {object} options - Query options (limit, offset)
 * @returns {Promise<Array>} Wishes list
 */
export async function fetchWishes(uid, options = {}) {
  const { limit = 50, offset = 0 } = options;
  const url = new URL(`${API_URL}/api/${uid}/wishes`, window.location.origin);
  url.searchParams.set("limit", String(limit));
  url.searchParams.set("offset", String(offset));

  const response = await fetch(url);
  const json = await parseJsonSafe(response);

  if (!response.ok) {
    throw createApiError(response, json, "Failed to fetch wishes");
  }
  return json.data || json;
}

/**
 * Create a new wish / RSVP
 * Supports legacy (`name`, `attendance`) and SaaS (`guest_name`, `attendance_status`,
 * `adults_count`, `children_count`, `is_public`, `idempotency_key`) fields.
 * @param {string} uid - Invitation UID
 * @param {object} wishData - Wish/RSVP payload
 * @returns {Promise<object>} Created (or idempotently replayed) wish object
 */
export async function createWish(uid, wishData) {
  const headers = {
    "Content-Type": "application/json",
  };
  if (wishData?.idempotency_key) {
    headers["X-Idempotency-Key"] = wishData.idempotency_key;
  }

  const response = await fetch(`${API_URL}/api/${uid}/wishes`, {
    method: "POST",
    headers,
    body: JSON.stringify(wishData),
  });

  const json = await parseJsonSafe(response);

  if (!response.ok) {
    throw createApiError(response, json, "Failed to create wish");
  }
  return json.data || json;
}

/**
 * Check if guest has already submitted a wish
 * @param {string} uid - Invitation UID
 * @param {string} name - Guest name
 * @returns {Promise<object>} Response with hasSubmitted boolean
 */
export async function checkWishSubmitted(uid, name) {
  const response = await fetch(
    `${API_URL}/api/${uid}/wishes/check/${encodeURIComponent(name)}`,
  );
  const json = await parseJsonSafe(response);

  if (!response.ok) {
    throw createApiError(response, json, "Failed to check wish status");
  }
  return json.data !== undefined ? json.data : json;
}

/**
 * Delete a wish (host moderation — requires valid stats access key)
 * @param {string} uid - Invitation UID
 * @param {number} wishId - Wish ID to delete
 * @param {string} [key] - Host stats access key sent via X-Stats-Key header
 * @returns {Promise<object>} Response with deletion confirmation
 */
export async function deleteWish(uid, wishId, key) {
  const headers = key ? { "X-Stats-Key": key } : undefined;
  const response = await fetch(`${API_URL}/api/${uid}/wishes/${wishId}`, {
    method: "DELETE",
    headers,
  });
  const json = await parseJsonSafe(response);

  if (!response.ok) {
    throw createApiError(response, json, "Failed to delete wish");
  }
  return json.data || json;
}

/**
 * Get attendance and family headcount statistics
 * @param {string} uid - Invitation UID
 * @param {string} [key] - Optional per-invitation stats access key (sent via X-Stats-Key header)
 * @returns {Promise<object>} Response with stats data
 */
export async function fetchAttendanceStats(uid, key) {
  const url = new URL(`${API_URL}/api/${uid}/stats`, window.location.origin);
  const headers = key ? { "X-Stats-Key": key } : undefined;

  const response = await fetch(url, { headers });
  const json = await parseJsonSafe(response);

  if (!response.ok) {
    throw createApiError(response, json, "Failed to fetch stats");
  }
  return json.data || json;
}

/**
 * Fetch full guest/RSVP list for hosts (includes private wishes)
 * @param {string} uid - Invitation UID
 * @param {{ key?: string, limit?: number, offset?: number, status?: string }} [options]
 * @returns {Promise<{ data: Array, pagination: object | null }>}
 */
export async function fetchHostGuests(uid, options = {}) {
  const { key, limit = 500, offset = 0, status } = options;
  const url = new URL(`${API_URL}/api/${uid}/guests`, window.location.origin);
  url.searchParams.set("limit", String(limit));
  url.searchParams.set("offset", String(offset));
  if (status) {
    url.searchParams.set("status", status);
  }
  const headers = key ? { "X-Stats-Key": key } : undefined;

  const response = await fetch(url, { headers });
  const json = await parseJsonSafe(response);

  if (!response.ok) {
    throw createApiError(response, json, "Failed to fetch guest list");
  }
  return {
    data: Array.isArray(json.data) ? json.data : [],
    pagination: json.pagination || null,
  };
}

/**
 * Get invitation details
 * @param {string} uid - Invitation UID
 * @param {object} [options] - Optional query params (lang: "kz" | "ru", preview: boolean)
 * @returns {Promise<object>} Invitation data
 */
export async function fetchInvitation(uid, options = {}) {
  const url = new URL(
    `${API_URL}/api/invitation/${uid}`,
    window.location.origin,
  );
  if (options.lang) {
    url.searchParams.set("lang", options.lang);
  }
  if (options.preview) {
    url.searchParams.set("preview", "1");
  }

  const response = await fetch(
    url,
    options.preview ? { credentials: "include" } : undefined,
  );
  const json = await parseJsonSafe(response);

  if (!response.ok) {
    throw createApiError(response, json, "Failed to fetch invitation");
  }
  return json.data || json;
}
