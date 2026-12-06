import { lazy } from "react";

export const DEFAULT_TEMPLATE_ID = "classic-floral";

const ClassicFloralTemplate = lazy(
  () => import("@/templates/classic-floral"),
);
const KazakhRoyalTemplate = lazy(() => import("@/templates/kazakh-royal"));
const MinimalEditorialTemplate = lazy(
  () => import("@/templates/minimal-editorial"),
);

export const TEMPLATE_REGISTRY = {
  "classic-floral": {
    id: "classic-floral",
    name: "Classic Floral",
    themeColor: "#ffffff",
    Component: ClassicFloralTemplate,
  },
  "kazakh-royal": {
    id: "kazakh-royal",
    name: "Kazakh Royal",
    themeColor: "#0F3D34",
    Component: KazakhRoyalTemplate,
  },
  "minimal-editorial": {
    id: "minimal-editorial",
    name: "Minimal Editorial",
    themeColor: "#461B24",
    Component: MinimalEditorialTemplate,
  },
};

export const SUPPORTED_TEMPLATE_IDS = Object.freeze(
  Object.keys(TEMPLATE_REGISTRY),
);

/**
 * Normalize a raw template ID candidate.
 * @param {unknown} value
 * @returns {string}
 */
function normalizeTemplateId(value) {
  if (typeof value !== "string") {
    return "";
  }
  return value.trim().toLowerCase();
}

/**
 * Check whether a candidate template ID exists in the registry.
 * @param {unknown} value
 * @returns {boolean}
 */
export function isValidTemplateId(value) {
  const normalized = normalizeTemplateId(value);
  return Object.prototype.hasOwnProperty.call(TEMPLATE_REGISTRY, normalized);
}

/**
 * Extract the optional `?template=<template_id>` override from a URL search string.
 * @param {string | null | undefined} search
 * @returns {string | null}
 */
export function getTemplateOverrideFromSearch(search) {
  if (typeof search !== "string" || search.trim().length === 0) {
    return null;
  }

  try {
    const params = new URLSearchParams(search);
    const raw = params.get("template");
    const normalized = normalizeTemplateId(raw);
    return normalized || null;
  } catch {
    return null;
  }
}

/**
 * Check whether an invitation UID is a demo preview (`demo` or `demo-*`).
 * Only demo invitations allow switching templates via `?template=<id>`.
 * @param {unknown} uid
 * @returns {boolean}
 */
export function isDemoUid(uid) {
  if (typeof uid !== "string") {
    return false;
  }
  const normalized = uid.trim().toLowerCase();
  return normalized === "demo" || normalized.startsWith("demo-");
}

/**
 * Resolve the active template ID using strict precedence:
 * 1. Valid `?template=<id>` query parameter override (ONLY when `uid` is `demo` or `demo-*`)
 * 2. Valid `invitation.template_id` from GET /api/invitation/:uid
 * 3. Safe fallback to `classic-floral`
 *
 * @param {{ invitationTemplateId?: string | null, search?: string | null, uid?: string | null }} [options]
 * @returns {string}
 */
export function resolveTemplateId(options = {}) {
  const { invitationTemplateId = null, search = "", uid = null } =
    options || {};

  if (isDemoUid(uid)) {
    const queryOverride = getTemplateOverrideFromSearch(search);
    if (queryOverride && isValidTemplateId(queryOverride)) {
      return queryOverride;
    }
  }

  const fromInvitation = normalizeTemplateId(invitationTemplateId);
  if (fromInvitation && isValidTemplateId(fromInvitation)) {
    return fromInvitation;
  }

  return DEFAULT_TEMPLATE_ID;
}

/**
 * Return the full registry entry for a template ID (always falls back safely).
 * @param {string | null | undefined} templateId
 */
export function getTemplateEntry(templateId) {
  const resolved = isValidTemplateId(templateId)
    ? normalizeTemplateId(templateId)
    : DEFAULT_TEMPLATE_ID;
  return TEMPLATE_REGISTRY[resolved];
}
