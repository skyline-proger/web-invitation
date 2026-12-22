import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { MemoryRouter } from "react-router-dom";
import { HelmetProvider } from "react-helmet-async";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { describe, it, expect, vi, afterEach } from "vitest";
import App from "@/app.jsx";
import ShowcaseLandingPage from "@/pages/landing-page.jsx";
import {
  buildGeneralOrderUrl,
  buildTemplateOrderUrl,
  getWhatsAppPhone,
} from "@/lib/whatsapp.js";

function renderAppAt(path) {
  const queryClient = new QueryClient({
    defaultOptions: {
      queries: { retry: false },
    },
  });

  return renderToStaticMarkup(
    createElement(
      QueryClientProvider,
      { client: queryClient },
      createElement(
        MemoryRouter,
        { initialEntries: [path] },
        createElement(App),
      ),
    ),
  );
}

function renderLanding(initialLang = "kz") {
  return renderToStaticMarkup(
    createElement(
      HelmetProvider,
      null,
      createElement(
        MemoryRouter,
        { initialEntries: ["/"] },
        createElement(ShowcaseLandingPage, { initialLang }),
      ),
    ),
  );
}

describe("Showcase landing page & root routing", () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("renders the boutique landing page on exact path `/` with all demo and stats links", () => {
    const html = renderAppAt("/");

    expect(html).toContain("MyShaqyru.kz");
    expect(html).toContain('href="/demo-uzatu"');
    expect(html).toContain('href="/demo"');
    expect(html).toContain('href="/demo-sundet"');
    expect(html).toContain('href="/demo/stats"');
    expect(html).not.toContain('href="/create"');
    expect(html).toContain("5 000 ₸");
    expect(html).toContain("15–30");
  });

  it("includes direct WhatsApp order links pre-filled with each template name", () => {
    const html = renderLanding("kz");

    expect(html).toContain("https://wa.me/");
    expect(html).toContain(encodeURIComponent("Kazakh Royal"));
    expect(html).toContain(encodeURIComponent("Classic Floral"));
    expect(html).toContain(encodeURIComponent("Minimal Editorial"));
  });

  it("supports Kazakh (default) and Russian copy with all 5 occasions and authentic phrasing", () => {
    const kzHtml = renderLanding("kz");
    const ruHtml = renderLanding("ru");

    for (const occasion of [
      "Үйлену тойы",
      "Қыз ұзату",
      "Сүндет той",
      "Тұсау кесер",
      "Мерейтой",
    ]) {
      expect(kzHtml).toContain(occasion);
      expect(ruHtml).toContain(occasion);
    }

    expect(kzHtml).toContain("Ұлттық");
    expect(kzHtml).toContain("Классик");
    expect(kzHtml).toContain("Минимализм");
    expect(kzHtml).toContain("Хит продаж");
    expect(kzHtml).toContain("Қонақ саны");
    expect(kzHtml).toContain("Қонақтар кестесі (Excel)");
    expect(kzHtml).toContain("Тұрақты баға — қосымша төлемсіз");
    expect(kzHtml).toContain("Шақыру үлгісіне не кіреді?");
    expect(kzHtml).toContain("Статистика шаблонын көру");
    expect(kzHtml).toContain("ҚАЗ");
    expect(kzHtml).toContain("РУС");

    expect(kzHtml).not.toContain("Классикалық стиль");
    expect(kzHtml).not.toContain("Заманауи стиль");
    expect(kzHtml).not.toContain("бір реттік төлем");

    expect(ruHtml).toContain("Национальный");
    expect(ruHtml).toContain("Классик");
    expect(ruHtml).toContain("Минимализм");
    expect(ruHtml).toContain("Кол-во гостей");
    expect(ruHtml).toContain("Таблица гостей (Excel)");
    expect(ruHtml).toContain("Фиксированная цена без доплат");
    expect(ruHtml).toContain("Заказать в WhatsApp");
    expect(ruHtml).toContain("Открыть шаблон статистики");

    expect(kzHtml).not.toMatch(/RSVP|тірі үлгі/i);
    expect(ruHtml).not.toMatch(/RSVP|тірі үлгі/i);
    expect(kzHtml).not.toMatch(/дұға|дұа|Қадірлі қонақтар!/i);
    expect(ruHtml).not.toMatch(/дұға|дұа|Қадірлі қонақтар!/i);
  });

  it("keeps `/:uid` and legacy `/?uid=` invitation routes isolated from the root showcase landing page", () => {
    const store = new Map();
    vi.stubGlobal("localStorage", {
      getItem: (key) => (store.has(key) ? store.get(key) : null),
      setItem: (key, value) => store.set(key, String(value)),
      removeItem: (key) => store.delete(key),
      clear: () => store.clear(),
    });

    const slugHtml = renderAppAt("/demo");
    expect(slugHtml).not.toContain("Қазақстандық сандық шақыру ательесі");
    expect(slugHtml).toContain("Шақыру құжаты жүктелуде");

    const legacyHtml = renderAppAt("/?uid=demo");
    expect(legacyHtml).not.toContain("Қазақстандық сандық шақыру ательесі");
    expect(legacyHtml).toContain("Шақыру құжаты жүктелуде");
  });

  it("sanitizes WhatsApp phone numbers and builds valid pre-filled order URLs", () => {
    expect(getWhatsAppPhone("+7 (701) 123-45-67")).toBe("77011234567");
    expect(getWhatsAppPhone("invalid")).toBe("77000000000");

    const url = buildTemplateOrderUrl({
      templateName: "Kazakh Royal",
      styleLabel: "Ұлттық стиль",
      lang: "kz",
      phone: "+7 777 555 44 33",
    });
    expect(url.startsWith("https://wa.me/77775554433?text=")).toBe(true);
    expect(decodeURIComponent(url)).toContain("Kazakh Royal (Ұлттық стиль)");

    const ruGeneral = buildGeneralOrderUrl({
      occasion: "Қыз ұзату",
      lang: "ru",
      phone: "77001112233",
    });
    expect(ruGeneral.startsWith("https://wa.me/77001112233?text=")).toBe(true);
    expect(decodeURIComponent(ruGeneral)).toContain("Қыз ұзату");
  });
});
