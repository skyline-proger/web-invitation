import { useEffect, useState } from "react";
import { getGuestName } from "@/lib/invitation-storage";

const EVENT_TYPE_COPY = {
  wedding: {
    badge: "Үйлену тойы",
    greeting: "Құрметті ағайын-туыс, құда-жекжат, қадірлі қонақтар!",
    introLine: "Біздің балаларымыздың",
    invitationLine: "үйлену тойына арналған ақ дастарханымыздың қадірлі қонағы болуға шақырамыз!",
    shortInvitationLine: "үйлену тойына шақырамыз!",
  },
  kyz_uzatu: {
    badge: "Қыз ұзату",
    greeting: "Құрметті ағайын-туыс, құда-жекжат, қадірлі қонақтар!",
    introLine: "Аяулы қызымыздың",
    invitationLine: "қыз ұзату тойына арналған салтанатты дастарханымыздың қадірлі қонағы болуға шақырамыз!",
    shortInvitationLine: "қыз ұзату тойына шақырамыз!",
  },
  sundet_toy: {
    badge: "Сүндет той",
    greeting: "Құрметті ағайын-туыс, дос-жаран, қадірлі қонақтар!",
    introLine: "Сүйікті ұлымыздың",
    invitationLine: "сүндет тойына арналған ақ дастарханымыздың қадірлі қонағы болуға шақырамыз!",
    shortInvitationLine: "сүндет тойына шақырамыз!",
  },
  tusau_keser: {
    badge: "Тұсау кесер",
    greeting: "Құрметті ағайын-туыс, дос-жаран, қадірлі қонақтар!",
    introLine: "Ақ жол тілеген бүлдіршініміздің",
    invitationLine: "тұсау кесер тойына арналған салтанатты дастарханымыздың қадірлі қонағы болуға шақырамыз!",
    shortInvitationLine: "тұсау кесер тойына шақырамыз!",
  },
  jubilee: {
    badge: "Мерейтой",
    greeting: "Құрметті ағайын-туыс, әріптестер, қадірлі қонақтар!",
    introLine: "Ардақты мерейтой иесінің",
    invitationLine: "салтанатты мерейтой кешіне арналған ақ дастарханымыздың қадірлі қонағы болуға шақырамыз!",
    shortInvitationLine: "мерейтойына шақырамыз!",
  },
  betashar: {
    badge: "Беташар",
    greeting: "Құрметті ағайын-туыс, құда-жекжат, қадірлі қонақтар!",
    introLine: "Жас отауымыздың",
    invitationLine: "беташар тойына арналған ақ дастарханымыздың қадірлі қонағы болуға шақырамыз!",
    shortInvitationLine: "беташар тойына шақырамыз!",
  },
  other: {
    badge: "Салтанатты той",
    greeting: "Құрметті ағайын-туыс, дос-жаран, қадірлі қонақтар!",
    introLine: "Ортақ қуанышымыз",
    invitationLine: "салтанатты мерекелік дастарханымыздың қадірлі қонағы болуға шақырамыз!",
    shortInvitationLine: "салтанатты тойына шақырамыз!",
  },
};

/**
 * Resolve event-type-appropriate Kazakh copy for templates supporting
 * wedding, kyz_uzatu, sundet_toy, tusau_keser, jubilee, betashar, and other.
 * @param {object} config
 */
export function getEventCopy(config) {
  const eventType = String(config?.event_type || "wedding").toLowerCase();
  return EVENT_TYPE_COPY[eventType] || EVENT_TYPE_COPY.other;
}

/**
 * Format celebrant names for both couple events (two names) and single-celebrant events.
 * @param {object} config
 */
export function getCelebrantNames(config) {
  const locale = config?.locale || config?.content?.default_locale || "kz";
  const localeHosts = config?.content?.locales?.[locale]?.hosts || {};
  const groom = String(config?.groomName || "").trim();
  const bride = String(config?.brideName || "").trim();
  const singleFallback = String(
    localeHosts.celebrant_name ||
      localeHosts.honoree_name ||
      localeHosts.child_name ||
      "",
  ).trim();

  if (groom && bride) {
    return {
      isPair: true,
      primary: groom,
      secondary: bride,
      displayTitle: `${groom} мен ${bride}`,
      monogram: `${groom[0].toUpperCase()} · ${bride[0].toUpperCase()}`,
    };
  }

  const solo = groom || bride || singleFallback || String(config?.title || "").trim();
  return {
    isPair: false,
    primary: solo,
    secondary: "",
    displayTitle: solo,
    monogram: solo ? solo[0].toUpperCase() : "М",
  };
}

/**
 * Format host / parents display line(s) gracefully when one or both are present.
 * @param {object} config
 * @returns {string[]}
 */
export function getHostLines(config) {
  const lines = [];
  const parentGroom = String(config?.parentGroom || "").trim();
  const parentBride = String(config?.parentBride || "").trim();

  if (parentGroom) lines.push(parentGroom);
  if (parentBride && parentBride !== parentGroom) lines.push(parentBride);

  return lines;
}

/**
 * Extract optional couple/host photo URLs from `content.media` without
 * relying on generic OG meta tags.
 * @param {object} config
 * @returns {{ heroPhoto: string | null, secondaryPhoto: string | null }}
 */
export function getInvitationPhotos(config) {
  const media = config?.content?.media || {};
  const gallery = Array.isArray(media.photos)
    ? media.photos
    : Array.isArray(media.gallery)
      ? media.gallery
      : [];

  const cleanUrl = (value) =>
    typeof value === "string" && value.trim().length > 0 ? value.trim() : null;

  const heroPhoto =
    cleanUrl(media.hero_image) ||
    cleanUrl(media.couple_photo) ||
    cleanUrl(media.host_photo) ||
    cleanUrl(media.cover_image) ||
    cleanUrl(media.photo) ||
    cleanUrl(gallery[0]) ||
    null;

  const secondaryPhoto =
    cleanUrl(media.secondary_photo) ||
    cleanUrl(gallery.find((url) => cleanUrl(url) && cleanUrl(url) !== heroPhoto)) ||
    null;

  return { heroPhoto, secondaryPhoto };
}

/**
 * Read personalized guest name from storage once on mount.
 * @returns {string}
 */
export function useGuestName() {
  const [guestName, setGuestName] = useState("");

  useEffect(() => {
    const stored = getGuestName();
    if (stored) {
      setGuestName(stored);
    }
  }, []);

  return guestName;
}
