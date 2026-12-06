import { useEffect, useMemo, useRef, useState } from "react";
import { Link, useParams, useSearchParams } from "react-router-dom";
import { Helmet } from "react-helmet-async";
import { useQuery } from "@tanstack/react-query";
import {
  ArrowLeft,
  Baby,
  Calendar,
  Check,
  CheckCircle2,
  Clock,
  Download,
  HelpCircle,
  KeyRound,
  Link2,
  Loader2,
  Lock,
  MapPin,
  RefreshCw,
  Search,
  ShieldAlert,
  UserCheck,
  Users,
  X,
  XCircle,
} from "lucide-react";
import {
  fetchAttendanceStats,
  fetchHostGuests,
  fetchInvitation,
} from "@/services/api";
import { formatEventDate } from "@/lib/format-event-date";
import { cn } from "@/lib/utils";
import {
  downloadGuestsCsv,
  formatGuestTimestamp,
} from "@/features/stats/lib/csv-export";
import {
  GUEST_FILTERS,
  countGuestFilters,
  filterGuests,
} from "@/features/stats/lib/filter-guests";
import {
  getStatsCopy,
  getStoredStatsLang,
  setStoredStatsLang,
} from "@/features/stats/lib/i18n";

const VALID_UID_PATTERN = /^[a-z0-9-]+$/;

const STATUS_BADGE_STYLES = {
  ATTENDING: "bg-emerald-50 text-emerald-700 border-emerald-200",
  NOT_ATTENDING: "bg-red-50 text-red-700 border-red-200",
  MAYBE: "bg-amber-50 text-amber-800 border-amber-200",
};

const FILTER_IDS = [
  GUEST_FILTERS.ALL,
  GUEST_FILTERS.ATTENDING,
  GUEST_FILTERS.NOT_ATTENDING,
  GUEST_FILTERS.MAYBE,
  GUEST_FILTERS.PRIVATE,
];

function formatLocalizedEventDate(isoDate, lang) {
  if (!isoDate) return "";
  if (lang === "ru") {
    const parsed = new Date(isoDate);
    if (!Number.isNaN(parsed.getTime())) {
      return new Intl.DateTimeFormat("ru-RU", {
        day: "numeric",
        month: "long",
        year: "numeric",
        timeZone: "Asia/Almaty",
      }).format(parsed);
    }
  }
  return formatEventDate(isoDate, "short");
}

function LanguageToggle({ lang, onChange }) {
  return (
    <div
      role="group"
      aria-label="Language"
      className="inline-flex items-center rounded-lg border border-stone-300 bg-white p-0.5 text-[11px] font-semibold tracking-wider shrink-0"
    >
      <button
        type="button"
        onClick={() => onChange("kz")}
        aria-pressed={lang === "kz"}
        className={cn(
          "rounded-md px-2 py-1 transition-colors",
          lang === "kz"
            ? "bg-stone-900 text-white"
            : "text-stone-600 hover:text-stone-950",
        )}
      >
        ҚАЗ
      </button>
      <button
        type="button"
        onClick={() => onChange("ru")}
        aria-pressed={lang === "ru"}
        className={cn(
          "rounded-md px-2 py-1 transition-colors",
          lang === "ru"
            ? "bg-stone-900 text-white"
            : "text-stone-600 hover:text-stone-950",
        )}
      >
        РУС
      </button>
    </div>
  );
}

function StatusBadge({ status, statusLabels }) {
  const normalized = status || "MAYBE";
  const label = statusLabels[normalized] || normalized;
  const style =
    STATUS_BADGE_STYLES[normalized] || STATUS_BADGE_STYLES.MAYBE;

  const Icon =
    normalized === "ATTENDING"
      ? CheckCircle2
      : normalized === "NOT_ATTENDING"
        ? XCircle
        : HelpCircle;

  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-medium whitespace-nowrap",
        style,
      )}
    >
      <Icon className="w-3.5 h-3.5 shrink-0" />
      {label}
    </span>
  );
}

