/**
 * Zod validation schemas for API endpoints.
 * Supports canonical SaaS fields alongside legacy aliases for backward compatibility.
 */

import { z } from "zod";

export const ATTENDANCE_STATUSES = ["ATTENDING", "NOT_ATTENDING", "MAYBE"];
export const SUPPORTED_LOCALES = ["kz", "ru"];
export const EVENT_TYPES = [
  "wedding",
  "sundet_toy",
  "kyz_uzatu",
  "jubilee",
  "betashar",
  "tusau_keser",
  "other",
];

export const uidFieldSchema = z
  .string()
  .min(1, "UID is required")
  .max(100, "UID must be less than 100 characters")
  .regex(
    /^[a-z0-9-]+$/,
    "UID must contain only lowercase letters, numbers, and hyphens",
  );

/**
 * Normalize legacy wish fields (`name`, `attendance`) into canonical SaaS keys
 * (`guest_name`, `attendance_status`) and apply family-aware defaults.
 */
function normalizeWishInput(raw) {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) {
    return raw;
  }

  const guest_name = raw.guest_name !== undefined ? raw.guest_name : raw.name;
  const attendance_status =
    raw.attendance_status !== undefined ? raw.attendance_status : raw.attendance;
  const effectiveAttendance = attendance_status ?? "MAYBE";
  const defaultAdults = effectiveAttendance === "NOT_ATTENDING" ? 0 : 1;

  return {
    guest_name,
    message: raw.message,
    attendance_status,
    adults_count:
      raw.adults_count !== undefined ? raw.adults_count : defaultAdults,
    children_count: raw.children_count !== undefined ? raw.children_count : 0,
    is_public: raw.is_public !== undefined ? raw.is_public : true,
    idempotency_key: raw.idempotency_key,
  };
}

const wishBodyBaseSchema = z.object({
  guest_name: z
    .string({ message: "Name is required" })
    .trim()
    .min(1, "Name is required")
    .max(100, "Name must be less than 100 characters"),

  message: z
    .string({ message: "Message is required" })
    .trim()
    .min(1, "Message is required")
    .max(500, "Message must be less than 500 characters"),

  attendance_status: z.enum(ATTENDANCE_STATUSES).default("MAYBE"),

  adults_count: z
    .number({ message: "Adults count must be an integer" })
    .int("Adults count must be an integer")
    .min(0, "Adults count cannot be negative")
    .max(20, "Adults count cannot exceed 20"),

  children_count: z
    .number({ message: "Children count must be an integer" })
    .int("Children count must be an integer")
    .min(0, "Children count cannot be negative")
    .max(20, "Children count cannot exceed 20"),

  is_public: z.boolean().default(true),

  idempotency_key: z
    .string()
    .trim()
    .min(8, "Idempotency key must be at least 8 characters")
    .max(64, "Idempotency key must be at most 64 characters")
    .regex(
      /^[a-zA-Z0-9_-]+$/,
      "Idempotency key must contain only letters, numbers, hyphens, and underscores",
    )
    .optional(),
});

function enforceAttendanceCounts(data) {
  if (data.attendance_status === "NOT_ATTENDING") {
    return {
      ...data,
      adults_count: 0,
      children_count: 0,
    };
  }
  return data;
}

const wishBodySchema = wishBodyBaseSchema.transform(enforceAttendanceCounts);

/**
 * Wish / RSVP creation schema (used by POST /api/:uid/wishes).
 * Accepts both `{ name, attendance }` and `{ guest_name, attendance_status, adults_count, children_count, is_public, idempotency_key }`.
 */
export const createWishSchema = z.preprocess(normalizeWishInput, wishBodySchema);

/**
 * Wish creation schema for flat alias endpoint POST /api/wishes (accepts uid or invitation_uid in body).
 */
export const createWishWithUidSchema = z.preprocess(
  (raw) => {
    if (!raw || typeof raw !== "object" || Array.isArray(raw)) {
      return raw;
    }
    return {
      uid: raw.uid !== undefined ? raw.uid : raw.invitation_uid,
      ...normalizeWishInput(raw),
    };
  },
  wishBodyBaseSchema
    .extend({
      uid: uidFieldSchema,
    })
    .transform(enforceAttendanceCounts),
);

/**
 * Invitation query parameters schema.
 */
export const invitationQuerySchema = z.object({
  lang: z.enum(SUPPORTED_LOCALES).optional(),
});

/**
 * Wishes query parameters schema (pagination).
 */
export const wishesQuerySchema = z.object({
  limit: z
    .string()
    .optional()
    .default("50")
    .transform((val) => parseInt(val, 10))
    .pipe(
      z
        .number()
        .int("Limit must be an integer")
        .positive("Limit must be positive")
        .max(100, "Limit cannot exceed 100"),
    ),

  offset: z
    .string()
    .optional()
    .default("0")
    .transform((val) => parseInt(val, 10))
    .pipe(
      z
        .number()
        .int("Offset must be an integer")
        .min(0, "Offset cannot be negative"),
    ),
});

/**
 * Host guest-list query parameters schema (includes private wishes, higher page ceiling).
 */
export const hostWishesQuerySchema = z.object({
  limit: z
    .string()
    .optional()
    .default("500")
    .transform((val) => parseInt(val, 10))
    .pipe(
      z
        .number()
        .int("Limit must be an integer")
        .positive("Limit must be positive")
        .max(1000, "Limit cannot exceed 1000"),
    ),

  offset: z
    .string()
    .optional()
    .default("0")
    .transform((val) => parseInt(val, 10))
    .pipe(
      z
        .number()
        .int("Offset must be an integer")
        .min(0, "Offset cannot be negative"),
    ),

  status: z.enum(ATTENDANCE_STATUSES).optional(),
});

/**
 * UID parameter schema.
 */
export const uidParamSchema = z.object({
  uid: uidFieldSchema,
});

/**
 * Wish ID parameter schema.
 */
export const wishIdParamSchema = z.object({
  uid: uidFieldSchema,
  id: z
    .string()
    .regex(/^\d+$/, "Wish ID must be a valid number")
    .transform((val) => parseInt(val, 10)),
});

/**
 * @typedef {import('zod').infer<typeof createWishSchema>} CreateWish
 * @typedef {import('zod').infer<typeof createWishWithUidSchema>} CreateWishWithUid
 * @typedef {import('zod').infer<typeof wishesQuerySchema>} WishesQuery
 * @typedef {import('zod').infer<typeof uidParamSchema>} UidParam
 * @typedef {import('zod').infer<typeof wishIdParamSchema>} WishIdParam
 */
