/**
 * Pure utilities for the Operator Studio:
 * - Kazakh & Russian Cyrillic -> URL-safe Latin slug generator
 * - Google Maps / 2GIS `<iframe>` src extractor
 * - Starter copy & agenda generators by event type
 * - Bidirectional form state <-> invitation `content` JSONB mapper
 * - WhatsApp client handover message builder
 */

export const PAIR_EVENT_TYPES = new Set(["wedding", "kyz_uzatu", "betashar"]);

export const RESERVED_ADMIN_SLUGS = new Set([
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
]);

const CYRILLIC_TO_LATIN = {
  а: "a",
  ә: "a",
  б: "b",
  в: "v",
  г: "g",
  ғ: "g",
  д: "d",
  е: "e",
  ё: "yo",
  ж: "zh",
  з: "z",
  и: "i",
  й: "y",
  к: "k",
  қ: "q",
  л: "l",
  м: "m",
  н: "n",
  ң: "ng",
  о: "o",
  ө: "o",
  п: "p",
  р: "r",
  с: "s",
  т: "t",
  у: "u",
  ұ: "u",
  ү: "u",
  ф: "f",
  х: "kh",
  һ: "h",
  ц: "ts",
  ч: "ch",
  ш: "sh",
  щ: "sh",
  ъ: "",
  ы: "y",
  і: "i",
  ь: "",
  э: "e",
  ю: "yu",
  я: "ya",
};

/**
 * Convert Kazakh/Russian/Latin text into a clean lowercase hyphenated slug.
 * @param {string} input
 * @returns {string}
 */
export function slugifyText(input) {
  if (typeof input !== "string" || !input.trim()) {
    return "";
  }

  let transliterated = "";
  for (const char of input.toLowerCase()) {
    if (Object.prototype.hasOwnProperty.call(CYRILLIC_TO_LATIN, char)) {
      transliterated += CYRILLIC_TO_LATIN[char];
    } else {
      transliterated += char;
    }
  }

  return transliterated
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .replace(/-{2,}/g, "-")
    .slice(0, 80);
}

const EVENT_SLUG_SUFFIX = {
  wedding: "",
  kyz_uzatu: "uzatu",
  sundet_toy: "sundet",
  tusau_keser: "tusau",
  jubilee: "mereytoy",
  betashar: "betashar",
  other: "toy",
};

/**
 * Suggest an invitation slug from celebrant names, event type, and event date.
 * @param {{ groomName?: string, brideName?: string, title?: string, eventType?: string, eventDate?: string }} params
 * @returns {string}
 */
export function generateInvitationSlug({
  groomName = "",
  brideName = "",
  title = "",
  eventType = "wedding",
  eventDate = "",
}) {
  const yearMatch = String(eventDate || "").match(/^(\d{4})/);
  const year = yearMatch ? yearMatch[1] : String(new Date().getFullYear());
  const isPair = PAIR_EVENT_TYPES.has(eventType);

  const parts = [];
  if (isPair) {
    if (groomName.trim()) parts.push(groomName.trim());
    if (brideName.trim()) parts.push(brideName.trim());
  } else if (groomName.trim() || brideName.trim()) {
    parts.push((groomName || brideName).trim());
  }

  if (parts.length === 0 && title.trim()) {
    parts.push(title.trim());
  }

  const suffix = EVENT_SLUG_SUFFIX[eventType] || "";
  if (suffix) {
    parts.push(suffix);
  }
  if (year) {
    parts.push(year);
  }

  const slug = slugifyText(parts.join(" "));
  if (!slug || RESERVED_ADMIN_SLUGS.has(slug)) {
    return slug ? `${slug}-toy` : "";
  }
  return slug;
}

/**
 * Extract a clean `https://` embed URL from either a raw URL or a pasted
 * Google Maps / 2GIS `<iframe src="..."></iframe>` HTML snippet.
 * @param {string} rawValue
 * @returns {{ url: string, extractedFromIframe: boolean }}
 */
export function extractMapEmbedUrl(rawValue) {
  if (typeof rawValue !== "string") {
    return { url: "", extractedFromIframe: false };
  }

  const trimmed = rawValue.trim();
  if (!trimmed) {
    return { url: "", extractedFromIframe: false };
  }

  if (/<iframe\b/i.test(trimmed)) {
    const match = trimmed.match(/\bsrc\s*=\s*(?:"([^"]+)"|'([^']+)'|([^\s>]+))/i);
    const extracted = (match?.[1] || match?.[2] || match?.[3] || "").trim();
    return { url: extracted, extractedFromIframe: Boolean(extracted) };
  }

  return { url: trimmed, extractedFromIframe: false };
}

