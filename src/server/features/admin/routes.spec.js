/**
 * Unit tests for Operator Admin authentication, rate limiting, CSRF origin
 * validation, and Invitation / Agenda / Token CRUD endpoints.
 */

import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { Hono } from "hono";
import adminRoutes from "./routes.js";
import {
  ADMIN_SESSION_COOKIE,
  createAdminSessionToken,
} from "./auth.js";
import {
  createMockAgenda,
  createMockInvitation,
  createMockPool,
} from "../../test-utils.js";

vi.mock("../../lib/db-client.js", () => ({
  getDbClient: vi.fn(),
}));

import { getDbClient } from "../../lib/db-client.js";

const TEST_ADMIN_SECRET = "super-secret-operator-key-2026";

function authHeaders(token, extra = {}) {
  return {
    Cookie: `${ADMIN_SESSION_COOKIE}=${token}`,
    ...extra,
  };
}

describe("admin auth & CRUD routes", () => {
  let app;
  const originalSecret = process.env.ADMIN_SECRET;

  beforeEach(() => {
    vi.clearAllMocks();
    process.env.ADMIN_SECRET = TEST_ADMIN_SECRET;
    app = new Hono();
    app.route("/admin", adminRoutes);
  });

  afterEach(() => {
    if (originalSecret === undefined) {
      delete process.env.ADMIN_SECRET;
    } else {
      process.env.ADMIN_SECRET = originalSecret;
    }
  });

  describe("operator authentication & rate limiting", () => {
    it("fails closed with 503 on login when ADMIN_SECRET is unset", async () => {
      delete process.env.ADMIN_SECRET;

      const sessionRes = await app.request("/admin/auth/session");
      const sessionJson = await sessionRes.json();
      expect(sessionRes.status).toBe(200);
      expect(sessionJson.data).toMatchObject({
        authenticated: false,
        configured: false,
      });

      const loginRes = await app.request("/admin/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ secret: "anything" }),
      });
      const loginJson = await loginRes.json();
      expect(loginRes.status).toBe(503);
      expect(loginJson.code).toBe("ADMIN_NOT_CONFIGURED");
    });

    it("rejects wrong secret (401), records failed attempt, and rate-limits after 5 failures (429)", async () => {
      let failedCount = 0;
      const mockPool = createMockPool({
        "AS recent_count": () => ({ rows: [{ recent_count: failedCount }] }),
        "INSERT INTO admin_login_attempts": () => {
          failedCount += 1;
          return { rows: [] };
        },
      });
      getDbClient.mockResolvedValue(mockPool);

      const badRes = await app.request("/admin/auth/login", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-forwarded-for": "203.0.113.10",
        },
        body: JSON.stringify({ secret: "wrong-secret" }),
      });
      expect(badRes.status).toBe(401);
      expect(failedCount).toBe(1);

      failedCount = 5;
      const limitedRes = await app.request("/admin/auth/login", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-forwarded-for": "203.0.113.10",
        },
        body: JSON.stringify({ secret: TEST_ADMIN_SECRET }),
      });
      const limitedJson = await limitedRes.json();
      expect(limitedRes.status).toBe(429);
      expect(limitedJson.code).toBe("RATE_LIMITED");
      expect(limitedRes.headers.get("retry-after")).toBe("900");
    });

    it("issues HttpOnly SameSite=Lax cookie on valid login, validates session, and clears on logout", async () => {
      const mockPool = createMockPool({
        "AS recent_count": { rows: [{ recent_count: 0 }] },
        "DELETE FROM admin_login_attempts": { rows: [] },
      });
      getDbClient.mockResolvedValue(mockPool);

      const loginRes = await app.request("https://myshaqyru.kz/admin/auth/login", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Origin: "https://myshaqyru.kz",
        },
        body: JSON.stringify({ secret: TEST_ADMIN_SECRET }),
      });
      const loginJson = await loginRes.json();

      expect(loginRes.status).toBe(200);
      expect(loginJson.data.authenticated).toBe(true);
      expect(loginJson.data.expiresAt).toBeDefined();

      const setCookieHeader = loginRes.headers.get("set-cookie") || "";
      expect(setCookieHeader).toContain(`${ADMIN_SESSION_COOKIE}=`);
      expect(setCookieHeader).toContain("HttpOnly");
      expect(setCookieHeader).toContain("SameSite=Lax");
      expect(setCookieHeader).toContain("Path=/api");
      expect(setCookieHeader).toContain("Secure");

      const cookiePair = setCookieHeader.split(";")[0];
      const sessionRes = await app.request("/admin/auth/session", {
        headers: { Cookie: cookiePair },
      });
      const sessionJson = await sessionRes.json();
      expect(sessionRes.status).toBe(200);
      expect(sessionJson.data.authenticated).toBe(true);

      const logoutRes = await app.request("/admin/auth/logout", {
        method: "POST",
      });
      expect(logoutRes.status).toBe(200);
      expect(logoutRes.headers.get("set-cookie")).toContain("Max-Age=0");
    });

    it("rejects untrusted Origin on mutating requests (403) and invalid/expired cookies (401)", async () => {
      const valid = createAdminSessionToken({});
      const expired = createAdminSessionToken({}, { nowMs: 1_000, ttlSeconds: 10 });

      const csrfRes = await app.request("/admin/invitations", {
        method: "POST",
        headers: authHeaders(valid.token, {
          "Content-Type": "application/json",
          Origin: "https://evil.example",
        }),
        body: JSON.stringify({}),
      });
      expect(csrfRes.status).toBe(403);
      expect((await csrfRes.json()).code).toBe("FORBIDDEN_ORIGIN");

      // Missing cookie
      expect((await app.request("/admin/invitations")).status).toBe(401);
      // Tampered signature
      expect(
        (
          await app.request("/admin/invitations", {
            headers: authHeaders(`${valid.token}tampered`),
          })
        ).status,
      ).toBe(401);
      // Expired token
      expect(
        (
          await app.request("/admin/invitations", {
            headers: authHeaders(expired.token),
          })
        ).status,
      ).toBe(401);
    });
  });

  describe("protected invitation & agenda CRUD", () => {
    it("GET /admin/invitations returns active and draft records with RSVP summary and stats_token", async () => {
      const valid = createAdminSessionToken({});
      const row = {
        ...createMockInvitation({ uid: "client-draft", is_active: false }),
        total_wishes: 4,
        attending_count: 3,
        attending_guests: 7,
      };
      const mockPool = createMockPool({
        "LEFT JOIN": { rows: [row] },
        "SELECT COUNT(*)::int AS count": { rows: [{ count: 1 }] },
      });
      getDbClient.mockResolvedValue(mockPool);

      const res = await app.request("/admin/invitations?q=client&is_active=false", {
        headers: authHeaders(valid.token),
      });
      const json = await res.json();

      expect(res.status).toBe(200);
      expect(res.headers.get("cache-control")).toBe("no-store");
      expect(json.data).toHaveLength(1);
      expect(json.data[0]).toMatchObject({
        uid: "client-draft",
        is_active: false,
        stats_token: row.stats_token,
        stats: { total_wishes: 4, attending_count: 3, attending_guests: 7 },
      });
      expect(json.pagination.total).toBe(1);
    });

    it("POST /admin/invitations creates invitation + agenda transactionally and enforces validation & duplicate 409", async () => {
      const valid = createAdminSessionToken({});

      // Reserved UID rejected with 400
      const reservedRes = await app.request("/admin/invitations", {
        method: "POST",
        headers: authHeaders(valid.token, { "Content-Type": "application/json" }),
        body: JSON.stringify({
          uid: "admin",
          event_type: "wedding",
          template_id: "kazakh-royal",
          event_date: "2026-09-01",
          content: { locales: { kz: { title: "Test" } } },
        }),
      });
      expect(reservedRes.status).toBe(400);

      // Unsafe map URL scheme rejected with 400
      const badUrlRes = await app.request("/admin/invitations", {
        method: "POST",
        headers: authHeaders(valid.token, { "Content-Type": "application/json" }),
        body: JSON.stringify({
          uid: "valid-client-2026",
          event_type: "wedding",
          template_id: "kazakh-royal",
          event_date: "2026-09-01",
          content: {
            locales: { kz: { title: "Той" } },
            maps: { embed: "javascript:alert(1)" },
          },
        }),
      });
      expect(badUrlRes.status).toBe(400);

      // Happy path with initial agenda
      const createdRow = createMockInvitation({
        uid: "arman-asel-2026",
        template_id: "kazakh-royal",
      });
      const createdAgenda = createMockAgenda({ sort_order: 1 });
      const mockPool = createMockPool({
        "INSERT INTO invitations": { rows: [createdRow] },
        "INSERT INTO agenda": { rows: [createdAgenda] },
      });
      getDbClient.mockResolvedValue(mockPool);

      const createRes = await app.request("/admin/invitations", {
        method: "POST",
        headers: authHeaders(valid.token, { "Content-Type": "application/json" }),
        body: JSON.stringify({
          uid: "arman-asel-2026",
          event_type: "wedding",
          template_id: "kazakh-royal",
          event_date: "2026-09-01",
          content: {
            default_locale: "kz",
            locales: {
              kz: { title: "Арман мен Әселдің тойы" },
            },
          },
          agenda: [
            {
              start_time: "18:00",
              end_time: "19:00",
              title: { kz: "Қонақтарды қарсы алу", ru: "Сбор гостей" },
            },
          ],
        }),
      });
      const createJson = await createRes.json();

      expect(createRes.status).toBe(201);
      expect(createJson.data.uid).toBe("arman-asel-2026");
      expect(createJson.data.stats_token).toBeTruthy();
      expect(createJson.data.agenda).toHaveLength(1);
      expect(mockPool.connect).toHaveBeenCalledTimes(1);
      expect(mockPool.release).toHaveBeenCalledTimes(1);

      // Duplicate UID -> 409
      const dupPool = createMockPool({
        "INSERT INTO invitations": () => {
          const err = new Error("duplicate key");
          err.code = "23505";
          throw err;
        },
      });
      getDbClient.mockResolvedValue(dupPool);

      const dupRes = await app.request("/admin/invitations", {
        method: "POST",
        headers: authHeaders(valid.token, { "Content-Type": "application/json" }),
        body: JSON.stringify({
          uid: "arman-asel-2026",
          event_type: "wedding",
          template_id: "kazakh-royal",
          event_date: "2026-09-01",
          content: { locales: { kz: { title: "Арман мен Әселдің тойы" } } },
        }),
      });
      expect(dupRes.status).toBe(409);
      expect((await dupRes.json()).code).toBe("UID_ALREADY_EXISTS");
    });

    it("PATCH /admin/invitations/:uid merges nested content without clobbering untouched locales", async () => {
      const valid = createAdminSessionToken({});
      const existing = createMockInvitation({ uid: "merge-test" });
      let savedContent = null;

      const mockPool = createMockPool({
        "SELECT": (sql) => {
          if (sql.includes("FROM invitations")) return { rows: [existing] };
          if (sql.includes("FROM agenda")) return { rows: [] };
          if (sql.includes("FROM wishes"))
            return {
              rows: [{ total_wishes: 0, attending_count: 0, attending_guests: 0 }],
            };
          return { rows: [] };
        },
        "UPDATE invitations": (_sql, params) => {
          savedContent = JSON.parse(params[5]);
          return {
            rows: [
              {
                ...existing,
                template_id: params[2],
                content: savedContent,
              },
            ],
          };
        },
      });
      getDbClient.mockResolvedValue(mockPool);

      const res = await app.request("/admin/invitations/merge-test", {
        method: "PATCH",
        headers: authHeaders(valid.token, { "Content-Type": "application/json" }),
        body: JSON.stringify({
          template_id: "minimal-editorial",
          content: {
            locales: {
              kz: { title: "Жаңартылған атау" },
            },
          },
        }),
      });
      const json = await res.json();

      expect(res.status).toBe(200);
      expect(json.data.template_id).toBe("minimal-editorial");
      expect(savedContent.locales.kz.title).toBe("Жаңартылған атау");
      // Existing RU locale and KZ venue were preserved cleanly
      expect(savedContent.locales.ru.title).toBe("Свадьба Бауыржана и Айзере");
      expect(savedContent.locales.kz.venue.name).toBe("Салтанат сарайы");
    });

    it("PUT /admin/invitations/:uid/agenda replaces agenda items atomically", async () => {
      const valid = createAdminSessionToken({});
      const existing = createMockInvitation({ uid: "agenda-test", is_active: false });
      const insertedItems = [];

      const mockPool = createMockPool({
        "FROM invitations": { rows: [existing] },
        "DELETE FROM agenda": { rows: [] },
        "INSERT INTO agenda": (_sql, params) => {
          const row = createMockAgenda({
            id: insertedItems.length + 10,
            sort_order: params[1],
            time_label: params[3],
            start_time: params[4],
            end_time: params[5],
            title: JSON.parse(params[6]),
            description: JSON.parse(params[7]),
          });
          insertedItems.push(row);
          return { rows: [row] };
        },
      });
      getDbClient.mockResolvedValue(mockPool);

      const res = await app.request("/admin/invitations/agenda-test/agenda", {
        method: "PUT",
        headers: authHeaders(valid.token, { "Content-Type": "application/json" }),
        body: JSON.stringify({
          agenda: [
            {
              start_time: "18:00",
              end_time: "19:00",
              title: { kz: "Келу", ru: "Сбор" },
            },
            {
              start_time: "19:00",
              end_time: "22:00",
              title: { kz: "Дастархан", ru: "Банкет" },
            },
          ],
        }),
      });
      const json = await res.json();

      expect(res.status).toBe(200);
      expect(json.data.agenda).toHaveLength(2);
      expect(json.data.agenda[0].sort_order).toBe(1);
      expect(json.data.agenda[1].sort_order).toBe(2);
      expect(mockPool.connect).toHaveBeenCalledTimes(1);
    });

    it("POST /admin/invitations/:uid/rotate-stats-token returns fresh 32-char hex token", async () => {
      const valid = createAdminSessionToken({});
      const mockPool = createMockPool({
        "SET stats_token": (_sql, params) => ({
          rows: [
            {
              uid: params[0],
              stats_token: params[1],
              updated_at: "2026-06-01T12:00:00.000Z",
            },
          ],
        }),
      });
      getDbClient.mockResolvedValue(mockPool);

      const res = await app.request(
        "/admin/invitations/atyrau-toy-2026/rotate-stats-token",
        {
          method: "POST",
          headers: authHeaders(valid.token),
        },
      );
      const json = await res.json();

      expect(res.status).toBe(200);
      expect(json.data.uid).toBe("atyrau-toy-2026");
      expect(json.data.stats_token).toMatch(/^[a-f0-9]{32}$/);
    });

    it("DELETE /admin/invitations/:uid soft-deactivates by default, hard-deletes non-demo on ?hard=true, and protects demos", async () => {
      const valid = createAdminSessionToken({});
      const mockPool = createMockPool({
        "SET is_active = FALSE": (_sql, params) => ({
          rows: [{ uid: params[0], is_active: false }],
        }),
        "DELETE FROM invitations": (_sql, params) => ({
          rows: [{ uid: params[0] }],
        }),
      });
      getDbClient.mockResolvedValue(mockPool);

      const softRes = await app.request("/admin/invitations/test-order-1", {
        method: "DELETE",
        headers: authHeaders(valid.token),
      });
      expect(softRes.status).toBe(200);
      expect((await softRes.json()).data).toEqual({
        uid: "test-order-1",
        mode: "soft",
        is_active: false,
      });

      const hardRes = await app.request(
        "/admin/invitations/test-order-1?hard=true",
        {
          method: "DELETE",
          headers: authHeaders(valid.token),
        },
      );
      expect(hardRes.status).toBe(200);
      expect((await hardRes.json()).data).toEqual({
        uid: "test-order-1",
        mode: "hard",
        deleted: true,
      });

      const demoHardRes = await app.request("/admin/invitations/demo?hard=true", {
        method: "DELETE",
        headers: authHeaders(valid.token),
      });
      expect(demoHardRes.status).toBe(400);
      expect((await demoHardRes.json()).code).toBe("PROTECTED_DEMO");
    });
  });
});