export default function HostStatsPage() {
  const { uid = "" } = useParams();
  const [searchParams, setSearchParams] = useSearchParams();
  const isValidUid = VALID_UID_PATTERN.test(uid);
  const accessKey = searchParams.get("key")?.trim() || "";

  const [lang, setLang] = useState(getStoredStatsLang);
  const [searchQuery, setSearchQuery] = useState("");
  const [activeFilter, setActiveFilter] = useState(GUEST_FILTERS.ALL);
  const [manualKeyInput, setManualKeyInput] = useState(accessKey);
  const [copiedLink, setCopiedLink] = useState(false);
  const copyTimerRef = useRef(null);

  const copy = useMemo(() => getStatsCopy(lang), [lang]);

  useEffect(() => {
    setManualKeyInput(accessKey);
  }, [accessKey]);

  useEffect(() => {
    return () => {
      if (copyTimerRef.current) {
        clearTimeout(copyTimerRef.current);
      }
    };
  }, []);

  const handleLangChange = (nextLang) => {
    setLang(nextLang);
    setStoredStatsLang(nextLang);
  };

  const invitationQuery = useQuery({
    queryKey: ["invitation", uid, lang],
    queryFn: () => fetchInvitation(uid, { lang }),
    enabled: isValidUid,
    staleTime: 5 * 60 * 1000,
    retry: false,
  });

  const statsQuery = useQuery({
    queryKey: ["stats", uid, accessKey],
    queryFn: () => fetchAttendanceStats(uid, accessKey),
    enabled: isValidUid && !invitationQuery.isError,
    staleTime: 30 * 1000,
    retry: (failureCount, error) => error?.status !== 403 && failureCount < 2,
  });

  const guestsQuery = useQuery({
    queryKey: ["host-guests", uid, accessKey],
    queryFn: () =>
      fetchHostGuests(uid, { key: accessKey, limit: 1000, offset: 0 }),
    enabled: isValidUid && !invitationQuery.isError,
    staleTime: 30 * 1000,
    retry: (failureCount, error) => error?.status !== 403 && failureCount < 2,
  });

  const isAccessRestricted =
    statsQuery.error?.status === 403 || guestsQuery.error?.status === 403;

  const guests = useMemo(
    () => guestsQuery.data?.data ?? [],
    [guestsQuery.data],
  );
  const pagination = guestsQuery.data?.pagination ?? null;

  const filterCounts = useMemo(() => countGuestFilters(guests), [guests]);
  const filteredGuests = useMemo(
    () => filterGuests(guests, { filter: activeFilter, query: searchQuery }),
    [guests, activeFilter, searchQuery],
  );

  const isRefreshing = statsQuery.isFetching || guestsQuery.isFetching;

  const handleRefresh = () => {
    statsQuery.refetch();
    guestsQuery.refetch();
  };

  const handleExportCsv = () => {
    if (guests.length === 0) return;
    downloadGuestsCsv(guests, uid, lang);
  };

  const handleCopyLink = async () => {
    const href = window.location.href;
    try {
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(href);
      } else {
        const input = document.createElement("textarea");
        input.value = href;
        input.setAttribute("readonly", "");
        input.style.position = "fixed";
        input.style.opacity = "0";
        document.body.appendChild(input);
        input.select();
        document.execCommand("copy");
        document.body.removeChild(input);
      }
      setCopiedLink(true);
      if (copyTimerRef.current) {
        clearTimeout(copyTimerRef.current);
      }
      copyTimerRef.current = setTimeout(() => {
        setCopiedLink(false);
      }, 2000);
    } catch {
      setCopiedLink(false);
    }
  };

  const handleManualKeySubmit = (event) => {
    event.preventDefault();
    const trimmed = manualKeyInput.trim();
    if (!trimmed) return;
    const nextParams = new URLSearchParams(searchParams);
    nextParams.set("key", trimmed);
    setSearchParams(nextParams, { replace: true });
  };

  const invitation = invitationQuery.data;
  const stats = statsQuery.data;

  const pageTitle = invitation?.title
    ? `${copy.pageTitlePrefix} — ${invitation.title}`
    : `${copy.pageTitlePrefix} — ${uid || "MyShaqyru.kz"}`;

  // Invalid UID or missing invitation
  if (!isValidUid || invitationQuery.isError) {
    return (
      <div className="min-h-screen w-full bg-[#F7F6F2] text-stone-900 flex flex-col">
        <Helmet>
          <title>{copy.notFoundPageTitle}</title>
          <meta name="robots" content="noindex, nofollow, noarchive, nocache" />
        </Helmet>
        <div className="max-w-6xl w-full mx-auto px-4 sm:px-6 pt-4 flex justify-end">
          <LanguageToggle lang={lang} onChange={handleLangChange} />
        </div>
        <div className="flex-1 flex items-center justify-center p-6">
          <div className="max-w-md w-full rounded-2xl bg-white border border-stone-200 p-8 text-center shadow-sm space-y-4">
            <div className="w-12 h-12 rounded-full bg-stone-100 text-stone-700 flex items-center justify-center mx-auto font-serif text-xl">
              !
            </div>
            <h1 className="text-2xl font-serif text-stone-900">
              {copy.notFoundTitle}
            </h1>
            <p className="text-sm text-stone-600">
              {!isValidUid
                ? copy.invalidUidMessage
                : invitationQuery.error?.message || copy.notFoundFallback}
            </p>
            <div className="pt-2">
              <Link
                to="/"
                className="inline-flex items-center gap-2 rounded-xl bg-stone-900 px-5 py-2.5 text-sm font-medium text-white hover:bg-stone-800 transition-colors"
              >
                {copy.goHome}
              </Link>
            </div>
          </div>
        </div>
      </div>
    );
  }

  // 403 Forbidden: Access Restricted with inline key fallback
  if (isAccessRestricted) {
    return (
      <div className="min-h-screen w-full bg-[#F7F6F2] text-stone-900 flex flex-col">
        <Helmet>
          <title>{copy.restrictedPageTitle}</title>
          <meta name="robots" content="noindex, nofollow, noarchive, nocache" />
          <meta name="googlebot" content="noindex, nofollow, noarchive" />
        </Helmet>

        <header className="border-b border-stone-200/90 bg-[#F7F6F2]/90 backdrop-blur-md">
          <div className="max-w-6xl mx-auto px-4 sm:px-6 h-14 flex items-center justify-between gap-4">
            <Link
              to={`/${uid}`}
              className="inline-flex items-center gap-1.5 text-xs font-medium text-stone-600 hover:text-stone-950 transition-colors shrink-0"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>{copy.backToInvitation}</span>
            </Link>
            <LanguageToggle lang={lang} onChange={handleLangChange} />
          </div>
        </header>

        <div className="flex-1 flex items-center justify-center p-6">
          <div className="max-w-md w-full rounded-2xl bg-white border border-stone-200 p-8 shadow-sm space-y-5">
            <div className="w-12 h-12 rounded-full bg-stone-100 text-stone-800 flex items-center justify-center mx-auto">
              <ShieldAlert className="w-6 h-6" />
            </div>

            <div className="text-center space-y-2">
              <h1 className="text-2xl font-serif text-stone-950">
                {copy.restrictedTitle}
              </h1>
              <p className="text-sm text-stone-600 leading-relaxed">
                {copy.restrictedDescription}
              </p>
            </div>

            {accessKey && (
              <div className="rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs text-red-700 text-center">
                {copy.restrictedInvalidKey}
              </div>
            )}

            <form onSubmit={handleManualKeySubmit} className="space-y-3">
              <label className="block space-y-1.5">
                <span className="text-xs font-medium text-stone-700">
                  {copy.keyInputLabel}
                </span>
                <div className="relative">
                  <KeyRound className="w-4 h-4 text-stone-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    type="text"
                    value={manualKeyInput}
                    onChange={(e) => setManualKeyInput(e.target.value)}
                    placeholder={copy.keyInputPlaceholder}
                    autoComplete="off"
                    className="w-full rounded-xl border border-stone-300 bg-stone-50/70 pl-10 pr-3.5 py-2.5 text-sm text-stone-900 placeholder:text-stone-400 focus:bg-white focus:border-stone-500 transition-colors"
                  />
                </div>
              </label>

              <button
                type="submit"
                disabled={!manualKeyInput.trim()}
                className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-stone-950 px-5 py-2.5 text-sm font-medium text-white shadow-sm hover:bg-stone-800 disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
              >
                {copy.keySubmit}
              </button>
            </form>
          </div>
        </div>
      </div>
    );
  }

  const isInitialLoading =
    invitationQuery.isLoading ||
    (statsQuery.isLoading && !stats) ||
    (guestsQuery.isLoading && !guestsQuery.data);

  const attendingGuests = Number(stats?.attending_guests ?? 0);
  const attendingAdults = Number(stats?.attending_adults ?? 0);
  const attendingChildren = Number(stats?.attending_children ?? 0);
  const attendingResponses = Number(stats?.attending ?? 0);
  const notAttendingCount = Number(stats?.not_attending ?? 0);
  const maybeCount = Number(stats?.maybe ?? 0);
  const totalResponses = Number(stats?.total ?? guests.length);

  const coupleTitle =
    invitation?.groomName && invitation?.brideName
      ? `${invitation.groomName} & ${invitation.brideName}`
      : invitation?.title || uid;

  return (
    <div className="min-h-screen w-full bg-[#F7F6F2] text-stone-900">
      <Helmet>
        <title>{pageTitle}</title>
        <meta name="robots" content="noindex, nofollow, noarchive, nocache" />
        <meta name="googlebot" content="noindex, nofollow, noarchive" />
        <meta name="theme-color" content="#F7F6F2" />
      </Helmet>

      {/* Top Navigation Strip */}
      <header className="sticky top-0 z-30 border-b border-stone-200/90 bg-[#F7F6F2]/90 backdrop-blur-md">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 h-14 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <Link
              to={`/${uid}`}
              className="inline-flex items-center gap-1.5 text-xs font-medium text-stone-600 hover:text-stone-950 transition-colors shrink-0"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>{copy.backToInvitation}</span>
            </Link>
            <span className="text-stone-300 hidden sm:inline">/</span>
            <span className="text-xs font-mono text-stone-500 truncate hidden sm:inline">
              {uid}
            </span>
          </div>

          <div className="flex items-center gap-3 shrink-0">
            <LanguageToggle lang={lang} onChange={handleLangChange} />
            <span className="text-[11px] uppercase tracking-[0.22em] text-stone-500 font-medium hidden sm:inline">
              MyShaqyru.kz
            </span>
          </div>
        </div>
      </header>

      <main className="max-w-6xl mx-auto px-4 sm:px-6 py-6 sm:py-10 space-y-6 sm:space-y-8">
        {/* Event Header & Primary Actions */}
        <section className="flex flex-col md:flex-row md:items-end justify-between gap-5 pb-2 border-b border-stone-200/80">
          <div className="space-y-2 min-w-0">
            <p className="text-[11px] uppercase tracking-[0.22em] text-stone-500 font-medium">
              {copy.eyebrow}
            </p>
            <h1 className="text-3xl sm:text-4xl font-serif text-stone-950 tracking-tight break-words">
              {invitation?.title || coupleTitle}
            </h1>
            <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 text-sm text-stone-600 pt-1">
              {invitation?.date && (
                <span className="inline-flex items-center gap-1.5">
                  <Calendar className="w-4 h-4 text-stone-400 shrink-0" />
                  {formatLocalizedEventDate(invitation.date, lang)}
                </span>
              )}
              {invitation?.location && (
                <span className="inline-flex items-center gap-1.5">
                  <MapPin className="w-4 h-4 text-stone-400 shrink-0" />
                  {invitation.location}
                </span>
              )}
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            <button
              type="button"
              onClick={handleCopyLink}
              className="inline-flex items-center justify-center gap-2 rounded-xl border border-stone-300 bg-white px-4 py-2.5 text-sm font-medium text-stone-800 hover:bg-stone-100 transition-colors"
            >
              {copiedLink ? (
                <Check className="w-4 h-4 text-emerald-600" />
              ) : (
                <Link2 className="w-4 h-4" />
              )}
              <span>{copiedLink ? copy.linkCopied : copy.copyLink}</span>
            </button>

            <button
              type="button"
              onClick={handleRefresh}
              disabled={isRefreshing}
              className="inline-flex items-center justify-center gap-2 rounded-xl border border-stone-300 bg-white px-4 py-2.5 text-sm font-medium text-stone-800 hover:bg-stone-100 disabled:opacity-60 transition-colors"
            >
              <RefreshCw
                className={cn("w-4 h-4", isRefreshing && "animate-spin")}
              />
              <span>{copy.refresh}</span>
            </button>

            <button
              type="button"
              onClick={handleExportCsv}
              disabled={guests.length === 0}
              className="inline-flex items-center justify-center gap-2 rounded-xl bg-stone-950 px-5 py-2.5 text-sm font-medium text-white shadow-sm hover:bg-stone-800 disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
            >
              <Download className="w-4 h-4" />
              <span>{copy.downloadCsv}</span>
            </button>
          </div>
        </section>

        {isInitialLoading ? (
          <div className="flex flex-col items-center justify-center py-20 text-stone-500 gap-3">
            <Loader2 className="w-7 h-7 animate-spin text-stone-700" />
            <p className="text-sm">{copy.loading}</p>
          </div>
        ) : (
          <>
            {(statsQuery.isError || guestsQuery.isError) && (
              <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800 flex items-center justify-between gap-3">
                <span>{copy.partialError}</span>
                <button
                  type="button"
                  onClick={handleRefresh}
                  className="text-xs font-semibold underline shrink-0"
                >
                  {copy.retry}
                </button>
              </div>
            )}

            {/* 5 Summary KPI Cards */}
            <section
              aria-label={copy.kpiSectionLabel}
              className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3 sm:gap-4"
            >
              <div className="col-span-2 sm:col-span-1 rounded-2xl bg-stone-950 text-stone-50 p-5 shadow-sm flex flex-col justify-between">
                <div className="flex items-center justify-between text-stone-400">
                  <span className="text-xs font-medium uppercase tracking-wider">
                    {copy.kpiTotalGuests}
                  </span>
                  <Users className="w-4 h-4 text-stone-300" />
                </div>
                <div className="mt-4">
                  <div className="text-4xl font-serif tabular-nums tracking-tight">
                    {attendingGuests}
                  </div>
                  <p className="text-xs text-stone-400 mt-1">
                    {copy.kpiConfirmedResponses(attendingResponses)}
                  </p>
                </div>
              </div>

              <div className="rounded-2xl bg-white border border-stone-200/90 p-5 shadow-sm flex flex-col justify-between">
                <div className="flex items-center justify-between text-stone-500">
                  <span className="text-xs font-medium uppercase tracking-wider">
                    {copy.kpiAdults}
                  </span>
                  <UserCheck className="w-4 h-4 text-emerald-600" />
                </div>
                <div className="mt-4">
                  <div className="text-3xl font-serif text-stone-950 tabular-nums">
                    {attendingAdults}
                  </div>
                  <p className="text-xs text-stone-500 mt-1">
                    {copy.kpiFromAttending}
                  </p>
                </div>
              </div>

              <div className="rounded-2xl bg-white border border-stone-200/90 p-5 shadow-sm flex flex-col justify-between">
                <div className="flex items-center justify-between text-stone-500">
                  <span className="text-xs font-medium uppercase tracking-wider">
                    {copy.kpiChildren}
                  </span>
                  <Baby className="w-4 h-4 text-emerald-600" />
                </div>
                <div className="mt-4">
                  <div className="text-3xl font-serif text-stone-950 tabular-nums">
                    {attendingChildren}
                  </div>
                  <p className="text-xs text-stone-500 mt-1">
                    {copy.kpiFromAttending}
                  </p>
                </div>
              </div>

              <div className="rounded-2xl bg-white border border-stone-200/90 p-5 shadow-sm flex flex-col justify-between">
                <div className="flex items-center justify-between text-stone-500">
                  <span className="text-xs font-medium uppercase tracking-wider">
                    {copy.kpiNotAttending}
                  </span>
                  <XCircle className="w-4 h-4 text-red-500" />
                </div>
                <div className="mt-4">
                  <div className="text-3xl font-serif text-stone-950 tabular-nums">
                    {notAttendingCount}
                  </div>
                  <p className="text-xs text-stone-500 mt-1">
                    {copy.kpiDeclined}
                  </p>
                </div>
              </div>

              <div className="rounded-2xl bg-white border border-stone-200/90 p-5 shadow-sm flex flex-col justify-between">
                <div className="flex items-center justify-between text-stone-500">
                  <span className="text-xs font-medium uppercase tracking-wider">
                    {copy.kpiMaybe}
                  </span>
                  <HelpCircle className="w-4 h-4 text-amber-500" />
                </div>
                <div className="mt-4">
                  <div className="text-3xl font-serif text-stone-950 tabular-nums">
                    {maybeCount}
                  </div>
                  <p className="text-xs text-stone-500 mt-1">
                    {copy.kpiTotalResponses(totalResponses)}
                  </p>
                </div>
              </div>
            </section>

            {/* Search & Filters */}
            <section className="rounded-2xl bg-white border border-stone-200/90 shadow-sm overflow-hidden">
              <div className="p-4 sm:p-5 border-b border-stone-200/80 space-y-4">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div className="relative flex-1 max-w-md">
                    <Search className="w-4 h-4 text-stone-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                    <input
                      type="text"
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      placeholder={copy.searchPlaceholder}
                      aria-label={copy.searchAriaLabel}
                      className="w-full rounded-xl border border-stone-200 bg-stone-50/70 pl-10 pr-9 py-2.5 text-sm text-stone-900 placeholder:text-stone-400 focus:bg-white focus:border-stone-400 transition-colors"
                    />
                    {searchQuery && (
                      <button
                        type="button"
                        aria-label={copy.clearSearchAriaLabel}
                        onClick={() => setSearchQuery("")}
                        className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-stone-400 hover:text-stone-700"
                      >
                        <X className="w-4 h-4" />
                      </button>
                    )}
                  </div>

                  <div className="text-xs text-stone-500 tabular-nums shrink-0">
                    {copy.shownPrefix}{" "}
                    <span className="font-semibold text-stone-900">
                      {filteredGuests.length}
                    </span>{" "}
                    {copy.shownOf}{" "}
                    <span className="font-semibold text-stone-900">
                      {guests.length}
                    </span>
                    {pagination?.total > guests.length && (
                      <span className="ml-1 text-amber-700">
                        {copy.totalInDb(pagination.total)}
                      </span>
                    )}
                  </div>
                </div>

                <div
                  role="tablist"
                  aria-label={copy.filterAriaLabel}
                  className="flex items-center gap-2 overflow-x-auto pb-0.5"
                >
                  {FILTER_IDS.map((filterId) => {
                    const isActive = activeFilter === filterId;
                    const count = filterCounts[filterId] ?? 0;
                    return (
                      <button
                        key={filterId}
                        type="button"
                        role="tab"
                        aria-selected={isActive}
                        onClick={() => setActiveFilter(filterId)}
                        className={cn(
                          "inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-medium transition-colors whitespace-nowrap border",
                          isActive
                            ? "bg-stone-950 text-white border-stone-950"
                            : "bg-stone-50 text-stone-700 border-stone-200 hover:bg-stone-100",
                        )}
                      >
                        <span>{copy.filters[filterId]}</span>
                        <span
                          className={cn(
                            "rounded-full px-1.5 py-0.5 text-[11px] leading-none tabular-nums",
                            isActive
                              ? "bg-white/20 text-white"
                              : "bg-stone-200/80 text-stone-600",
                          )}
                        >
                          {count}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Guest List */}
              {filteredGuests.length === 0 ? (
                <div className="py-16 px-6 text-center space-y-2">
                  <p className="text-base font-medium text-stone-800">
                    {guests.length === 0
                      ? copy.emptyNoResponsesTitle
                      : copy.emptyFilteredTitle}
                  </p>
                  <p className="text-sm text-stone-500">
                    {guests.length === 0
                      ? copy.emptyNoResponsesBody
                      : copy.emptyFilteredBody}
                  </p>
                </div>
              ) : (
                <ul className="divide-y divide-stone-200/80">
                  {filteredGuests.map((guest) => {
                    const name =
                      guest.guest_name || guest.name || copy.guestFallbackName;
                    const status =
                      guest.attendance_status || guest.attendance || "MAYBE";
                    const isPrivate = guest.is_public === false;
                    const isNotAttending = status === "NOT_ATTENDING";
                    const adults = isNotAttending
                      ? 0
                      : Number(guest.adults_count ?? 1);
                    const children = isNotAttending
                      ? 0
                      : Number(guest.children_count ?? 0);

                    return (
                      <li
                        key={guest.id}
                        className="p-4 sm:p-5 hover:bg-stone-50/70 transition-colors"
                      >
                        <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
                          <div className="flex items-start gap-3.5 min-w-0 flex-1">
                            <div className="w-10 h-10 rounded-full bg-stone-900 text-stone-50 flex items-center justify-center text-sm font-serif shrink-0">
                              {name[0]?.toUpperCase() || "?"}
                            </div>

                            <div className="min-w-0 flex-1 space-y-2">
                              <div className="flex flex-wrap items-center gap-2">
                                <h2 className="text-base font-semibold text-stone-950 break-words">
                                  {name}
                                </h2>
                                <StatusBadge
                                  status={status}
                                  statusLabels={copy.statusLabels}
                                />
                                {isPrivate && (
                                  <span className="inline-flex items-center gap-1 rounded-full border border-stone-300 bg-stone-100 px-2.5 py-0.5 text-xs font-medium text-stone-700 whitespace-nowrap">
                                    <Lock className="w-3 h-3 shrink-0" />
                                    {copy.privateBadge}
                                  </span>
                                )}
                              </div>

                              <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-stone-600 tabular-nums">
                                <span>
                                  {copy.adultsLabel}:{" "}
                                  <strong className="font-semibold text-stone-900">
                                    {adults}
                                  </strong>
                                </span>
                                <span>
                                  {copy.childrenLabel}:{" "}
                                  <strong className="font-semibold text-stone-900">
                                    {children}
                                  </strong>
                                </span>
                                {status === "ATTENDING" && (
                                  <span className="text-emerald-700 font-medium">
                                    {copy.totalLabel}: {adults + children}
                                  </span>
                                )}
                              </div>

                              {guest.message && (
                                <p className="text-sm text-stone-700 leading-relaxed whitespace-pre-wrap break-words bg-stone-50 rounded-xl border border-stone-200/70 px-3.5 py-2.5">
                                  {guest.message}
                                </p>
                              )}
                            </div>
                          </div>

                          <div className="flex items-center gap-1.5 text-xs text-stone-400 tabular-nums shrink-0 sm:pt-1 pl-[54px] sm:pl-0">
                            <Clock className="w-3.5 h-3.5 shrink-0" />
                            <time dateTime={guest.created_at}>
                              {formatGuestTimestamp(guest.created_at, "display")}
                            </time>
                          </div>
                        </div>
                      </li>
                    );
                  })}
                </ul>
              )}
            </section>
          </>
        )}
      </main>
    </div>
  );
}