/**
 * Check whether an event type represents a couple event vs. solo celebrant.
 * @param {string} eventType
 * @returns {boolean}
 */
export function isPairEventType(eventType) {
  return PAIR_EVENT_TYPES.has(eventType);
}

/**
 * Generate natural Kazakh & Russian starter titles and greeting descriptions
 * based on event type and celebrant name(s).
 * @param {{ eventType: string, groomName?: string, brideName?: string }} params
 */
export function buildStarterCopy({
  eventType = "wedding",
  groomName = "",
  brideName = "",
}) {
  const primary = groomName.trim() || "Асан";
  const secondary = brideName.trim() || "Әсем";

  switch (eventType) {
    case "kyz_uzatu":
      return {
        kz: {
          title: `${secondary || primary} — Қыз ұзату тойы`,
          description: `Құрметті ағайын-туыс, дос-жаран! Аяулы қызымыз ${secondary || primary} қыз ұзату тойына арналған салтанатты дастарханымыздың қадірлі қонағы болып, ақ баталарыңызды беруге шақырамыз!`,
        },
        ru: {
          title: `Қыз ұзату — ${secondary || primary}`,
          description: `Дорогие родные и близкие! Приглашаем вас на торжественный вечер Қыз ұзату нашей любимой дочери ${secondary || primary}, чтобы разделить нашу радость и подарить тёплые пожелания!`,
        },
      };
    case "sundet_toy":
      return {
        kz: {
          title: `${primary} — Сүндет той`,
          description: `Құрметті ағайын-туыс, дос-жаран! Көз қуанышымыз, батыр ұлымыз ${primary} сүндет тойына арналған ақ дастарханымыздың қадірлі қонағы болып, ақ баталарыңызды беруге шақырамыз!`,
        },
        ru: {
          title: `Сүндет той — ${primary}`,
          description: `Дорогие родные и друзья! Приглашаем вас разделить нашу радость и поздравить нашего сына ${primary} со знаменательным днём — Сүндет той!`,
        },
      };
    case "tusau_keser":
      return {
        kz: {
          title: `${primary} — Тұсау кесер тойы`,
          description: `Құрметті ағайын-туыс, дос-жаран! Тәй-тәй басқан бүлдіршініміз ${primary} тұсау кесер тойына арналған ақ дастарханымыздың қадірлі қонағы болуға шақырамыз!`,
        },
        ru: {
          title: `Тұсау кесер — ${primary}`,
          description: `Дорогие родные и друзья! Приглашаем вас разделить с нами радость первых шагов нашего малыша ${primary} на празднике Тұсау кесер!`,
        },
      };
    case "jubilee":
      return {
        kz: {
          title: `${primary} — Мерейтой`,
          description: `Құрметті ағайын-туыс, әріптестер, дос-жаран! Ардақты ${primary} мерейтойына арналған салтанатты дастарханымыздың қадірлі қонағы болуға шақырамыз!`,
        },
        ru: {
          title: `Юбилей — ${primary}`,
          description: `Дорогие родные, друзья и коллеги! Приглашаем вас разделить этот тёплый праздник и стать почётными гостями на юбилейном вечере ${primary}!`,
        },
      };
    case "betashar":
      return {
        kz: {
          title: `${primary} мен ${secondary} — Беташар тойы`,
          description: `Құрметті ағайын-туыс, құда-жекжат! Балаларымыз ${primary} мен ${secondary} беташар тойына арналған ақ дастарханымыздың қадірлі қонағы болуға шақырамыз!`,
        },
        ru: {
          title: `Беташар — ${primary} и ${secondary}`,
          description: `Дорогие родные и близкие! Приглашаем вас на торжественный обряд Беташар и праздничный дастархан в честь ${primary} и ${secondary}!`,
        },
      };
    case "other":
      return {
        kz: {
          title: `${primary} — Салтанатты той`,
          description: `Құрметті ағайын-туыс, дос-жаран! Сіздерді мерекелік дастарханымыздың қадірлі қонағы болуға шақырамыз!`,
        },
        ru: {
          title: `${primary} — Праздничный вечер`,
          description: `Дорогие родные и друзья! Приглашаем вас разделить с нами радость этого особенного вечера!`,
        },
      };
    case "wedding":
    default:
      return {
        kz: {
          title: `${primary} мен ${secondary} — Үйлену тойы`,
          description: `Құрметті ағайын-туыс, құда-жекжат, дос-жаран! Сіздерді балаларымыз ${primary} мен ${secondary} шаңырақ көтеру тойына арналған ақ дастарханымыздың қадірлі қонағы болуға шақырамыз!`,
        },
        ru: {
          title: `Свадьба ${primary} и ${secondary}`,
          description: `Дорогие родные, близкие и друзья! Приглашаем вас разделить с нами радость этого особенного дня и стать почётными гостями на свадьбе ${primary} и ${secondary}!`,
        },
      };
  }
}

