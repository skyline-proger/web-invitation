/**
 * Zod validation schemas for API endpoints.
 * Supports canonical SaaS fields alongside legacy aliases for backward compatibility.
 */

import { z } from "zod";

export const ATTENDANCE_STATUSES = ["ATTENDING", "NOT_ATTENDING", "MAYBE"];
export const SUPPORTED_LOCALES = ["kz", "ru"];
export const SUPPORTED_TEMPLATE_IDS = [
  "classic-floral",
  "kazakh-royal",
  "minimal-editorial",
];
export const EVENT_TYPES = [
  "wedding",
  "sundet_toy",
  "kyz_uzatu",
  "jubilee",
  "betashar",
  "tusau_keser",
  "other",
];
export const RESERVED_UIDS = [
  "admin",
  "api",
  "stats",
  "guests",
  "og",
  "invitation",
  "wishes",
  "assets",
  "brand",
  "images",
  "templates",
  "create",
  "login",
  "logout",
  "robots",
  "sitemap",
  "favicon",
];

const RESERVED_UID_SET = new Set(RESERVED_UIDS);
const ISO_DATE_PATTERN = /^\d{4}-\d{2}-\d{2}$/;
const TIME_24H_PATTERN = /^([01]\d|2[0-3]):[0-5]\d$/;

function isValidIsoDateString(value) {
  if (typeof value !== "string" || !ISO_DATE_PATTERN.test(value)) {
    return false;
  }
  const [year, month, day] = value.split("-").map(Number);
  const parsed = new Date(Date.UTC(year, month - 1, day));
  return (
    parsed.getUTCFullYear() === year &&
    parsed.getUTCMonth() === month - 1 &&
    parsed.getUTCDate() === day
  );
}

function isValidHttpsUrl(value) {
  try {
    const parsed = new URL(value);
    return parsed.protocol === "https:";
  } catch {
    return false;
  }
}

