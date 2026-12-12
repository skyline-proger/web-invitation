/**
 * Unit tests for Invitation API routes (SaaS JSONB schema + backward compatibility).
 */

import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { Hono } from "hono";
import invitationRoutes from "./routes.js";
import ogRoutes from "./og.js";
import {
  ADMIN_SESSION_COOKIE,
  createAdminSessionToken,
} from "../admin/auth.js";
import {
  createMockPool,
  createMockInvitation,
  createMockAgenda,
} from "../../test-utils.js";

vi.mock("../../lib/db-client.js", () => ({
  getDbClient: vi.fn(),
}));

import { getDbClient } from "../../lib/db-client.js";

describe("invitation routes", () => {
  let app;

  const originalAdminSecret = process.env.ADMIN_SECRET;

  beforeEach(() => {
    vi.clearAllMocks();
    app = new Hono();
    app.route("/invitation", invitationRoutes);
  });

  afterEach(() => {
    if (originalAdminSecret === undefined) {
      delete process.env.ADMIN_SECRET;
    } else {
      process.env.ADMIN_SECRET = originalAdminSecret;
    }
  });

  it("returns active invitation with SaaS metadata, legacy fields, and localized agenda", async () => {
    const mockInvitation = createMockInvitation();
    const mockAgenda = [
      createMockAgenda({ id: 1, sort_order: 1 }),
      createMockAgenda({
        id: 2,
        sort_order: 2,
        time_label: "19:00 - 20:00",
        start_time: "19:00",
        end_time: "20:00",
        title: { kz: "Тойдың ашылуы", ru: "Открытие тоя" },
      }),
    ];

    const mockPool = createMockPool({
      "FROM invitations": { rows: [mockInvitation] },
      "FROM agenda": { rows: mockAgenda },
    });
    getDbClient.mockResolvedValue(mockPool);

    const res = await app.request("/invitation/atyrau-toy-2026");
    const json = await res.json();

    expect(res.status).toBe(200);
    expect(json.success).toBe(true);
    // SaaS metadata
    expect(json.data.id).toBe(mockInvitation.id);
    expect(json.data.uid).toBe("atyrau-toy-2026");
    expect(json.data.event_type).toBe("wedding");
    expect(json.data.template_id).toBe("classic-floral");
    expect(json.data.is_active).toBe(true);
    expect(json.data.event_date).toBe("2026-06-20");
    // Private host stats token must never leak in public invitation payload
    expect(json.data.stats_token).toBeUndefined();
    // Backward-compatible flat fields
    expect(json.data.groomName).toBe("Бауыржан");
    expect(json.data.brideName).toBe("Айзере");
    expect(json.data.date).toBe("2026-06-20");
    expect(json.data.location).toBe("Салтанат сарайы");
    expect(json.data.banks).toEqual([]);
    // Agenda
    expect(json.data.agenda).toHaveLength(2);
    expect(json.data.agenda[0]).toMatchObject({
      sort_order: 1,
      time_label: "18:00 - 19:00",
      title: "Қонақтарды қарсы алу",
      date: "2026-06-20",
      startTime: "18:00",
      endTime: "19:00",
    });
  });

  it("resolves Russian copy on ?lang=ru with Kazakh fallback for missing fields", async () => {
    const mockInvitation = createMockInvitation();
    const mockAgenda = [createMockAgenda()];

    const mockPool = createMockPool({
      "FROM invitations": { rows: [mockInvitation] },
      "FROM agenda": { rows: mockAgenda },
    });
    getDbClient.mockResolvedValue(mockPool);

    const res = await app.request("/invitation/atyrau-toy-2026?lang=ru");
    const json = await res.json();

    expect(res.status).toBe(200);
    expect(json.data.locale).toBe("ru");
    expect(json.data.title).toBe("Свадьба Бауыржана и Айзере");
    expect(json.data.location).toBe("Дворец торжеств");
    // parent_bride omitted in ru locale -> falls back to kz
    expect(json.data.parentBride).toBe("Қайрат & Салтанат");
    expect(json.data.agenda[0].title).toBe("Сбор гостей");
  });

  it("returns 404 when invitation does not exist or is inactive", async () => {
    const mockPool = createMockPool({
      "FROM invitations": { rows: [] },
    });
    getDbClient.mockResolvedValue(mockPool);

    const res = await app.request("/invitation/inactive-or-missing");
    const json = await res.json();

    expect(res.status).toBe(404);
    expect(json.success).toBe(false);
    expect(json.code).toBe("NOT_FOUND");
  });

  it("rejects malformed UID format with 400", async () => {
    const res = await app.request("/invitation/INVALID_UID");
    expect(res.status).toBe(400);
  });

  it("returns inactive draft invitation on ?preview=1 only when a valid operator cookie is present", async () => {
    process.env.ADMIN_SECRET = "test-preview-operator-secret";
    const draftInvitation = createMockInvitation({
      uid: "draft-client-2026",
      is_active: false,
    });
    const mockPool = createMockPool({
      "FROM invitations": (sql) => {
        if (sql.includes("is_active = TRUE")) {
          return { rows: [] };
        }
        return { rows: [draftInvitation] };
      },
      "FROM agenda": { rows: [createMockAgenda()] },
    });
    getDbClient.mockResolvedValue(mockPool);

    // Anonymous caller passing ?preview=1 still gets 404 (fail-closed)
    const anonRes = await app.request("/invitation/draft-client-2026?preview=1");
    expect(anonRes.status).toBe(404);

    // Authenticated operator cookie unlocks draft preview with no-store
    const issued = createAdminSessionToken({});
    const adminRes = await app.request(
      "/invitation/draft-client-2026?preview=1",
      {
        headers: {
          Cookie: `${ADMIN_SESSION_COOKIE}=${issued.token}`,
        },
      },
    );
    const adminJson = await adminRes.json();

    expect(adminRes.status).toBe(200);
    expect(adminRes.headers.get("cache-control")).toBe("no-store");
    expect(adminJson.data.uid).toBe("draft-client-2026");
    expect(adminJson.data.is_active).toBe(false);
    expect(adminJson.data.stats_token).toBeUndefined();
  });

  it("returns sanitized 500 on database error", async () => {
    getDbClient.mockResolvedValue({
      query: vi.fn().mockRejectedValue(new Error("Connection timeout")),
    });

    const res = await app.request("/invitation/atyrau-toy-2026");
    const json = await res.json();

    expect(res.status).toBe(500);
    expect(json.success).toBe(false);
    expect(json.error).toBe("Internal server error");
  });
});