/**
 * Starter 4-step bilingual agenda templates for fast order assembly.
 * @param {string} eventType
 */
export function buildStarterAgenda(eventType = "wedding") {
  if (eventType === "kyz_uzatu") {
    return [
      {
        start_time: "17:30",
        end_time: "18:30",
        time_label: "17:30 - 18:30",
        title_kz: "Қонақтарды қарсы алу",
        title_ru: "Сбор гостей",
        description_kz: "Құдалар мен қонақтарды қарсы алу, фуршет",
        description_ru: "Встреча сватов и гостей, приветственный фуршет",
        location: "",
      },
      {
        start_time: "18:30",
        end_time: "19:30",
        time_label: "18:30 - 19:30",
        title_kz: "Қызды ортаға шығару",
        title_ru: "Торжественный выход невесты",
        description_kz: "Салтанатты қарсы алу және ақ тілектер",
        description_ru: "Торжественный выход и тёплые поздравления",
        location: "",
      },
      {
        start_time: "19:30",
        end_time: "21:30",
        time_label: "19:30 - 21:30",
        title_kz: "Той дастарханы және би",
        title_ru: "Праздничный дастархан и танцы",
        description_kz: "Ақ тілектер, жанды музыка және концерттік бағдарлама",
        description_ru: "Тосты, живая музыка и праздничная программа",
        location: "",
      },
      {
        start_time: "21:30",
        end_time: "23:00",
        time_label: "21:30 - 23:00",
        title_kz: "Сыңсу және ақ жол",
        title_ru: "Сыңсу и проводы невесты",
        description_kz: "Ақ жол төсеу, ата-ана батасы және шығарып салу",
        description_ru: "Благословение родителей и торжественные проводы",
        location: "",
      },
    ];
  }

  if (eventType === "sundet_toy" || eventType === "tusau_keser") {
    const ceremonyKz =
      eventType === "tusau_keser" ? "Тұсау кесу рәсімі" : "Салтанатты рәсім";
    const ceremonyRu =
      eventType === "tusau_keser" ? "Обряд Тұсау кесер" : "Торжественный выход";
    return [
      {
        start_time: "14:00",
        end_time: "15:00",
        time_label: "14:00 - 15:00",
        title_kz: "Қонақтарды қарсы алу",
        title_ru: "Сбор гостей",
        description_kz: "Қонақтарды қарсы алу және фотоаймақ",
        description_ru: "Встреча гостей и семейная фотозона",
        location: "",
      },
      {
        start_time: "15:00",
        end_time: "16:00",
        time_label: "15:00 - 16:00",
        title_kz: ceremonyKz,
        title_ru: ceremonyRu,
        description_kz: "Үлкендердің ақ батасы және құттықтаулар",
        description_ru: "Благословение старших и поздравления",
        location: "",
      },
      {
        start_time: "16:00",
        end_time: "17:30",
        time_label: "16:00 - 17:30",
        title_kz: "Той дастарханы және ойындар",
        title_ru: "Праздничный дастархан и игры",
        description_kz: "Балалар бағдарламасы және отбасылық ойындар",
        description_ru: "Детская шоу-программа и конкурсы",
        location: "",
      },
      {
        start_time: "17:30",
        end_time: "19:00",
        time_label: "17:30 - 19:00",
        title_kz: "Тойбастар және торт кесу",
        title_ru: "Тойбастар и праздничный торт",
        description_kz: "Сыйлықтар тарату және естелік суреттер",
        description_ru: "Вручение тойбастара и памятные фото",
        location: "",
      },
    ];
  }

  return [
    {
      start_time: "18:00",
      end_time: "19:00",
      time_label: "18:00 - 19:00",
      title_kz: "Қонақтарды қарсы алу",
      title_ru: "Сбор гостей",
      description_kz: "Фуршет және фотоаймақ",
      description_ru: "Фуршет и фотозона",
      location: "",
    },
    {
      start_time: "19:00",
      end_time: "20:00",
      time_label: "19:00 - 20:00",
      title_kz: "Тойдың ашылуы",
      title_ru: "Открытие торжества",
      description_kz: "Салтанатты қарсы алу және алғашқы тілектер",
      description_ru: "Торжественный выход и приветственные тосты",
      location: "",
    },
    {
      start_time: "20:00",
      end_time: "21:30",
      time_label: "20:00 - 21:30",
      title_kz: "Той дастарханы",
      title_ru: "Праздничный дастархан",
      description_kz: "Ақ тілектер, ән-күй және шоу бағдарлама",
      description_ru: "Поздравления, живая музыка и шоу-программа",
      location: "",
    },
    {
      start_time: "21:30",
      end_time: "00:00",
      time_label: "21:30 - 00:00",
      title_kz: "Мерекелік би және торт",
      title_ru: "Танцы и праздничный торт",
      description_kz: "Би кеші және той тортын кесу рәсімі",
      description_ru: "Танцевальная программа и разрезание торта",
      location: "",
    },
  ];
}

