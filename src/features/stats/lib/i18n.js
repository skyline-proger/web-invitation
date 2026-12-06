/**
 * Kazakh (default) & Russian translations for the Host Stats Dashboard and CSV export.
 */

export const STATS_LANG_STORAGE_KEY = "myshaqyru_stats_lang";
export const DEFAULT_STATS_LANG = "kz";
export const STATS_LANGS = ["kz", "ru"];

export function normalizeStatsLang(lang) {
  return lang === "ru" ? "ru" : "kz";
}

export function getStoredStatsLang() {
  try {
    if (typeof window === "undefined" || !window.localStorage) {
      return DEFAULT_STATS_LANG;
    }
    const stored = window.localStorage.getItem(STATS_LANG_STORAGE_KEY);
    return normalizeStatsLang(stored);
  } catch {
    return DEFAULT_STATS_LANG;
  }
}

export function setStoredStatsLang(lang) {
  try {
    if (typeof window !== "undefined" && window.localStorage) {
      window.localStorage.setItem(
        STATS_LANG_STORAGE_KEY,
        normalizeStatsLang(lang),
      );
    }
  } catch {
    // Ignore storage quota / privacy-mode errors
  }
}

export const STATS_COPY = {
  kz: {
    pageTitlePrefix: "Қонақтар статистикасы",
    backToInvitation: "Шақыруға оралу",
    eyebrow: "Қонақтар статистикасы",
    refresh: "Жаңарту",
    copyLink: "Сілтемені көшіру",
    linkCopied: "Көшірілді",
    downloadCsv: "CSV жүктеу",
    loading: "Қонақтардың жауаптары жүктелуде...",
    partialError:
      "Кейбір деректерді жаңарту мүмкін болмады. «Жаңарту» батырмасын басып көріңіз.",
    retry: "Қайталау",
    kpiSectionLabel: "Қонақтар бойынша қорытынды",
    kpiTotalGuests: "Барлық қонақтар",
    kpiConfirmedResponses: (count) => `Растады: ${count} жауап`,
    kpiAdults: "Ересектер",
    kpiChildren: "Балалар",
    kpiFromAttending: "Келетіндердің ішінен",
    kpiNotAttending: "Келе алмайды",
    kpiDeclined: "Бас тартты",
    kpiMaybe: "Белгісіз",
    kpiTotalResponses: (count) => `Барлық жауап: ${count}`,
    searchPlaceholder: "Қонақтың аты немесе тілек бойынша іздеу...",
    searchAriaLabel: "Қонақтарды іздеу",
    clearSearchAriaLabel: "Іздеуді тазалау",
    shownPrefix: "Көрсетілгені",
    shownOf: "/",
    totalInDb: (count) => `(барлығы базада: ${count})`,
    filterAriaLabel: "Мәртебе бойынша сүзгі",
    filters: {
      ALL: "Барлығы",
      ATTENDING: "Келеді",
      NOT_ATTENDING: "Келе алмайды",
      MAYBE: "Белгісіз",
      PRIVATE: "Жасырын",
    },
    statusLabels: {
      ATTENDING: "Келеді",
      NOT_ATTENDING: "Келе алмайды",
      MAYBE: "Белгісіз",
    },
    emptyNoResponsesTitle: "Әзірге қонақтардан жауап жоқ",
    emptyNoResponsesBody:
      "Қонақтар шақыру парақшасында RSVP жібергеннен кейін, олар осында көрінеді.",
    emptyFilteredTitle: "Таңдалған сүзгі бойынша жазба жоқ",
    emptyFilteredBody:
      "Іздеуді тазалап немесе басқа мәртебе сүзгісін таңдап көріңіз.",
    guestFallbackName: "Қонақ",
    privateBadge: "Жасырын",
    adultsLabel: "Ересектер",
    childrenLabel: "Балалар",
    totalLabel: "Барлығы",
    notFoundPageTitle: "Шақыру табылмады — MyShaqyru.kz",
    notFoundTitle: "Шақыру табылмады",
    invalidUidMessage: "Шақыру мекенжайы қате.",
    notFoundFallback:
      "Шара деректерін жүктеу мүмкін болмады. Сілтемені тексеріңіз.",
    goHome: "Басты бетке",
    restrictedPageTitle: "Қолжетімділік шектелген — MyShaqyru.kz",
    restrictedTitle: "Қолжетімділік шектелген",
    restrictedDescription:
      "Бұл статистика беті тек той иесінің жеке сілтемесі арқылы ашылады. Кілтті енгізіңіз немесе толық сілтемемен кіріңіз.",
    restrictedInvalidKey:
      "Кілт жарамсыз немесе мерзімі сәйкес келмейді. Қайта тексеріп көріңіз.",
    keyInputLabel: "Кіру кілті",
    keyInputPlaceholder: "Жеке кілтті енгізіңіз...",
    keySubmit: "Ашу",
    csvHeaders: [
      "Қонақтың аты",
      "Мәртебесі",
      "Ересектер",
      "Балалар",
      "Барлық қонақтар",
      "Көрінуі",
      "Тілек",
      "Жауап күні",
    ],
    csvVisibilityPrivate: "Жасырын",
    csvVisibilityPublic: "Ашық",
  },
  ru: {
    pageTitlePrefix: "Статистика гостей",
    backToInvitation: "К приглашению",
    eyebrow: "Статистика гостей",
    refresh: "Обновить",
    copyLink: "Копировать ссылку",
    linkCopied: "Скопировано",
    downloadCsv: "Скачать CSV",
    loading: "Загружаем ответы гостей...",
    partialError:
      "Не удалось обновить часть данных. Попробуйте нажать «Обновить».",
    retry: "Повторить",
    kpiSectionLabel: "Сводка по гостям",
    kpiTotalGuests: "Всего гостей",
    kpiConfirmedResponses: (count) => `Подтвердили: ${count} отв.`,
    kpiAdults: "Взрослые",
    kpiChildren: "Дети",
    kpiFromAttending: "Из приходящих",
    kpiNotAttending: "Не придут",
    kpiDeclined: "Отклонили",
    kpiMaybe: "Под вопросом",
    kpiTotalResponses: (count) => `Всего ответов: ${count}`,
    searchPlaceholder: "Поиск по имени гостя или пожеланию...",
    searchAriaLabel: "Поиск гостей",
    clearSearchAriaLabel: "Очистить поиск",
    shownPrefix: "Показано",
    shownOf: "из",
    totalInDb: (count) => `(всего в базе: ${count})`,
    filterAriaLabel: "Фильтр по статусу",
    filters: {
      ALL: "Все",
      ATTENDING: "Придут",
      NOT_ATTENDING: "Не придут",
      MAYBE: "Под вопросом",
      PRIVATE: "Скрытые",
    },
    statusLabels: {
      ATTENDING: "Придет",
      NOT_ATTENDING: "Не придет",
      MAYBE: "Под вопросом",
    },
    emptyNoResponsesTitle: "Пока нет ответов гостей",
    emptyNoResponsesBody:
      "Как только гости отправят RSVP на странице приглашения, они появятся здесь.",
    emptyFilteredTitle: "Нет записей по выбранному фильтру",
    emptyFilteredBody:
      "Попробуйте сбросить поиск или переключить фильтр статуса.",
    guestFallbackName: "Гость",
    privateBadge: "Скрыто",
    adultsLabel: "Взрослые",
    childrenLabel: "Дети",
    totalLabel: "Всего",
    notFoundPageTitle: "Приглашение не найдено — MyShaqyru.kz",
    notFoundTitle: "Приглашение не найдено",
    invalidUidMessage: "Некорректный адрес приглашения.",
    notFoundFallback:
      "Не удалось загрузить данные события. Проверьте ссылку.",
    goHome: "На главную",
    restrictedPageTitle: "Доступ ограничен — MyShaqyru.kz",
    restrictedTitle: "Доступ ограничен",
    restrictedDescription:
      "Эта страница статистики доступна только по персональной ссылке организатора. Введите ключ доступа или откройте полную ссылку.",
    restrictedInvalidKey:
      "Неверный ключ доступа. Проверьте ссылку или введите ключ повторно.",
    keyInputLabel: "Ключ доступа",
    keyInputPlaceholder: "Введите ключ доступа...",
    keySubmit: "Открыть",
    csvHeaders: [
      "Имя гостя",
      "Статус",
      "Взрослые",
      "Дети",
      "Всего гостей",
      "Видимость",
      "Пожелание",
      "Дата ответа",
    ],
    csvVisibilityPrivate: "Скрыто",
    csvVisibilityPublic: "Публично",
  },
};

export function getStatsCopy(lang = DEFAULT_STATS_LANG) {
  return STATS_COPY[normalizeStatsLang(lang)];
}
