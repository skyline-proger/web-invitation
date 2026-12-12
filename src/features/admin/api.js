/**
 * Operator Admin API client (uses HttpOnly session cookie via `credentials: "include"`).
 */

const API_URL = import.meta.env.VITE_API_URL || "";

async function parseJsonSafe(response) {
  try {
    return await response.json();
  } catch {
    return {};
  }
}

function createApiError(response, json, fallback) {
  const error = new Error(json?.error || fallback);
  error.status = response.status;
  error.code = json?.code;
  return error;
}

async function adminRequest(path, options = {}) {
  const headers = {
    ...(options.body ? { "Content-Type": "application/json" } : {}),
    ...(options.headers || {}),
  };

  const response = await fetch(`${API_URL}${path}`, {
    ...options,
    headers,
    credentials: "include",
  });

  const json = await parseJsonSafe(response);
  if (!response.ok) {
    throw createApiError(response, json, "Admin API request failed");
  }
  return json;
}

export async function fetchAdminSession() {
  const json = await adminRequest("/api/admin/auth/session", { method: "GET" });
  return json.data;
}

export async function loginAdmin(secret) {
  const json = await adminRequest("/api/admin/auth/login", {
    method: "POST",
    body: JSON.stringify({ secret }),
  });
  return json.data;
}

export async function logoutAdmin() {
  const json = await adminRequest("/api/admin/auth/logout", {
    method: "POST",
  });
  return json.data;
}

export async function fetchAdminInvitations(filters = {}) {
  const params = new URLSearchParams();
  if (filters.q) params.set("q", filters.q);
  if (filters.event_type) params.set("event_type", filters.event_type);
  if (filters.template_id) params.set("template_id", filters.template_id);
  if (filters.is_active === "true" || filters.is_active === "false") {
    params.set("is_active", filters.is_active);
  }
  if (filters.limit) params.set("limit", String(filters.limit));
  if (filters.offset) params.set("offset", String(filters.offset));

  const queryStr = params.toString();
  const json = await adminRequest(
    `/api/admin/invitations${queryStr ? `?${queryStr}` : ""}`,
    { method: "GET" },
  );
  return {
    data: Array.isArray(json.data) ? json.data : [],
    pagination: json.pagination || null,
  };
}

export async function fetchAdminInvitation(uid) {
  const json = await adminRequest(
    `/api/admin/invitations/${encodeURIComponent(uid)}`,
    { method: "GET" },
  );
  return json.data;
}

export async function createAdminInvitationApi(payload) {
  const json = await adminRequest("/api/admin/invitations", {
    method: "POST",
    body: JSON.stringify(payload),
  });
  return json.data;
}

export async function updateAdminInvitationApi(uid, patch) {
  const json = await adminRequest(
    `/api/admin/invitations/${encodeURIComponent(uid)}`,
    {
      method: "PATCH",
      body: JSON.stringify(patch),
    },
  );
  return json.data;
}

export async function replaceAdminAgendaApi(uid, agenda) {
  const json = await adminRequest(
    `/api/admin/invitations/${encodeURIComponent(uid)}/agenda`,
    {
      method: "PUT",
      body: JSON.stringify({ agenda }),
    },
  );
  return json.data;
}

export async function rotateAdminStatsTokenApi(uid) {
  const json = await adminRequest(
    `/api/admin/invitations/${encodeURIComponent(uid)}/rotate-stats-token`,
    { method: "POST" },
  );
  return json.data;
}

export async function deleteAdminInvitationApi(uid, { hard = false } = {}) {
  const suffix = hard ? "?hard=true" : "";
  const json = await adminRequest(
    `/api/admin/invitations/${encodeURIComponent(uid)}${suffix}`,
    { method: "DELETE" },
  );
  return json.data;
}