/**
 * Create a clean default form state for creating a new invitation.
 */
export function createEmptyInvitationForm() {
  const defaultDate = new Date();
  defaultDate.setDate(defaultDate.getDate() + 30);
  const isoDate = defaultDate.toISOString().slice(0, 10);

  return {
    uid: "",
    event_type: "wedding",
    template_id: "classic-floral",
    is_active: true,
    event_date: isoDate,
    default_locale: "kz",
    locales: {
      kz: {
        title: "",
        description: "",
        groom_name: "",
        bride_name: "",
        parent_groom: "",
        parent_bride: "",
        venue_name: "",
        venue_address: "",
        time_label: "18:00 - 00:00",
      },
      ru: {
        title: "",
        description: "",
        groom_name: "",
        bride_name: "",
        parent_groom: "",
        parent_bride: "",
        venue_name: "",
        venue_address: "",
        time_label: "18:00 - 00:00",
      },
    },
    maps_url: "",
    maps_embed: "",
    hero_image: "",
    secondary_photo: "",
    og_image: "",
    audio_src: "",
    audio_title: "",
    agenda: [],
  };
}

/**
 * Map a full admin invitation API record into editable form state.
 * @param {object} invitation
 */
export function invitationToFormState(invitation) {
  if (!invitation) {
    return createEmptyInvitationForm();
  }

  const content = invitation.content || {};
  const kz = content.locales?.kz || {};
  const ru = content.locales?.ru || {};
  const maps = content.maps || {};
  const media = content.media || {};
  const audio = media.audio || {};

  const agenda = Array.isArray(invitation.agenda)
    ? invitation.agenda.map((item) => ({
        start_time: item.startTime || "",
        end_time: item.endTime || "",
        time_label: item.time_label || "",
        title_kz: item.title_i18n?.kz ?? item.title ?? "",
        title_ru: item.title_i18n?.ru ?? "",
        description_kz: item.description_i18n?.kz ?? item.description ?? "",
        description_ru: item.description_i18n?.ru ?? "",
        location: item.location || "",
        address: item.address || "",
      }))
    : [];

  return {
    uid: invitation.uid || "",
    event_type: invitation.event_type || "wedding",
    template_id: invitation.template_id || "classic-floral",
    is_active: invitation.is_active !== false,
    event_date: invitation.event_date || invitation.date || "",
    default_locale: content.default_locale || "kz",
    locales: {
      kz: {
        title: kz.title || "",
        description: kz.description || "",
        groom_name: kz.hosts?.groom_name || "",
        bride_name: kz.hosts?.bride_name || "",
        parent_groom: kz.hosts?.parent_groom || "",
        parent_bride: kz.hosts?.parent_bride || "",
        venue_name: kz.venue?.name || "",
        venue_address: kz.venue?.address || "",
        time_label: kz.venue?.time_label || "",
      },
      ru: {
        title: ru.title || "",
        description: ru.description || "",
        groom_name: ru.hosts?.groom_name || "",
        bride_name: ru.hosts?.bride_name || "",
        parent_groom: ru.hosts?.parent_groom || "",
        parent_bride: ru.hosts?.parent_bride || "",
        venue_name: ru.venue?.name || "",
        venue_address: ru.venue?.address || "",
        time_label: ru.venue?.time_label || "",
      },
    },
    maps_url: maps.url || "",
    maps_embed: maps.embed || "",
    hero_image: media.hero_image || media.couple_photo || "",
    secondary_photo: media.secondary_photo || "",
    og_image:
      media.og_image && media.og_image !== "/images/og-image.jpg"
        ? media.og_image
        : "",
    audio_src: audio?.src || "",
    audio_title: audio?.title || "",
    agenda,
  };
}

