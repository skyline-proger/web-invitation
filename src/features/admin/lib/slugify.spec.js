import { describe, it, expect } from "vitest";
import {
  buildHandoverMessage,
  extractMapEmbedUrl,
  formStateToApiPayload,
  generateInvitationSlug,
  invitationToFormState,
  slugifyText,
} from "./slugify";

describe("admin studio slug, map embed, and form helpers", () => {
  it("transliterates Kazakh & Russian Cyrillic names into clean URL slugs and avoids reserved slugs", () => {
    expect(slugifyText("Бауыржан мен Айзере")).toBe("bauyrzhan-men-ayzere");
    expect(slugifyText("Әлиханның сүндет тойы")).toBe(
      "alikhannyng-sundet-toyy",
    );

    expect(
      generateInvitationSlug({
        groomName: "Қуаныш",
        brideName: "Әсел",
        eventType: "wedding",
        eventDate: "2026-08-15",
      }),
    ).toBe("quanysh-asel-2026");

    expect(
      generateInvitationSlug({
        groomName: "Әлихан",
        brideName: "Ignored",
        eventType: "sundet_toy",
        eventDate: "2026-10-10",
      }),
    ).toBe("alikhan-sundet-2026");

    expect(
      generateInvitationSlug({
        title: "admin",
        eventType: "wedding",
        eventDate: "",
      }),
    ).not.toBe("admin");
  });

  it("extracts src URL from pasted Google Maps iframe snippets cleanly", () => {
    const iframeSnippet =
      '<iframe src="https://www.google.com/maps/embed?pb=!1m18!test" width="600" height="450" style="border:0;"></iframe>';
    expect(extractMapEmbedUrl(iframeSnippet)).toEqual({
      url: "https://www.google.com/maps/embed?pb=!1m18!test",
      extractedFromIframe: true,
    });

    expect(
      extractMapEmbedUrl("https://www.google.com/maps/embed?pb=direct"),
    ).toEqual({
      url: "https://www.google.com/maps/embed?pb=direct",
      extractedFromIframe: false,
    });
  });

  it("round-trips invitation record <-> form state <-> API payload for couple and solo events", () => {
    const sampleInvitation = {
      uid: "sundet-sample-2026",
      event_type: "sundet_toy",
      template_id: "minimal-editorial",
      is_active: false,
      event_date: "2026-10-10",
      content: {
        default_locale: "kz",
        locales: {
          kz: {
            title: "Әлиханның сүндет тойы",
            description: "Құтты болсын!",
            hosts: {
              groom_name: "Әлихан",
              bride_name: "Should be cleared for solo",
              parent_groom: "Талғат & Динара",
              parent_bride: "Should be cleared",
            },
            venue: {
              name: "Хан Шатыр",
              address: "Тұран 37, Астана",
              time_label: "14:00 - 19:00",
            },
          },
          ru: {
            title: "Сүндет той Алихана",
            description: "Добро пожаловать!",
            hosts: { groom_name: "Алихан", parent_groom: "Талгат & Динара" },
            venue: {
              name: "Хан Шатыр",
              address: "пр. Туран 37",
              time_label: "14:00 - 19:00",
            },
          },
        },
        maps: {
          url: "https://2gis.kz/astana",
          embed: "https://www.google.com/maps/embed?pb=astana",
        },
        media: {
          hero_image: "https://cdn.example.com/hero.webp",
          audio: { src: "https://cdn.example.com/song.mp3", title: "Kui" },
        },
      },
      agenda: [
        {
          id: 1,
          sort_order: 1,
          startTime: "14:00",
          endTime: "15:00",
          time_label: "14:00 - 15:00",
          title_i18n: { kz: "Қарсы алу", ru: "Сбор" },
          description_i18n: { kz: "Фуршет", ru: "Фуршет" },
          location: "Хан Шатыр",
        },
      ],
    };

    const form = invitationToFormState(sampleInvitation);
    const payload = formStateToApiPayload(form);

    expect(payload.uid).toBe("sundet-sample-2026");
    expect(payload.is_active).toBe(false);
    expect(payload.content.locales.kz.hosts.groom_name).toBe("Әлихан");
    expect(payload.content.locales.kz.hosts.bride_name).toBe("");
    expect(payload.content.locales.kz.hosts.parent_bride).toBe("");
    expect(payload.content.maps.embed).toBe(
      "https://www.google.com/maps/embed?pb=astana",
    );
    expect(payload.agenda).toHaveLength(1);
    expect(payload.agenda[0].title).toEqual({ kz: "Қарсы алу", ru: "Сбор" });

    const handover = buildHandoverMessage({
      title: "Әлиханның сүндет тойы",
      guestUrl: "https://myshaqyru.kz/sundet-sample-2026",
      statsUrl: "https://myshaqyru.kz/sundet-sample-2026/stats?key=abc",
      lang: "kz",
    });
    expect(handover).toContain("https://myshaqyru.kz/sundet-sample-2026");
    expect(handover).toContain("?key=abc");
  });
});
