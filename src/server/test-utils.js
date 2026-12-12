/**
 * Test utilities and mock factories for SaaS schema routes and services.
 */

import { vi } from "vitest";

export const MOCK_INVITATION_ID = "11111111-1111-4111-8111-111111111111";
export const MOCK_STATS_TOKEN = "a1b2c3d4e5f60718293a4b5c6d7e8f90";

/**
 * Creates a mock database pool matching SQL patterns to responses.
 * @param {Record<string, any>} queryResponses
 */
export function createMockPool(queryResponses = {}) {
  const query = vi.fn(async (sql, params) => {
    for (const [pattern, response] of Object.entries(queryResponses)) {
      if (sql.includes(pattern)) {
        if (typeof response === "function") {
          return response(sql, params);
        }
        return response;
      }
    }
    return { rows: [], rowCount: 0 };
  });

  const release = vi.fn();
  const connect = vi.fn(async () => ({ query, release }));

  return { query, connect, release };
}

/**
 * Creates a mock SaaS invitation DB row.
 */
export function createMockInvitation(overrides = {}) {
  return {
    id: MOCK_INVITATION_ID,
    uid: "atyrau-toy-2026",
    owner_id: null,
    event_type: "wedding",
    template_id: "classic-floral",
    is_active: true,
    stats_token: MOCK_STATS_TOKEN,
    event_date: "2026-06-20",
    content: {
      default_locale: "kz",
      locales: {
        kz: {
          title: "Бауыржан мен Айзеренің үйлену тойы",
          description: "Ақ тілекпен шақырамыз!",
          hosts: {
            groom_name: "Бауыржан",
            bride_name: "Айзере",
            parent_groom: "Асхат & Жанар",
            parent_bride: "Қайрат & Салтанат",
          },
          venue: {
            name: "Салтанат сарайы",
            address: "Әбілқайыр хан даңғылы 79, Атырау",
            time_label: "18:00 - 00:00",
          },
        },
        ru: {
          title: "Свадьба Бауыржана и Айзере",
          description: "Приглашаем вас разделить нашу радость!",
          hosts: {
            groom_name: "Бауыржан",
            bride_name: "Айзере",
            parent_groom: "Асхат и Жанар",
          },
          venue: {
            name: "Дворец торжеств",
            address: "пр. Абылхайыр хана 79, Атырау",
            time_label: "18:00 - 00:00",
          },
        },
      },
      maps: {
        url: "https://maps.app.goo.gl/example",
        embed: "https://www.google.com/maps/embed?pb=test",
      },
      media: {
        og_image: "/images/og-image.jpg",
        favicon: "/images/favicon.ico",
        audio: {
          src: "/audio/song.mp3",
          title: "Wedding Song",
          autoplay: true,
          loop: true,
        },
      },
      banks: [],
      theme: {},
    },
    ...overrides,
  };
}

/**
 * Creates a mock normalized agenda DB row.
 */
export function createMockAgenda(overrides = {}) {
  return {
    id: 1,
    invitation_id: MOCK_INVITATION_ID,
    sort_order: 1,
    event_date: "2026-06-20",
    time_label: "18:00 - 19:00",
    start_time: "18:00",
    end_time: "19:00",
    title: { kz: "Қонақтарды қарсы алу", ru: "Сбор гостей" },
    description: { kz: "Фуршет", ru: "Фуршет и фотозона" },
    location: "Салтанат сарайы",
    address: "Атырау қ.",
    ...overrides,
  };
}

/**
 * Creates a mock family-aware wish DB row.
 */
export function createMockWish(overrides = {}) {
  return {
    id: 1,
    invitation_id: MOCK_INVITATION_ID,
    guest_name: "Test Guest",
    attendance_status: "ATTENDING",
    adults_count: 2,
    children_count: 1,
    message: "Congratulations!",
    is_public: true,
    created_at: "2026-05-12T10:00:00.000Z",
    ...overrides,
  };
}

/**
 * Creates mock RSVP stats row.
 */
export function createMockStats(overrides = {}) {
  return {
    attending: "10",
    not_attending: "2",
    maybe: "3",
    total: "15",
    attending_adults: 18,
    attending_children: 5,
    attending_guests: 23,
    ...overrides,
  };
}
