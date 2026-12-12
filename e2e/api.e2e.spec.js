/**
 * E2E API flow tests against the consolidated Hono app (mocked PostgreSQL pool).
 */

import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import app from "../src/server/index.js";
import {
  MOCK_INVITATION_ID,
  MOCK_STATS_TOKEN,
  createMockAgenda,
  createMockInvitation,
  createMockStats,
  createMockWish,
} from "../src/server/test-utils.js";

vi.mock("../src/server/lib/db-client.js", () => ({
  getDbClient: vi.fn(),
}));

import { getDbClient } from "../src/server/lib/db-client.js";

function createE2eMockPool() {
  const mockInvitation = createMockInvitation({ uid: "e2e-test-wedding" });
  const mockDemoInvitation = createMockInvitation({
    uid: "demo",
    stats_token: "demo-secret-token-should-bypass",
  });
  const mockAgenda = [createMockAgenda()];
  const mockWishes = [
    createMockWish({
      id: 1,
      guest_name: "Guest One",
      adults_count: 2,
      is_public: true,
    }),
    createMockWish({
      id: 2,
      guest_name: "Guest Two",
      attendance_status: "MAYBE",
      adults_count: 1,
      is_public: true,
    }),
    createMockWish({
      id: 3,
      guest_name: "Private Host Guest",
      attendance_status: "ATTENDING",
      adults_count: 3,
      children_count: 2,
      message: "Private family wish",
      is_public: false,
    }),
  ];
  const publicWishes = mockWishes.filter((wish) => wish.is_public);

  return {
    query: vi.fn(async (sql, params) => {
      if (sql.includes("DELETE FROM wishes")) {
        return params[0] === 1 && params[1] === MOCK_INVITATION_ID
          ? { rows: [{ id: 1 }] }
          : { rows: [] };
      }

      if (sql.includes("FROM invitations")) {
        if (params[0] === "e2e-test-wedding") {
          return { rows: [mockInvitation] };
        }
        if (params[0] === "demo") {
          return { rows: [mockDemoInvitation] };
        }
        return { rows: [] };
      }

      if (sql.includes("FROM agenda")) {
        return { rows: mockAgenda };
      }

      if (sql.includes("AND idempotency_key = $2")) {
        if (params[1] === "replay-key-1234") {
          return { rows: [mockWishes[0]] };
        }
        return { rows: [] };
      }

      if (sql.includes("AS recent_count")) {
        return { rows: [{ recent_count: 0 }] };
      }

      if (sql.includes("LOWER(BTRIM(guest_name))")) {
        if (String(params[1]).toLowerCase() === "existing guest") {
          return { rows: [{ id: 1 }] };
        }
        return { rows: [] };
      }

      if (sql.includes("ORDER BY created_at DESC")) {
        let rows = sql.includes("is_public = TRUE") ? publicWishes : mockWishes;
        if (sql.includes("attendance_status = $2")) {
          rows = rows.filter((wish) => wish.attendance_status === params[1]);
        }
        return { rows };
      }

      if (sql.includes("SELECT COUNT(*) AS count")) {
        let rows = sql.includes("is_public = TRUE") ? publicWishes : mockWishes;
        if (sql.includes("attendance_status = $2")) {
          rows = rows.filter((wish) => wish.attendance_status === params[1]);
        }
        return { rows: [{ count: String(rows.length) }] };
      }

      if (sql.includes("attending_adults")) {
        return { rows: [createMockStats()] };
      }

      if (sql.includes("INSERT INTO wishes")) {
        return {
          rows: [
            createMockWish({
              id: 3,
              invitation_id: params[0],
              guest_name: params[1],
              attendance_status: params[2],
              adults_count: params[3],
              children_count: params[4],
              message: params[5],
              is_public: params[6],
            }),
          ],
        };
      }

      return { rows: [] };
    }),
  };
}