/**
 * Convert editable form state into the canonical API payload for
 * `POST /api/admin/invitations` and `PATCH /api/admin/invitations/:uid`.
 * @param {ReturnType<typeof createEmptyInvitationForm>} form
 */
export function formStateToApiPayload(form) {
  const pair = isPairEventType(form.event_type);
  const mapLocale = (loc) => ({
    title: (loc.title || "").trim(),
    description: (loc.description || "").trim(),
    hosts: {
      groom_name: (loc.groom_name || "").trim(),
      bride_name: pair ? (loc.bride_name || "").trim() : "",
      parent_groom: (loc.parent_groom || "").trim(),
      parent_bride: pair ? (loc.parent_bride || "").trim() : "",
    },
    venue: {
      name: (loc.venue_name || "").trim(),
      address: (loc.venue_address || "").trim(),
      time_label: (loc.time_label || "").trim(),
    },
  });

  const { url: cleanEmbed } = extractMapEmbedUrl(form.maps_embed || "");
  const audioSrc = (form.audio_src || "").trim();

  const media = {
    hero_image: (form.hero_image || "").trim() || null,
    secondary_photo: (form.secondary_photo || "").trim() || null,
    og_image: (form.og_image || "").trim() || null,
    audio: audioSrc
      ? {
          src: audioSrc,
          title: (form.audio_title || "").trim() || "Event Melody",
          autoplay: true,
          loop: true,
        }
      : null,
  };

  const agenda = (form.agenda || [])
    .filter((item) => item.title_kz?.trim() || item.title_ru?.trim())
    .map((item, idx) => {
      const start = (item.start_time || "").trim();
      const end = (item.end_time || "").trim();
      const timeLabel =
        (item.time_label || "").trim() ||
        (start && end ? `${start} - ${end}` : start);

      return {
        sort_order: idx + 1,
        event_date: form.event_date || null,
        time_label: timeLabel,
        start_time: start || null,
        end_time: end || null,
        title: {
          kz: (item.title_kz || "").trim(),
          ru: (item.title_ru || "").trim(),
        },
        description: {
          kz: (item.description_kz || "").trim(),
          ru: (item.description_ru || "").trim(),
        },
        location:
          (item.location || "").trim() ||
          (form.locales?.kz?.venue_name || form.locales?.ru?.venue_name || "").trim() ||
          null,
        address:
          (item.address || "").trim() ||
          (form.locales?.kz?.venue_address || form.locales?.ru?.venue_address || "").trim() ||
          null,
      };
    });

  return {
    uid: (form.uid || "").trim().toLowerCase(),
    event_type: form.event_type,
    template_id: form.template_id,
    is_active: Boolean(form.is_active),
    event_date: (form.event_date || "").trim(),
    content: {
      default_locale: form.default_locale || "kz",
      locales: {
        kz: mapLocale(form.locales?.kz || {}),
        ru: mapLocale(form.locales?.ru || {}),
      },
      maps: {
        url: (form.maps_url || "").trim(),
        embed: cleanEmbed,
      },
      media,
    },
    agenda,
  };
}

/**
 * Build a clean WhatsApp client handover message containing both guest & host links.
 */
export function buildHandoverMessage({
  title,
  guestUrl,
  statsUrl,
  lang = "kz",
}) {
  if (lang === "ru") {
    return [
      `Здравствуйте! Ваше онлайн-приглашение${title ? ` «${title}»` : ""} готово ✨`,
      "",
      "📩 Ссылка для гостей (отправляйте в WhatsApp):",
      guestUrl,
      "",
      "📊 Личный кабинет организаторов (список гостей, ответы и выгрузка в Excel — никому не передавайте):",
      statsUrl,
      "",
      "Если нужно поправить текст, фото или время — напишите, сразу обновим!",
    ].join("\n");
  }

  return [
    `Сәлеметсіз бе! Сіздің${title ? ` «${title}»` : ""} онлайн шақыру билетіңіз дайын ✨`,
    "",
    "📩 Қонақтарға жіберетін сілтеме:",
    guestUrl,
    "",
    "📊 Той иелеріне арналған жеке статистика кабинеті (қонақтар тізімі және Excel есебі — бөтен адамдарға жібермеңіз):",
    statsUrl,
    "",
    "Мәтін, уақыт немесе фото өзгерту қажет болса, жазыңыз — бірден жаңартып береміз!",
  ].join("\n");
}
