/**
 * Unit tests for Wishes / RSVP API routes (privacy, deduplication, idempotency, rate limiting).
 */

import { describe, it, expect, vi, beforeEach } from "vitest";
import { Hono } from "hono";
import wishesRoutes from "./routes.js";
import { verifyStatsToken } from "./helpers.js";
import { getHostWishesForUid, getStatsForUid } from "./service.js";
import {
  MOCK_INVITATION_ID,
  MOCK_STATS_TOKEN,
  createMockPool,
  createMockStats,
  createMockWish,
} from "../../test-utils.js";

vi.mock("../../lib/db-client.js", () => ({
  getDbClient: vi.fn(),
}));

import { getDbClient } from "../../lib/db-client.js";

describe("wishes routes", () => {
  let app;

  beforeEach(() => {
    vi.clearAllMocks();
    app = new Hono();
    app.route("/:uid/wishes", wishesRoutes);
  });

  describe("GET /:uid/wishes", () => {
    it("returns paginated public wishes with both canonical and legacy keys", async () => {
      const mockWishes = [
        createMockWish({ id: 1, guest_name: "Айдар", adults_count: 2 }),
        createMockWish({ id: 2, guest_name: "Сәуле", children_count: 2 }),
      ];

      const mockPool = createMockPool({
        "FROM invitations": {
          rows: [{ id: MOCK_INVITATION_ID, uid: "atyrau-toy-2026" }],
        },
        "ORDER BY created_at DESC": { rows: mockWishes },
        "SELECT COUNT(*)": { rows: [{ count: "2" }] },
      });
      getDbClient.mockResolvedValue(mockPool);

      const res = await app.request("/atyrau-toy-2026/wishes?limit=10&offset=0");
      const json = await res.json();

      expect(res.status).toBe(200);
      expect(json.success).toBe(true);
      expect(json.data).toHaveLength(2);
      expect(json.data[0]).toMatchObject({
        guest_name: "Айдар",
        name: "Айдар",
        attendance_status: "ATTENDING",
        attendance: "ATTENDING",
        adults_count: 2,
        is_public: true,
      });
      expect(json.pagination).toEqual({ total: 2, limit: 10, offset: 0 });
      // Verify public-only filter is enforced in SQL
      const listCall = mockPool.query.mock.calls.find((call) =>
        call[0].includes("ORDER BY created_at DESC"),
      );
      expect(listCall[0]).toContain("is_public = TRUE");
    });

    it("returns 404 for missing or inactive invitation", async () => {
      getDbClient.mockResolvedValue(
        createMockPool({ "FROM invitations": { rows: [] } }),
      );

      const res = await app.request("/missing-uid/wishes");
      expect(res.status).toBe(404);
    });
  });

  describe("POST /:uid/wishes", () => {
    it("creates a family-aware wish and exposes canonical + legacy fields", async () => {
      const mockPool = createMockPool({
        "FROM invitations": {
          rows: [{ id: MOCK_INVITATION_ID, uid: "atyrau-toy-2026" }],
        },
        "LOWER(BTRIM(guest_name))": { rows: [] },
        "INSERT INTO wishes": (_sql, params) => ({
          rows: [
            createMockWish({
              id: 10,
              invitation_id: params[0],
              guest_name: params[1],
              attendance_status: params[2],
              adults_count: params[3],
              children_count: params[4],
              message: params[5],
              is_public: params[6],
            }),
          ],
        }),
      });
      getDbClient.mockResolvedValue(mockPool);

      const res = await app.request("/atyrau-toy-2026/wishes", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          guest_name: "Ерлан",
          message: "Бақытты болыңыздар!",
          attendance_status: "ATTENDING",
          adults_count: 2,
          children_count: 1,
          is_public: false,
        }),
      });
      const json = await res.json();

      expect(res.status).toBe(201);
      expect(json.success).toBe(true);
      expect(json.data).toMatchObject({
        guest_name: "Ерлан",
        name: "Ерлан",
        attendance_status: "ATTENDING",
        attendance: "ATTENDING",
        adults_count: 2,
        children_count: 1,
        is_public: false,
      });
    });

    it("absorbs double-tap retries via idempotency_key with 200 and no duplicate insert", async () => {
      const existingWish = createMockWish({ id: 7, guest_name: "Айдар" });
      const mockPool = createMockPool({
        "FROM invitations": {
          rows: [{ id: MOCK_INVITATION_ID, uid: "atyrau-toy-2026" }],
        },
        "AND idempotency_key = $2": { rows: [existingWish] },
      });
      getDbClient.mockResolvedValue(mockPool);

      const res = await app.request("/atyrau-toy-2026/wishes", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "X-Idempotency-Key": "550e8400-e29b-41d4-a716-446655440000",
        },
        body: JSON.stringify({
          name: "Айдар",
          message: "Құтты болсын!",
        }),
      });
      const json = await res.json();

      expect(res.status).toBe(200);
      expect(json.success).toBe(true);
      expect(json.data.id).toBe(7);
      expect(
        mockPool.query.mock.calls.some((call) =>
          call[0].includes("INSERT INTO wishes"),
        ),
      ).toBe(false);
    });

    it("returns 409 DUPLICATE_WISH on duplicate guest name", async () => {
      const mockPool = createMockPool({
        "FROM invitations": {
          rows: [{ id: MOCK_INVITATION_ID, uid: "atyrau-toy-2026" }],
        },
        "LOWER(BTRIM(guest_name))": { rows: [{ id: 1 }] },
      });
      getDbClient.mockResolvedValue(mockPool);

      const res = await app.request("/atyrau-toy-2026/wishes", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name: "Айдар", message: "Again" }),
      });
      const json = await res.json();

      expect(res.status).toBe(409);
      expect(json.code).toBe("DUPLICATE_WISH");
    });

    it("returns 429 RATE_LIMITED when submitter exceeds sliding-window threshold", async () => {
      const mockPool = createMockPool({
        "FROM invitations": {
          rows: [{ id: MOCK_INVITATION_ID, uid: "atyrau-toy-2026" }],
        },
        "AS recent_count": { rows: [{ recent_count: 5 }] },
      });
      getDbClient.mockResolvedValue(mockPool);

      const res = await app.request("/atyrau-toy-2026/wishes", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "X-Forwarded-For": "203.0.113.10",
        },
        body: JSON.stringify({ name: "Spammer", message: "Burst" }),
      });
      const json = await res.json();

      expect(res.status).toBe(429);
      expect(json.code).toBe("RATE_LIMITED");
    });

    it("rejects invalid body with 400", async () => {
      const res = await app.request("/atyrau-toy-2026/wishes", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name: "", message: "" }),
      });
      expect(res.status).toBe(400);
    });
  });

  describe("GET /:uid/wishes/check/:name & DELETE /:uid/wishes/:id", () => {
    it("checks guest submission status case-insensitively", async () => {
      getDbClient.mockResolvedValue(
        createMockPool({
          "FROM invitations": {
            rows: [{ id: MOCK_INVITATION_ID, uid: "atyrau-toy-2026" }],
          },
          "LOWER(BTRIM(guest_name))": { rows: [{ id: 1 }] },
        }),
      );

      const res = await app.request("/atyrau-toy-2026/wishes/check/Existing");
      const json = await res.json();

      expect(res.status).toBe(200);
      expect(json.hasSubmitted).toBe(true);
    });

    it("enforces host stats_token on DELETE (including demo) and validates wish ID", async () => {
      getDbClient.mockResolvedValue(
        createMockPool({
          "FROM invitations": (_sql, params) => {
            if (params[0] === "atyrau-toy-2026") {
              return {
                rows: [
                  {
                    id: MOCK_INVITATION_ID,
                    uid: "atyrau-toy-2026",
                    stats_token: MOCK_STATS_TOKEN,
                  },
                ],
              };
            }
            if (params[0] === "demo") {
              return {
                rows: [
                  {
                    id: MOCK_INVITATION_ID,
                    uid: "demo",
                    stats_token: MOCK_STATS_TOKEN,
                  },
                ],
              };
            }
            return { rows: [] };
          },
          "DELETE FROM wishes": (_sql, params) =>
            params[0] === 1 && params[1] === MOCK_INVITATION_ID
              ? { rows: [{ id: 1 }] }
              : { rows: [] },
        }),
      );

      // Unauthenticated DELETE is rejected (403)
      const unauthRes = await app.request("/atyrau-toy-2026/wishes/1", {
        method: "DELETE",
      });
      expect(unauthRes.status).toBe(403);
      expect((await unauthRes.json()).code).toBe("FORBIDDEN");

      // Keyless DELETE on demo is also rejected (no demo bypass on mutations)
      const demoUnauthRes = await app.request("/demo/wishes/1", {
        method: "DELETE",
      });
      expect(demoUnauthRes.status).toBe(403);

      // Authenticated DELETE succeeds with X-Stats-Key
      const okRes = await app.request("/atyrau-toy-2026/wishes/1", {
        method: "DELETE",
        headers: { "x-stats-key": MOCK_STATS_TOKEN },
      });
      expect(okRes.status).toBe(200);
      expect(okRes.headers.get("cache-control")).toBe("no-store");

      // Non-existent wish returns 404 when authorized
      const missingWishRes = await app.request("/atyrau-toy-2026/wishes/999", {
        method: "DELETE",
        headers: { "x-stats-key": MOCK_STATS_TOKEN },
      });
      expect(missingWishRes.status).toBe(404);

      const badRes = await app.request("/atyrau-toy-2026/wishes/not-a-num", {
        method: "DELETE",
        headers: { "x-stats-key": MOCK_STATS_TOKEN },
      });
      expect(badRes.status).toBe(400);
    });
  });

  describe("getHostWishesForUid", () => {
    it("returns both public and private wishes for hosts and supports status filtering", async () => {
      const mockWishes = [
        createMockWish({ id: 1, guest_name: "Public Guest", is_public: true }),
        createMockWish({
          id: 2,
          guest_name: "Private Guest",
          is_public: false,
          adults_count: 3,
          children_count: 2,
        }),
      ];

      const mockPool = createMockPool({
        "FROM invitations": {
          rows: [{ id: MOCK_INVITATION_ID, uid: "demo" }],
        },
        "ORDER BY created_at DESC": { rows: mockWishes },
        "SELECT COUNT(*)": { rows: [{ count: "2" }] },
      });

      const result = await getHostWishesForUid(mockPool, "demo", {
        limit: 500,
        offset: 0,
        status: "ATTENDING",
      });

      expect(result.ok).toBe(true);
      expect(result.data).toHaveLength(2);
      expect(result.data[1]).toMatchObject({
        guest_name: "Private Guest",
        is_public: false,
        adults_count: 3,
        children_count: 2,
      });
      expect(result.pagination).toEqual({ total: 2, limit: 500, offset: 0 });

      const listCall = mockPool.query.mock.calls.find((call) =>
        call[0].includes("ORDER BY created_at DESC"),
      );
      expect(listCall[0]).not.toContain("is_public = TRUE");
      expect(listCall[0]).toContain("attendance_status = $2");
    });

    it("returns 404 when invitation does not exist", async () => {
      const mockPool = createMockPool({
        "FROM invitations": { rows: [] },
      });

      const result = await getHostWishesForUid(mockPool, "missing-uid");
      expect(result).toMatchObject({
        ok: false,
        status: 404,
        code: "NOT_FOUND",
      });
    });

    it("enforces constant-time stats_token on non-demo invitations and bypasses for demo", async () => {
      expect(verifyStatsToken(MOCK_STATS_TOKEN, MOCK_STATS_TOKEN)).toBe(true);
      expect(verifyStatsToken("wrong-token", MOCK_STATS_TOKEN)).toBe(false);
      expect(verifyStatsToken("", MOCK_STATS_TOKEN)).toBe(false);
      expect(verifyStatsToken(null, MOCK_STATS_TOKEN)).toBe(false);

      const mockPool = createMockPool({
        "FROM invitations": {
          rows: [
            {
              id: MOCK_INVITATION_ID,
              uid: "atyrau-toy-2026",
              stats_token: MOCK_STATS_TOKEN,
            },
          ],
        },
        attending_adults: { rows: [createMockStats()] },
        "ORDER BY created_at DESC": { rows: [] },
        "SELECT COUNT(*)": { rows: [{ count: "0" }] },
      });

      const missingKeyStats = await getStatsForUid(mockPool, "atyrau-toy-2026");
      expect(missingKeyStats).toMatchObject({
        ok: false,
        status: 403,
        error: "Invalid or missing stats access key",
      });

      const wrongKeyGuests = await getHostWishesForUid(
        mockPool,
        "atyrau-toy-2026",
        { key: "invalid-key" },
      );
      expect(wrongKeyGuests).toMatchObject({
        ok: false,
        status: 403,
        error: "Invalid or missing stats access key",
      });

      const validKeyStats = await getStatsForUid(
        mockPool,
        "atyrau-toy-2026",
        MOCK_STATS_TOKEN,
      );
      expect(validKeyStats.ok).toBe(true);
      expect(validKeyStats.status).toBe(200);
    });

    it("allows keyless stats access for demo-uzatu and demo-sundet while blocking non-demo UIDs", async () => {
      const mockPool = createMockPool({
        "FROM invitations": {
          rows: [
            {
              id: MOCK_INVITATION_ID,
              uid: "demo-uzatu",
              stats_token: MOCK_STATS_TOKEN,
            },
          ],
        },
        attending_adults: { rows: [createMockStats()] },
      });

      const uzatuStats = await getStatsForUid(mockPool, "demo-uzatu");
      expect(uzatuStats.ok).toBe(true);
      expect(uzatuStats.status).toBe(200);

      const sundetStats = await getStatsForUid(mockPool, "demo-sundet");
      expect(sundetStats.ok).toBe(true);
      expect(sundetStats.status).toBe(200);

      const lookalikeStats = await getStatsForUid(mockPool, "demo2");
      expect(lookalikeStats).toMatchObject({
        ok: false,
        status: 403,
        error: "Invalid or missing stats access key",
      });
    });
  });
});