describe("E2E: MyShaqyru.kz API", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    getDbClient.mockResolvedValue(createE2eMockPool());
  });
  it("GET /api/invitation/:uid returns backward-compatible + SaaS payload and correlation header", async () => {
    const res = await app.request("/api/invitation/e2e-test-wedding");
    const json = await res.json();

    expect(res.status).toBe(200);
    expect(res.headers.get("x-request-id")).toBeTruthy();
    expect(json.success).toBe(true);
    expect(json.data.template_id).toBe("classic-floral");
    expect(json.data.event_type).toBe("wedding");
    expect(json.data.groomName).toBe("Бауыржан");
    expect(json.data.agenda).toHaveLength(1);
    expect(json.data.id).toBe(MOCK_INVITATION_ID);
    expect(json.data.stats_token).toBeUndefined();
  });

  it("GET /api/invitation/:uid returns 404 for unknown slug and 400 for invalid format", async () => {
    expect((await app.request("/api/invitation/non-existent")).status).toBe(
      404,
    );
    expect((await app.request("/api/invitation/INVALID_UID")).status).toBe(400);
  });

  it("supports GET/POST/DELETE /api/:uid/wishes, idempotency replay, and duplicate guard", async () => {
    const listRes = await app.request("/api/e2e-test-wedding/wishes");
    const listJson = await listRes.json();
    expect(listRes.status).toBe(200);
    expect(listJson.data).toHaveLength(2);
    expect(listJson.pagination.total).toBe(2);

    const createRes = await app.request("/api/e2e-test-wedding/wishes", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        name: "New Guest",
        message: "Happy wedding!",
        attendance: "ATTENDING",
        adults_count: 2,
        children_count: 1,
        is_public: true,
      }),
    });
    const createJson = await createRes.json();
    expect(createRes.status).toBe(201);
    expect(createJson.data).toMatchObject({
      guest_name: "New Guest",
      name: "New Guest",
      adults_count: 2,
      children_count: 1,
      is_public: true,
    });

    const replayRes = await app.request("/api/e2e-test-wedding/wishes", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        name: "Guest One",
        message: "Double tap",
        idempotency_key: "replay-key-1234",
      }),
    });
    expect(replayRes.status).toBe(200);
    expect((await replayRes.json()).data.id).toBe(1);

    const dupRes = await app.request("/api/e2e-test-wedding/wishes", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name: "Existing Guest", message: "Duplicate" }),
    });
    expect(dupRes.status).toBe(409);
    expect((await dupRes.json()).code).toBe("DUPLICATE_WISH");

    expect(
      (
        await app.request("/api/e2e-test-wedding/wishes/1", {
          method: "DELETE",
        })
      ).status,
    ).toBe(403);
    expect(
      (
        await app.request("/api/demo/wishes/1", {
          method: "DELETE",
        })
      ).status,
    ).toBe(403);
    expect(
      (
        await app.request("/api/e2e-test-wedding/wishes/1", {
          method: "DELETE",
          headers: { "x-stats-key": MOCK_STATS_TOKEN },
        })
      ).status,
    ).toBe(200);
    expect(
      (
        await app.request("/api/e2e-test-wedding/wishes/999", {
          method: "DELETE",
          headers: { "x-stats-key": MOCK_STATS_TOKEN },
        })
      ).status,
    ).toBe(404);
  });

  it("POST /api/wishes alias creates RSVP with uid in payload", async () => {
    const res = await app.request("/api/wishes", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        uid: "e2e-test-wedding",
        guest_name: "Alias Guest",
        message: "Best wishes!",
        adults_count: 3,
      }),
    });
    const json = await res.json();

    expect(res.status).toBe(201);
    expect(json.data.guest_name).toBe("Alias Guest");
    expect(json.data.adults_count).toBe(3);
  });

  it("GET /api/:uid/stats enforces stats_token (403 vs 200) and bypasses for demo", async () => {
    const missingKeyRes = await app.request("/api/e2e-test-wedding/stats");
    expect(missingKeyRes.status).toBe(403);
    expect((await missingKeyRes.json()).error).toBe(
      "Invalid or missing stats access key",
    );

    const wrongKeyRes = await app.request(
      "/api/e2e-test-wedding/stats?key=wrong-key",
    );
    expect(wrongKeyRes.status).toBe(403);

    const validQueryRes = await app.request(
      `/api/e2e-test-wedding/stats?key=${MOCK_STATS_TOKEN}`,
    );
    const validQueryJson = await validQueryRes.json();

    expect(validQueryRes.status).toBe(200);
    expect(validQueryRes.headers.get("cache-control")).toBe("no-store");
    expect(validQueryJson.data).toMatchObject({
      attending: "10",
      not_attending: "2",
      maybe: "3",
      total: "15",
      attending_adults: 18,
      attending_children: 5,
      attending_guests: 23,
    });

    const validHeaderRes = await app.request("/api/e2e-test-wedding/stats", {
      headers: { "x-stats-key": MOCK_STATS_TOKEN },
    });
    expect(validHeaderRes.status).toBe(200);

    const demoRes = await app.request("/api/demo/stats");
    expect(demoRes.status).toBe(200);
  });

  it("GET /api/:uid/guests enforces stats_token, bypasses for demo, and includes private wishes", async () => {
    const publicRes = await app.request("/api/e2e-test-wedding/wishes");
    const publicJson = await publicRes.json();
    expect(publicRes.status).toBe(200);
    expect(publicJson.data.every((item) => item.is_public === true)).toBe(true);
    expect(publicJson.data).toHaveLength(2);

    const forbiddenRes = await app.request("/api/e2e-test-wedding/guests");
    expect(forbiddenRes.status).toBe(403);
    expect((await forbiddenRes.json()).error).toBe(
      "Invalid or missing stats access key",
    );

    const hostRes = await app.request(
      `/api/e2e-test-wedding/guests?key=${MOCK_STATS_TOKEN}`,
    );
    const hostJson = await hostRes.json();
    expect(hostRes.status).toBe(200);
    expect(hostRes.headers.get("cache-control")).toBe("no-store");
    expect(hostJson.data).toHaveLength(3);
    expect(hostJson.data.some((item) => item.is_public === false)).toBe(true);
    expect(hostJson.pagination.total).toBe(3);

    const filteredRes = await app.request(
      "/api/e2e-test-wedding/guests?status=ATTENDING",
      { headers: { "x-stats-key": MOCK_STATS_TOKEN } },
    );
    const filteredJson = await filteredRes.json();
    expect(filteredRes.status).toBe(200);
    expect(filteredJson.data).toHaveLength(2);

    const demoGuestsRes = await app.request("/api/demo/guests");
    expect(demoGuestsRes.status).toBe(200);

    expect((await app.request("/api/missing-uid/guests")).status).toBe(404);
  });

  it("POST /api/:uid/wishes normalizes NOT_ATTENDING counts to 0 and preserves private flag", async () => {
    const res = await app.request("/api/e2e-test-wedding/wishes", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        guest_name: "Declining Guest",
        message: "Wish you happiness!",
        attendance_status: "NOT_ATTENDING",
        adults_count: 4,
        children_count: 2,
        is_public: false,
      }),
    });
    const json = await res.json();

    expect(res.status).toBe(201);
    expect(json.data).toMatchObject({
      guest_name: "Declining Guest",
      attendance_status: "NOT_ATTENDING",
      adults_count: 0,
      children_count: 0,
      is_public: false,
    });
  });

  it("enforces explicit CORS allowlist and blocks untrusted origins", async () => {
    const allowedRes = await app.request("/api/invitation/e2e-test-wedding", {
      headers: { Origin: "https://myshaqyru.kz" },
    });
    expect(allowedRes.headers.get("access-control-allow-origin")).toBe(
      "https://myshaqyru.kz",
    );

    const previewRes = await app.request("/api/invitation/e2e-test-wedding", {
      headers: { Origin: "https://myshaqyru-preview.vercel.app" },
    });
    expect(previewRes.headers.get("access-control-allow-origin")).toBe(
      "https://myshaqyru-preview.vercel.app",
    );

    const blockedRes = await app.request("/api/invitation/e2e-test-wedding", {
      headers: { Origin: "https://evil.example" },
    });
    expect(blockedRes.headers.get("access-control-allow-origin")).toBeNull();
  });

  it("GET /api/og/:uid serves dynamic Open Graph HTML for link crawlers", async () => {
    const res = await app.request("/api/og/e2e-test-wedding", {
      headers: {
        "x-forwarded-proto": "https",
        "x-forwarded-host": "myshaqyru.kz",
      },
    });
    const html = await res.text();

    expect(res.status).toBe(200);
    expect(html).toContain("Бауыржан мен Айзеренің үйлену тойы");
    expect(html).toContain(
      "https://myshaqyru.kz/brand/logo-icon-emerald-card.png",
    );
    expect(html).toContain("https://myshaqyru.kz/e2e-test-wedding");
  });
});