describe("og preview routes", () => {
  let app;

  beforeEach(() => {
    vi.clearAllMocks();
    app = new Hono();
    app.route("/og", ogRoutes);
  });

  it("renders escaped Open Graph HTML for active invitation and falls back from missing legacy og_image", async () => {
    const mockInvitation = createMockInvitation({
      content: {
        ...createMockInvitation().content,
        locales: {
          kz: {
            ...createMockInvitation().content.locales.kz,
            title: 'Арман & <script>"Әсел"</script>',
            description: "Құтты <b>тойға</b> шақыру",
          },
        },
      },
    });

    getDbClient.mockResolvedValue(
      createMockPool({ "FROM invitations": { rows: [mockInvitation] } }),
    );

    const res = await app.request("/og/atyrau-toy-2026", {
      headers: {
        "x-forwarded-proto": "https",
        "x-forwarded-host": "myshaqyru.kz",
      },
    });
    const html = await res.text();

    expect(res.status).toBe(200);
    expect(res.headers.get("content-type")).toContain("text/html");
    expect(res.headers.get("cache-control")).toContain("s-maxage=300");
    expect(html).toContain(
      'property="og:title" content="Арман &amp; &lt;script&gt;&quot;Әсел&quot;&lt;/script&gt;"',
    );
    expect(html).not.toContain("<script>");
    expect(html).toContain(
      'property="og:image" content="https://myshaqyru.kz/brand/logo-icon-emerald-card.png"',
    );
    expect(html).toContain(
      'property="og:url" content="https://myshaqyru.kz/atyrau-toy-2026"',
    );
  });

  it("returns 404 fallback brand OG HTML for missing invitation", async () => {
    getDbClient.mockResolvedValue(
      createMockPool({ "FROM invitations": { rows: [] } }),
    );

    const res = await app.request("/og/non-existent");
    const html = await res.text();

    expect(res.status).toBe(404);
    expect(res.headers.get("cache-control")).toBe("no-store");
    expect(html).toContain("MyShaqyru.kz");
  });
});
