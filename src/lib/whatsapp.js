const DEFAULT_WHATSAPP_PHONE = "77000000000";

/**
 * Resolve and sanitize the WhatsApp phone number from environment configuration.
 * Strips any non-digit characters so `wa.me` links are always valid.
 * @param {string} [overridePhone]
 * @returns {string}
 */
export function getWhatsAppPhone(overridePhone) {
  const raw =
    overridePhone ??
    (typeof import.meta !== "undefined" && import.meta.env?.VITE_WHATSAPP_PHONE) ??
    DEFAULT_WHATSAPP_PHONE;
  const digits = String(raw || "").replace(/\D/g, "");
  return digits.length >= 10 ? digits : DEFAULT_WHATSAPP_PHONE;
}

/**
 * Build a WhatsApp click-to-chat URL with a URL-encoded pre-filled message.
 * @param {string} message
 * @param {string} [overridePhone]
 * @returns {string}
 */
export function buildWhatsAppUrl(message, overridePhone) {
  const phone = getWhatsAppPhone(overridePhone);
  const text = String(message || "").trim();
  if (!text) {
    return `https://wa.me/${phone}`;
  }
  return `https://wa.me/${phone}?text=${encodeURIComponent(text)}`;
}

/**
 * Build a localized WhatsApp order link pre-filled with a chosen template name.
 * @param {{ templateName: string, styleLabel?: string, lang?: "kz" | "ru", phone?: string }} params
 * @returns {string}
 */
export function buildTemplateOrderUrl({
  templateName,
  styleLabel = "",
  lang = "kz",
  phone,
}) {
  const fullLabel = styleLabel
    ? `${templateName} (${styleLabel})`
    : templateName;

  const message =
    lang === "ru"
      ? `Здравствуйте! Хочу заказать онлайн-приглашение на MyShaqyru.kz в дизайне «${fullLabel}» (5 000 ₸).`
      : `Сәлеметсіз бе! MyShaqyru.kz сайтынан «${fullLabel}» дизайнында онлайн шақыру билетіне тапсырыс бергім келеді (5 000 ₸).`;

  return buildWhatsAppUrl(message, phone);
}

/**
 * Build a general or occasion-specific WhatsApp consultation/order link.
 * @param {{ occasion?: string, lang?: "kz" | "ru", phone?: string }} [params]
 * @returns {string}
 */
export function buildGeneralOrderUrl({
  occasion = "",
  lang = "kz",
  phone,
} = {}) {
  const message =
    lang === "ru"
      ? occasion
        ? `Здравствуйте! Хочу заказать онлайн-приглашение на «${occasion}» через MyShaqyru.kz (5 000 ₸).`
        : "Здравствуйте! Хочу заказать онлайн-приглашение на MyShaqyru.kz (5 000 ₸)."
      : occasion
        ? `Сәлеметсіз бе! MyShaqyru.kz арқылы «${occasion}» шарасына онлайн шақыру билетіне тапсырыс бергім келеді (5 000 ₸).`
        : "Сәлеметсіз бе! MyShaqyru.kz сайтынан онлайн шақыру билетіне тапсырыс бергім келеді (5 000 ₸).";

  return buildWhatsAppUrl(message, phone);
}