describe("E2E Operator Admin Studio Lifecycle (/api/admin/*)", () => {
  const originalSecret = process.env.ADMIN_SECRET;

  function createStatefulAdminPool() {
    const invitations = new Map();
    const agendas = new Map();
    let nextAgendaId = 1;

    const query = vi.fn(async (sql, params = []) => {
      if (sql === "BEGIN" || sql === "COMMIT" || sql === "ROLLBACK") {
        return { rows: [] };
      }

      if (sql.includes("FROM admin_login_attempts")) {
        return { rows: [{ recent_count: 0 }] };
      }
      if (
        sql.includes("INSERT INTO admin_login_attempts") ||
        sql.includes("DELETE FROM admin_login_attempts")
      ) {
        return { rows: [] };
      }

      if (sql.includes("INSERT INTO invitations")) {
        const [uid, event_type, template_id, is_active, stats_token, event_date, contentJson] =
          params;
        const row = {
          id: `uuid-${uid}`,
          uid,
          owner_id: null,
          event_type,
          template_id,
          is_active,
          stats_token,
          event_date,
          content: JSON.parse(contentJson),
          created_at: "2026-06-01T10:00:00.000Z",
          updated_at: "2026-06-01T10:00:00.000Z",
        };
        invitations.set(uid, row);
        agendas.set(row.id, []);
        return { rows: [row] };
      }

      if (sql.includes("INSERT INTO agenda")) {
        const [
          invitation_id,
          sort_order,
          event_date,
          time_label,
          start_time,
          end_time,
          titleJson,
          descJson,
          location,
          address,
        ] = params;
        const row = {
          id: nextAgendaId++,
          invitation_id,
          sort_order,
          event_date,
          time_label,
          start_time,
          end_time,
          title: JSON.parse(titleJson),
          description: JSON.parse(descJson),
          location,
          address,
        };
        const list = agendas.get(invitation_id) || [];
        list.push(row);
        agendas.set(invitation_id, list);
        return { rows: [row] };
      }

      if (sql.includes("DELETE FROM agenda")) {
        agendas.set(params[0], []);
        return { rows: [] };
      }

      if (sql.includes("SET stats_token")) {
        const row = invitations.get(params[0]);
        if (!row) return { rows: [] };
        row.stats_token = params[1];
        row.updated_at = "2026-06-01T11:00:00.000Z";
        return { rows: [{ uid: row.uid, stats_token: row.stats_token, updated_at: row.updated_at }] };
      }

      if (sql.includes("SET is_active = FALSE")) {
        const row = invitations.get(params[0]);
        if (!row) return { rows: [] };
        row.is_active = false;
        return { rows: [{ uid: row.uid, is_active: false }] };
      }

      if (sql.includes("UPDATE invitations")) {
        const [id, event_type, template_id, is_active, event_date, contentJson] =
          params;
        const row = [...invitations.values()].find((item) => item.id === id);
        if (!row) return { rows: [] };
        row.event_type = event_type;
        row.template_id = template_id;
        row.is_active = is_active;
        row.event_date = event_date;
        row.content = JSON.parse(contentJson);
        return { rows: [row] };
      }

      if (sql.includes("FROM invitations") && sql.includes("WHERE uid = $1")) {
        const row = invitations.get(params[0]);
        if (!row) return { rows: [] };
        if (sql.includes("AND is_active = TRUE") && !row.is_active) {
          return { rows: [] };
        }
        return { rows: [row] };
      }

      if (sql.includes("FROM agenda")) {
        return { rows: agendas.get(params[0]) || [] };
      }

      if (sql.includes("FROM wishes")) {
        return {
          rows: [{ total_wishes: 0, attending_count: 0, attending_guests: 0 }],
        };
      }

      return { rows: [] };
    });

    return {
      query,
      connect: vi.fn(async () => ({ query, release: vi.fn() })),
    };
  }

  beforeEach(() => {
    vi.clearAllMocks();
    process.env.ADMIN_SECRET = "e2e-operator-secret-123";
    getDbClient.mockResolvedValue(createStatefulAdminPool());
  });

  afterEach(() => {
    if (originalSecret === undefined) {
      delete process.env.ADMIN_SECRET;
    } else {
      process.env.ADMIN_SECRET = originalSecret;
    }
  });

  it("runs login -> create draft -> preview draft -> activate & edit -> replace agenda -> rotate token -> deactivate -> logout", async () => {
    // 1. Login and capture HttpOnly session cookie
    const loginRes = await app.request("/api/admin/auth/login", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ secret: "e2e-operator-secret-123" }),
    });
    expect(loginRes.status).toBe(200);
    const cookie = (loginRes.headers.get("set-cookie") || "").split(";")[0];
    expect(cookie).toContain("ms_admin_session=");

    // 2. Create draft invitation (`is_active: false`)
    const createRes = await app.request("/api/admin/invitations", {
      method: "POST",
      headers: { "Content-Type": "application/json", Cookie: cookie },
      body: JSON.stringify({
        uid: "e2e-client-2026",
        event_type: "kyz_uzatu",
        template_id: "kazakh-royal",
        is_active: false,
        event_date: "2026-09-20",
        content: {
          default_locale: "kz",
          locales: {
            kz: {
              title: "Дананың қыз ұзату тойы",
              hosts: { groom_name: "Ербол", bride_name: "Дана" },
              venue: { name: "Ақсарай" },
            },
          },
        },
        agenda: [
          {
            start_time: "18:00",
            end_time: "19:00",
            title: { kz: "Қарсы алу", ru: "Сбор гостей" },
          },
        ],
      }),
    });
    const created = (await createRes.json()).data;
    expect(createRes.status).toBe(201);
    expect(created.is_active).toBe(false);
    const initialToken = created.stats_token;
    expect(initialToken).toMatch(/^[a-f0-9]{32}$/);

    // 3. Draft is hidden publicly (404) but accessible via authenticated ?preview=1
    expect(
      (await app.request("/api/invitation/e2e-client-2026")).status,
    ).toBe(404);
    expect(
      (await app.request("/api/invitation/e2e-client-2026?preview=1")).status,
    ).toBe(404);

    const previewRes = await app.request(
      "/api/invitation/e2e-client-2026?preview=1",
      { headers: { Cookie: cookie } },
    );
    expect(previewRes.status).toBe(200);
    expect(previewRes.headers.get("cache-control")).toBe("no-store");
    expect((await previewRes.json()).data.title).toBe(
      "Дананың қыз ұзату тойы",
    );

    // 4. Activate & update venue via PATCH
    const patchRes = await app.request("/api/admin/invitations/e2e-client-2026", {
      method: "PATCH",
      headers: { "Content-Type": "application/json", Cookie: cookie },
      body: JSON.stringify({
        is_active: true,
        content: { locales: { kz: { venue: { name: "Ақсарай Grand" } } } },
      }),
    });
    expect(patchRes.status).toBe(200);

    // 5. Replace agenda transactionally
    const agendaRes = await app.request(
      "/api/admin/invitations/e2e-client-2026/agenda",
      {
        method: "PUT",
        headers: { "Content-Type": "application/json", Cookie: cookie },
        body: JSON.stringify({
          agenda: [
            {
              start_time: "17:30",
              end_time: "18:30",
              title: { kz: "Фуршет", ru: "Фуршет" },
            },
            {
              start_time: "18:30",
              end_time: "23:00",
              title: { kz: "Негізгі бөлім", ru: "Основная часть" },
            },
          ],
        }),
      },
    );
    expect(agendaRes.status).toBe(200);
    expect((await agendaRes.json()).data.agenda).toHaveLength(2);

    // 6. Verify live public invitation now serves updated venue + 2 agenda items (without stats_token)
    const publicRes = await app.request("/api/invitation/e2e-client-2026");
    const publicJson = await publicRes.json();
    expect(publicRes.status).toBe(200);
    expect(publicJson.data.location).toBe("Ақсарай Grand");
    expect(publicJson.data.agenda).toHaveLength(2);
    expect(publicJson.data.stats_token).toBeUndefined();

    // 7. Rotate host stats token
    const rotateRes = await app.request(
      "/api/admin/invitations/e2e-client-2026/rotate-stats-token",
      { method: "POST", headers: { Cookie: cookie } },
    );
    const rotated = (await rotateRes.json()).data;
    expect(rotateRes.status).toBe(200);
    expect(rotated.stats_token).not.toBe(initialToken);

    // 8. Soft-deactivate & verify public route returns 404 again
    const delRes = await app.request("/api/admin/invitations/e2e-client-2026", {
      method: "DELETE",
      headers: { Cookie: cookie },
    });
    expect(delRes.status).toBe(200);
    expect(
      (await app.request("/api/invitation/e2e-client-2026")).status,
    ).toBe(404);

    // 9. Logout clears cookie
    const logoutRes = await app.request("/api/admin/auth/logout", {
      method: "POST",
      headers: { Cookie: cookie },
    });
    expect(logoutRes.status).toBe(200);
    expect(logoutRes.headers.get("set-cookie")).toContain("Max-Age=0");
  });
});
