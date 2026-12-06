import { describe, it, expect } from "vitest";
import {
  DEFAULT_TEMPLATE_ID,
  SUPPORTED_TEMPLATE_IDS,
  isDemoUid,
  isValidTemplateId,
  getTemplateOverrideFromSearch,
  resolveTemplateId,
  getTemplateEntry,
} from "./registry.js";
import { calculateCountdown } from "./shared/countdown.js";
import { buildGoogleCalendarUrl } from "./shared/calendar.js";
import {
  getCelebrantNames,
  getEventCopy,
  getInvitationPhotos,
} from "./shared/invitation-meta.js";

describe("template registry resolution", () => {
  it("exposes classic-floral, kazakh-royal, and minimal-editorial templates", () => {
    expect(SUPPORTED_TEMPLATE_IDS).toEqual([
      "classic-floral",
      "kazakh-royal",
      "minimal-editorial",
    ]);
    expect(DEFAULT_TEMPLATE_ID).toBe("classic-floral");
  });

  it("resolves from invitation.template_id when valid and no query override is given", () => {
    expect(resolveTemplateId({ invitationTemplateId: "classic-floral" })).toBe(
      "classic-floral",
    );
    expect(resolveTemplateId({ invitationTemplateId: "kazakh-royal" })).toBe(
      "kazakh-royal",
    );
    expect(
      resolveTemplateId({ invitationTemplateId: "minimal-editorial" }),
    ).toBe("minimal-editorial");
    expect(resolveTemplateId({ invitationTemplateId: "  Kazakh-Royal  " })).toBe(
      "kazakh-royal",
    );
  });

  it("allows valid ?template= query override ONLY for demo and demo-* UIDs", () => {
    expect(isDemoUid("demo")).toBe(true);
    expect(isDemoUid("demo-uzatu")).toBe(true);
    expect(isDemoUid("demo-sundet")).toBe(true);
    expect(isDemoUid("atyrau-toy-2026")).toBe(false);
    expect(isDemoUid("demo2")).toBe(false);
    expect(isDemoUid(null)).toBe(false);

    expect(
      resolveTemplateId({
        uid: "demo",
        invitationTemplateId: "classic-floral",
        search: "?template=kazakh-royal",
      }),
    ).toBe("kazakh-royal");

    expect(
      resolveTemplateId({
        uid: "demo-uzatu",
        invitationTemplateId: "kazakh-royal",
        search: "?guest=abc&template=minimal-editorial",
      }),
    ).toBe("minimal-editorial");

    expect(
      resolveTemplateId({
        uid: "demo-sundet",
        invitationTemplateId: "minimal-editorial",
        search: "?template=CLASSIC-FLORAL",
      }),
    ).toBe("classic-floral");
  });

  it("ignores ?template= query override for regular client UIDs", () => {
    expect(
      resolveTemplateId({
        uid: "atyrau-toy-2026",
        invitationTemplateId: "classic-floral",
        search: "?template=kazakh-royal",
      }),
    ).toBe("classic-floral");

    expect(
      resolveTemplateId({
        uid: "demo2",
        invitationTemplateId: "kazakh-royal",
        search: "?template=minimal-editorial",
      }),
    ).toBe("kazakh-royal");

    expect(
      resolveTemplateId({
        invitationTemplateId: "minimal-editorial",
        search: "?template=classic-floral",
      }),
    ).toBe("minimal-editorial");
  });

  it("ignores unknown ?template= override and falls back to invitation.template_id or classic-floral", () => {
    expect(
      resolveTemplateId({
        invitationTemplateId: "kazakh-royal",
        search: "?template=non-existent",
      }),
    ).toBe("kazakh-royal");

    expect(
      resolveTemplateId({
        invitationTemplateId: "unknown-theme",
        search: "?template=bad-theme",
      }),
    ).toBe("classic-floral");

    expect(
      resolveTemplateId({
        invitationTemplateId: null,
        search: "",
      }),
    ).toBe("classic-floral");

    expect(resolveTemplateId()).toBe("classic-floral");
  });

  it("guards against prototype property names and invalid inputs", () => {
    expect(isValidTemplateId("toString")).toBe(false);
    expect(isValidTemplateId("__proto__")).toBe(false);
    expect(isValidTemplateId(null)).toBe(false);
    expect(isValidTemplateId(123)).toBe(false);
    expect(getTemplateOverrideFromSearch("")).toBeNull();
    expect(getTemplateOverrideFromSearch("?foo=bar")).toBeNull();
    expect(getTemplateEntry("unknown").id).toBe("classic-floral");
  });
});

describe("shared template helpers", () => {
  it("calculates countdown entries accurately and handles past/invalid dates", () => {
    const now = Date.UTC(2026, 7, 20, 12, 0, 0);
    const target = Date.UTC(2026, 7, 22, 15, 30, 45);
    const result = calculateCountdown(target, now);

    expect(result.isPast).toBe(false);
    expect(result.days).toBe(2);
    expect(result.hours).toBe(3);
    expect(result.minutes).toBe(30);
    expect(result.seconds).toBe(45);
    expect(result.entries).toHaveLength(4);

    expect(calculateCountdown(now - 1000, now).isPast).toBe(true);
    expect(calculateCountdown("invalid-date", now).isPast).toBe(true);
  });

  it("builds a valid Google Calendar URL for an agenda item", () => {
    const url = buildGoogleCalendarUrl({
      title: "Беташар рәсімі",
      date: "2026-08-22",
      startTime: "19:00",
      endTime: "20:00",
      location: "Салтанат сарайы",
      description: "Дәстүрлі рәсім",
    });

    expect(url).toContain("https://calendar.google.com/calendar/render");
    expect(url).toContain("ctz=Asia%2FAlmaty");
    expect(url).toContain("dates=");
    expect(url).toContain(encodeURIComponent("Беташар рәсімі"));
  });

  it("formats both couple and single-celebrant events and ignores generic og_image", () => {
    const pair = getCelebrantNames({ groomName: "Арман", brideName: "Әсел" });
    expect(pair.isPair).toBe(true);
    expect(pair.displayTitle).toBe("Арман мен Әсел");
    expect(pair.monogram).toBe("А · Ә");

    const solo = getCelebrantNames({
      event_type: "sundet_toy",
      groomName: "Әлихан",
      brideName: "",
    });
    expect(solo.isPair).toBe(false);
    expect(solo.primary).toBe("Әлихан");
    expect(getEventCopy({ event_type: "kyz_uzatu" }).badge).toBe("Қыз ұзату");

    expect(
      getInvitationPhotos({
        content: { media: { og_image: "/images/og-image.jpg" } },
      }).heroPhoto,
    ).toBeNull();

    expect(
      getInvitationPhotos({
        content: { media: { hero_image: "/images/couple.webp" } },
      }).heroPhoto,
    ).toBe("/images/couple.webp");
  });
});