function isValidMediaUrlOrPath(value) {
  if (value.startsWith("/") && !value.startsWith("//")) {
    return !/[\s"'<>]/.test(value);
  }
  return isValidHttpsUrl(value);
}

const optionalHttpsUrlSchema = z
  .string()
  .trim()
  .max(2048, "URL is too long")
  .refine(
    (val) => val === "" || isValidHttpsUrl(val),
    "URL must start with https://",
  )
  .optional();

const optionalMediaUrlSchema = z
  .union([
    z.null(),
    z
      .string()
      .trim()
      .max(2048, "Media URL is too long")
      .refine(
        (val) => val === "" || isValidMediaUrlOrPath(val),
        "Media URL must start with https:// or /",
      ),
  ])
  .optional();

const dateOnlySchema = z
  .string({ message: "Event date is required" })
  .trim()
  .refine(isValidIsoDateString, "Date must be a valid YYYY-MM-DD value");

export const uidFieldSchema = z
  .string()
  .min(1, "UID is required")
  .max(100, "UID must be less than 100 characters")
  .regex(
    /^[a-z0-9-]+$/,
    "UID must contain only lowercase letters, numbers, and hyphens",
  );

export const adminCreatableUidSchema = uidFieldSchema.refine(
  (val) => !RESERVED_UID_SET.has(val),
  "This UID is reserved for system routes",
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
  preview: z.enum(["1", "true"]).optional(),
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

// ============ Admin Operator Studio Schemas ============

export const adminLoginSchema = z.object({
  secret: z
    .string({ message: "Operator secret is required" })
    .min(1, "Operator secret is required")
    .max(256, "Operator secret is too long"),
});

const localizedTextMapSchema = z.preprocess(
  (raw) => {
    if (typeof raw === "string") {
      return { kz: raw, ru: "" };
    }
    return raw;
  },
  z.object({
    kz: z.string().trim().max(300).optional().default(""),
    ru: z.string().trim().max(300).optional().default(""),
  }),
);

const localeHostsSchema = z
  .object({
    groom_name: z.string().trim().max(120).optional(),
    bride_name: z.string().trim().max(120).optional(),
    parent_groom: z.string().trim().max(200).optional(),
    parent_bride: z.string().trim().max(200).optional(),
    celebrant_name: z.string().trim().max(120).optional(),
  })
  .passthrough();

const localeVenueSchema = z
  .object({
    name: z.string().trim().max(200).optional(),
    address: z.string().trim().max(300).optional(),
    time_label: z.string().trim().max(80).optional(),
  })
  .passthrough();

const localeBlockSchema = z
  .object({
    title: z.string().trim().max(200).optional(),
    description: z.string().trim().max(1500).optional(),
    hosts: localeHostsSchema.optional(),
    venue: localeVenueSchema.optional(),
  })
  .passthrough();

const adminAudioSchema = z.union([
  z.null(),
  z
    .object({
      src: optionalMediaUrlSchema,
      title: z.string().trim().max(120).optional(),
      autoplay: z.boolean().optional(),
      loop: z.boolean().optional(),
    })
    .passthrough(),
]);

const adminMediaSchema = z
  .object({
    hero_image: optionalMediaUrlSchema,
    couple_photo: optionalMediaUrlSchema,
    secondary_photo: optionalMediaUrlSchema,
    og_image: optionalMediaUrlSchema,
    favicon: optionalMediaUrlSchema,
    audio: adminAudioSchema.optional(),
  })
  .passthrough();

const adminMapsSchema = z
  .object({
    url: optionalHttpsUrlSchema,
    embed: optionalHttpsUrlSchema,
  })
  .passthrough();

export const adminContentSchema = z
  .object({
    default_locale: z.enum(SUPPORTED_LOCALES).optional(),
    locales: z
      .object({
        kz: localeBlockSchema.optional(),
        ru: localeBlockSchema.optional(),
      })
      .passthrough()
      .optional(),
    maps: adminMapsSchema.optional(),
    media: adminMediaSchema.optional(),
    banks: z.array(z.record(z.string(), z.unknown())).max(10).optional(),
    theme: z.record(z.string(), z.unknown()).optional(),
  })
  .passthrough();

const optionalTimeSchema = z
  .union([
    z.null(),
    z
      .string()
      .trim()
      .refine(
        (val) => val === "" || TIME_24H_PATTERN.test(val),
        "Time must be in HH:MM format",
      ),
  ])
  .optional();

export const adminAgendaItemSchema = z
  .object({
    sort_order: z.number().int().min(0).max(1000).optional(),
    event_date: z
      .union([z.null(), z.literal(""), dateOnlySchema])
      .optional(),
    time_label: z.string().trim().max(50).optional().default(""),
    start_time: optionalTimeSchema,
    end_time: optionalTimeSchema,
    title: localizedTextMapSchema,
    description: localizedTextMapSchema
      .optional()
      .default({ kz: "", ru: "" }),
    location: z.union([z.null(), z.string().trim().max(200)]).optional(),
    address: z.union([z.null(), z.string().trim().max(300)]).optional(),
  })
  .refine(
    (item) =>
      Boolean(item.title?.kz?.trim()) || Boolean(item.title?.ru?.trim()),
    {
      message: "Agenda item title is required in Kazakh or Russian",
      path: ["title"],
    },
  );

export const adminCreateInvitationSchema = z
  .object({
    uid: adminCreatableUidSchema,
    event_type: z.enum(EVENT_TYPES).default("wedding"),
    template_id: z.enum(SUPPORTED_TEMPLATE_IDS).default("classic-floral"),
    is_active: z.boolean().default(true),
    event_date: dateOnlySchema,
    content: adminContentSchema.default({}),
    agenda: z.array(adminAgendaItemSchema).max(50).optional(),
  })
  .refine(
    (data) => {
      const kzTitle = data.content?.locales?.kz?.title?.trim();
      const ruTitle = data.content?.locales?.ru?.title?.trim();
      return Boolean(kzTitle || ruTitle);
    },
    {
      message: "Invitation title is required in Kazakh or Russian",
      path: ["content", "locales"],
    },
  );

export const adminUpdateInvitationSchema = z
  .object({
    event_type: z.enum(EVENT_TYPES).optional(),
    template_id: z.enum(SUPPORTED_TEMPLATE_IDS).optional(),
    is_active: z.boolean().optional(),
    event_date: dateOnlySchema.optional(),
    content: adminContentSchema.optional(),
  })
  .refine(
    (data) =>
      data.event_type !== undefined ||
      data.template_id !== undefined ||
      data.is_active !== undefined ||
      data.event_date !== undefined ||
      data.content !== undefined,
    {
      message: "At least one field must be provided for update",
    },
  );

export const adminReplaceAgendaSchema = z.object({
  agenda: z.array(adminAgendaItemSchema).max(50),
});

export const adminInvitationsQuerySchema = z.object({
  q: z.string().trim().max(100).optional(),
  event_type: z.enum(EVENT_TYPES).optional(),
  template_id: z.enum(SUPPORTED_TEMPLATE_IDS).optional(),
  is_active: z.enum(["true", "false"]).optional(),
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
        .max(200, "Limit cannot exceed 200"),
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

export const adminDeleteQuerySchema = z.object({
  hard: z.enum(["true", "1"]).optional(),
});

/**
 * @typedef {import('zod').infer<typeof createWishSchema>} CreateWish
 * @typedef {import('zod').infer<typeof createWishWithUidSchema>} CreateWishWithUid
 * @typedef {import('zod').infer<typeof wishesQuerySchema>} WishesQuery
 * @typedef {import('zod').infer<typeof uidParamSchema>} UidParam
 * @typedef {import('zod').infer<typeof wishIdParamSchema>} WishIdParam
 */
