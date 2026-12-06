/**
 * Lean unit tests for critical Zod API validation schemas.
 */

import { describe, it, expect } from "vitest";
import {
  createWishSchema,
  createWishWithUidSchema,
  hostWishesQuerySchema,
  invitationQuerySchema,
  uidParamSchema,
  wishIdParamSchema,
  wishesQuerySchema,
} from "./schemas.js";

describe("schemas", () => {
  describe("createWishSchema", () => {
    it("normalizes legacy name/attendance payload with defaults", () => {
      const result = createWishSchema.safeParse({
        name: "  Айдар  ",
        message: "  Бақытты болыңыздар!  ",
        attendance: "ATTENDING",
      });

      expect(result.success).toBe(true);
      expect(result.data).toEqual({
        guest_name: "Айдар",
        message: "Бақытты болыңыздар!",
        attendance_status: "ATTENDING",
        adults_count: 1,
        children_count: 0,
        is_public: true,
        idempotency_key: undefined,
      });
    });

    it("accepts canonical SaaS RSVP fields and idempotency_key", () => {
      const result = createWishSchema.safeParse({
        guest_name: "Сәуле",
        message: "Құтты болсын!",
        attendance_status: "ATTENDING",
        adults_count: 2,
        children_count: 3,
        is_public: false,
        idempotency_key: "550e8400-e29b-41d4-a716-446655440000",
      });

      expect(result.success).toBe(true);
      expect(result.data).toMatchObject({
        guest_name: "Сәуле",
        attendance_status: "ATTENDING",
        adults_count: 2,
        children_count: 3,
        is_public: false,
        idempotency_key: "550e8400-e29b-41d4-a716-446655440000",
      });
    });

    it("defaults attendance to MAYBE and sets adults_count to 0 for NOT_ATTENDING", () => {
      const maybeRes = createWishSchema.safeParse({
        name: "Guest",
        message: "Congrats!",
      });
      expect(maybeRes.success).toBe(true);
      expect(maybeRes.data.attendance_status).toBe("MAYBE");
      expect(maybeRes.data.adults_count).toBe(1);

      const declinedRes = createWishSchema.safeParse({
        name: "Guest",
        message: "Sorry, cannot attend",
        attendance: "NOT_ATTENDING",
      });
      expect(declinedRes.success).toBe(true);
      expect(declinedRes.data.adults_count).toBe(0);
      expect(declinedRes.data.children_count).toBe(0);

      const declinedExplicitCounts = createWishSchema.safeParse({
        guest_name: "Guest",
        message: "Cannot come",
        attendance_status: "NOT_ATTENDING",
        adults_count: 3,
        children_count: 2,
      });
      expect(declinedExplicitCounts.success).toBe(true);
      expect(declinedExplicitCounts.data.adults_count).toBe(0);
      expect(declinedExplicitCounts.data.children_count).toBe(0);
    });

    it("rejects empty/whitespace fields, out-of-range counts, and invalid idempotency keys", () => {
      expect(
        createWishSchema.safeParse({ name: "   ", message: "Hi" }).success,
      ).toBe(false);
      expect(
        createWishSchema.safeParse({ name: "A".repeat(101), message: "Hi" })
          .success,
      ).toBe(false);
      expect(
        createWishSchema.safeParse({ name: "Guest", message: "" }).success,
      ).toBe(false);
      expect(
        createWishSchema.safeParse({
          name: "Guest",
          message: "Hi",
          attendance: "INVALID",
        }).success,
      ).toBe(false);
      expect(
        createWishSchema.safeParse({
          name: "Guest",
          message: "Hi",
          adults_count: -1,
        }).success,
      ).toBe(false);
      expect(
        createWishSchema.safeParse({
          name: "Guest",
          message: "Hi",
          children_count: 21,
        }).success,
      ).toBe(false);
      expect(
        createWishSchema.safeParse({
          name: "Guest",
          message: "Hi",
          idempotency_key: "bad key!",
        }).success,
      ).toBe(false);
    });
  });

  describe("createWishWithUidSchema", () => {
    it("accepts uid or invitation_uid alongside wish body", () => {
      const result = createWishWithUidSchema.safeParse({
        invitation_uid: "atyrau-toy-2026",
        guest_name: "Ерлан",
        message: "Тілек!",
      });

      expect(result.success).toBe(true);
      expect(result.data.uid).toBe("atyrau-toy-2026");
      expect(result.data.guest_name).toBe("Ерлан");
    });

    it("rejects missing or invalid uid", () => {
      expect(
        createWishWithUidSchema.safeParse({
          uid: "INVALID_UID",
          name: "Guest",
          message: "Hi",
        }).success,
      ).toBe(false);
    });
  });

  describe("params and query schemas", () => {
    it("validates UID, wish ID, pagination, and locale bounds", () => {
      expect(uidParamSchema.safeParse({ uid: "atyrau-toy-2026" }).success).toBe(
        true,
      );
      expect(uidParamSchema.safeParse({ uid: "Bad_UID" }).success).toBe(false);

      const idRes = wishIdParamSchema.safeParse({
        uid: "atyrau-toy-2026",
        id: "42",
      });
      expect(idRes.success).toBe(true);
      expect(idRes.data.id).toBe(42);
      expect(
        wishIdParamSchema.safeParse({ uid: "atyrau-toy-2026", id: "abc" })
          .success,
      ).toBe(false);

      expect(wishesQuerySchema.safeParse({}).data).toEqual({
        limit: 50,
        offset: 0,
      });
      expect(wishesQuerySchema.safeParse({ limit: "150" }).success).toBe(false);
      expect(wishesQuerySchema.safeParse({ offset: "-1" }).success).toBe(false);

      expect(invitationQuerySchema.safeParse({ lang: "ru" }).success).toBe(
        true,
      );
      expect(invitationQuerySchema.safeParse({ lang: "fr" }).success).toBe(
        false,
      );

      expect(hostWishesQuerySchema.safeParse({}).data).toEqual({
        limit: 500,
        offset: 0,
        status: undefined,
      });
      expect(
        hostWishesQuerySchema.safeParse({
          limit: "1000",
          offset: "10",
          status: "ATTENDING",
        }).data,
      ).toEqual({
        limit: 1000,
        offset: 10,
        status: "ATTENDING",
      });
      expect(hostWishesQuerySchema.safeParse({ limit: "1001" }).success).toBe(
        false,
      );
      expect(
        hostWishesQuerySchema.safeParse({ status: "UNKNOWN" }).success,
      ).toBe(false);
    });
  });
});
