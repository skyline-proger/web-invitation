import { useMemo, useState } from "react";
import { Helmet } from "react-helmet-async";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  Calendar,
  Check,
  Copy,
  Edit3,
  ExternalLink,
  KeyRound,
  Loader2,
  LogOut,
  MapPin,
  Plus,
  RefreshCw,
  Search,
  Users,
} from "lucide-react";
import { cn } from "@/lib/utils";
import {
  fetchAdminInvitations,
  fetchAdminSession,
  logoutAdmin,
  updateAdminInvitationApi,
} from "../api";
import {
  EVENT_TYPE_OPTIONS,
  getAdminCopy,
  getEventTypeLabel,
  getStoredAdminLang,
  setStoredAdminLang,
} from "../lib/i18n";
import AdminLogin from "./admin-login";
import InvitationWizard from "./invitation-wizard";

const STATUS_FILTERS = ["all", "true", "false"];

export default function AdminStudioPage() {
  const queryClient = useQueryClient();
  const [lang, setLang] = useState(getStoredAdminLang);
  const copy = getAdminCopy(lang);

  // Active screen: directory list or wizard ("new" | existing uid)
  const [view, setView] = useState({ mode: "list", uid: null });

  // Directory filters
  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [eventFilter, setEventFilter] = useState("");
  const [copiedId, setCopiedId] = useState("");

  function handleLangChange(nextLang) {
    setLang(nextLang);
    setStoredAdminLang(nextLang);
  }

  const sessionQuery = useQuery({
    queryKey: ["admin", "session"],
    queryFn: fetchAdminSession,
    staleTime: 60_000,
    retry: false,
  });

  const isAuthenticated = Boolean(sessionQuery.data?.authenticated);
  const isConfigured = sessionQuery.data?.configured !== false;

  const invitationsQuery = useQuery({
    queryKey: [
      "admin",
      "invitations",
      {
        q: searchQuery.trim(),
        is_active: statusFilter === "all" ? undefined : statusFilter,
        event_type: eventFilter || undefined,
      },
    ],
    queryFn: () =>
      fetchAdminInvitations({
        q: searchQuery.trim() || undefined,
        is_active: statusFilter === "all" ? undefined : statusFilter,
        event_type: eventFilter || undefined,
        limit: 100,
      }),
    enabled: isAuthenticated && view.mode === "list",
    staleTime: 15_000,
  });

  const toggleStatusMutation = useMutation({
    mutationFn: ({ uid, isActive }) =>
      updateAdminInvitationApi(uid, { is_active: isActive }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["admin", "invitations"] });
    },
  });

  const logoutMutation = useMutation({
    mutationFn: logoutAdmin,
    onSuccess: () => {
      queryClient.setQueryData(["admin", "session"], {
        authenticated: false,
        configured: isConfigured,
      });
      queryClient.removeQueries({ queryKey: ["admin", "invitations"] });
      queryClient.removeQueries({ queryKey: ["admin", "invitation"] });
      setView({ mode: "list", uid: null });
    },
  });

  const invitations = useMemo(
    () => invitationsQuery.data?.data ?? [],
    [invitationsQuery.data],
  );

  const kpis = useMemo(() => {
    let active = 0;
    let draft = 0;
    let attendingGuests = 0;
    for (const item of invitations) {
      if (item.is_active) active += 1;
      else draft += 1;
      attendingGuests += Number(item.stats?.attending_guests ?? 0);
    }
    return {
      total: invitationsQuery.data?.pagination?.total ?? invitations.length,
      active,
      draft,
      attendingGuests,
    };
  }, [invitations, invitationsQuery.data?.pagination?.total]);

  async function copyLink(key, url) {
    try {
      await navigator.clipboard.writeText(url);
      setCopiedId(key);
      setTimeout(() => setCopiedId((prev) => (prev === key ? "" : prev)), 1800);
    } catch {
      // Ignore clipboard failures
    }
  }

  const origin =
    typeof window !== "undefined" ? window.location.origin : "https://myshaqyru.kz";

  const helmet = (
    <Helmet>
      <title>{copy.pageTitle}</title>
      <meta name="robots" content="noindex, nofollow, noarchive" />
      <meta name="googlebot" content="noindex, nofollow, noarchive" />
    </Helmet>
  );

  if (sessionQuery.isLoading) {
    return (
      <>
        {helmet}
        <div className="min-h-screen bg-[#F7F6F2] flex items-center justify-center text-stone-500">
          <Loader2 className="w-7 h-7 animate-spin" />
        </div>
      </>
    );
  }

  if (!isAuthenticated) {
    return (
      <>
        {helmet}
        <AdminLogin
          lang={lang}
          onLangChange={handleLangChange}
          configured={isConfigured}
          onAuthenticated={(session) => {
            queryClient.setQueryData(["admin", "session"], {
              authenticated: true,
              configured: true,
              expiresAt: session?.expiresAt,
            });
          }}
        />
      </>
    );
  }

  return (
    <>
      {helmet}
      <div className="min-h-screen bg-[#F7F6F2] text-stone-900 font-editorial">
        {/* Sticky Studio Header */}
        <header className="sticky top-0 z-30 border-b border-stone-200/80 bg-white/90 backdrop-blur-md">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-3">
            <button
              type="button"
              onClick={() => setView({ mode: "list", uid: null })}
              className="flex items-center gap-2.5 text-left"
            >
              <img
                src="/brand/logo-icon-emerald-card.png"
                alt="MyShaqyru.kz"
                className="w-8 h-8 rounded-lg object-cover shadow-sm"
              />
              <div>
                <div className="font-royal text-xl font-semibold text-[#0E3A30] leading-none">
                  MyShaqyru Studio
                </div>
                <div className="hidden sm:block text-[11px] text-stone-500 mt-0.5">
                  {copy.studioTitle}
                </div>
              </div>
            </button>

            <div className="flex items-center gap-2 sm:gap-3">
              {view.mode === "list" && (
                <button
                  type="button"
                  onClick={() => setView({ mode: "wizard", uid: null })}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-[#0E3A30] px-3.5 py-2 text-xs font-semibold text-white hover:bg-[#144D41] transition-colors shadow-sm"
                >
                  <Plus className="w-4 h-4" />
                  <span className="hidden sm:inline">{copy.newInvitation}</span>
                </button>
              )}

              <div
                role="group"
                aria-label="Language"
                className="inline-flex items-center rounded-lg border border-stone-300 bg-white p-0.5 text-[11px] font-semibold tracking-wider"
              >
                <button
                  type="button"
                  onClick={() => handleLangChange("kz")}
                  aria-pressed={lang === "kz"}
                  className={cn(
                    "rounded-md px-2 py-1 transition-colors",
                    lang === "kz"
                      ? "bg-[#0E3A30] text-white"
                      : "text-stone-600 hover:text-stone-950",
                  )}
                >
                  ҚАЗ
                </button>
                <button
                  type="button"
                  onClick={() => handleLangChange("ru")}
                  aria-pressed={lang === "ru"}
                  className={cn(
                    "rounded-md px-2 py-1 transition-colors",
                    lang === "ru"
                      ? "bg-[#0E3A30] text-white"
                      : "text-stone-600 hover:text-stone-950",
                  )}
                >
                  РУС
                </button>
              </div>

              <button
                type="button"
                onClick={() => logoutMutation.mutate()}
                disabled={logoutMutation.isPending}
                className="inline-flex items-center gap-1.5 rounded-xl border border-stone-300 bg-white px-3 py-2 text-xs font-semibold text-stone-700 hover:bg-stone-50 transition-colors"
              >
                <LogOut className="w-3.5 h-3.5" />
                <span className="hidden md:inline">{copy.logout}</span>
              </button>
            </div>
          </div>
        </header>

        <main className="max-w-7xl mx-auto px-4 sm:px-6 py-6 sm:py-8">
          {view.mode === "wizard" ? (
            <InvitationWizard
              key={view.uid || "new"}
              uid={view.uid}
              lang={lang}
              onBack={() => setView({ mode: "list", uid: null })}
              onSavedUid={(nextUid) =>
                setView({ mode: "wizard", uid: nextUid })
              }
              onDeleted={() => setView({ mode: "list", uid: null })}
            />
          ) : (
            <div className="space-y-6">
              {/* Hero Summary & KPI Strip */}
              <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
                <div>
                  <h1 className="font-royal text-3xl sm:text-4xl font-semibold text-stone-900">
                    {copy.studioTitle}
                  </h1>
                  <p className="text-sm text-stone-600 mt-1">
                    {copy.studioSubtitle}
                  </p>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                  <div className="rounded-xl border border-stone-200/90 bg-white px-3.5 py-2.5 shadow-sm">
                    <div className="text-[10px] font-semibold uppercase tracking-wider text-stone-500">
                      {copy.kpiTotal}
                    </div>
                    <div className="mt-0.5 text-xl font-bold text-stone-900 tabular-nums">
                      {kpis.total}
                    </div>
                  </div>
                  <div className="rounded-xl border border-emerald-200/80 bg-emerald-50/60 px-3.5 py-2.5">
                    <div className="text-[10px] font-semibold uppercase tracking-wider text-emerald-700">
                      {copy.kpiActive}
                    </div>
                    <div className="mt-0.5 text-xl font-bold text-emerald-900 tabular-nums">
                      {kpis.active}
                    </div>
                  </div>
                  <div className="rounded-xl border border-amber-200/80 bg-amber-50/60 px-3.5 py-2.5">
                    <div className="text-[10px] font-semibold uppercase tracking-wider text-amber-700">
                      {copy.kpiDraft}
                    </div>
                    <div className="mt-0.5 text-xl font-bold text-amber-900 tabular-nums">
                      {kpis.draft}
                    </div>
                  </div>
                  <div className="rounded-xl border border-stone-200/90 bg-white px-3.5 py-2.5 shadow-sm">
                    <div className="text-[10px] font-semibold uppercase tracking-wider text-stone-500">
                      {copy.kpiGuests}
                    </div>
                    <div className="mt-0.5 text-xl font-bold text-[#0E3A30] tabular-nums">
                      {kpis.attendingGuests}
                    </div>
                  </div>
                </div>
              </div>

              {/* Filter Toolbar */}
              <div className="rounded-2xl border border-stone-200/90 bg-white p-3.5 shadow-sm flex flex-col md:flex-row items-stretch md:items-center gap-3">
                <div className="relative flex-1">
                  <Search className="w-4 h-4 text-stone-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    type="search"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder={copy.searchPlaceholder}
                    className="w-full rounded-xl border border-stone-200 bg-stone-50/60 pl-10 pr-3.5 py-2 text-sm text-stone-900 placeholder:text-stone-400 focus:bg-white focus:border-[#0E3A30] focus:outline-none"
                  />
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <div className="inline-flex rounded-xl border border-stone-200 bg-stone-100/70 p-0.5 text-xs font-semibold">
                    {STATUS_FILTERS.map((st) => {
                      const label =
                        st === "all"
                          ? copy.filterAll
                          : st === "true"
                            ? copy.filterActive
                            : copy.filterInactive;
                      return (
                        <button
                          key={st}
                          type="button"
                          onClick={() => setStatusFilter(st)}
                          className={cn(
                            "rounded-lg px-3 py-1.5 transition-colors",
                            statusFilter === st
                              ? "bg-white text-stone-900 shadow-sm"
                              : "text-stone-600 hover:text-stone-900",
                          )}
                        >
                          {label}
                        </button>
                      );
                    })}
                  </div>

                  <select
                    aria-label={copy.eventTypeLabel}
                    value={eventFilter}
                    onChange={(e) => setEventFilter(e.target.value)}
                    className="rounded-xl border border-stone-200 bg-white px-3 py-2 text-xs font-semibold text-stone-700 focus:border-[#0E3A30] focus:outline-none"
                  >
                    <option value="">{copy.allEvents}</option>
                    {EVENT_TYPE_OPTIONS.map((evt) => (
                      <option key={evt.id} value={evt.id}>
                        {lang === "ru" ? evt.ru : evt.kz}
                      </option>
                    ))}
                  </select>

                  <button
                    type="button"
                    onClick={() => invitationsQuery.refetch()}
                    aria-label="Refresh list"
                    className="p-2 rounded-xl border border-stone-200 bg-white text-stone-600 hover:bg-stone-50"
                  >
                    <RefreshCw
                      className={cn(
                        "w-4 h-4",
                        invitationsQuery.isFetching && "animate-spin",
                      )}
                    />
                  </button>
                </div>
              </div>

              {/* Invitation Directory List */}
              {invitationsQuery.isLoading ? (
                <div className="py-16 flex items-center justify-center text-stone-500">
                  <Loader2 className="w-7 h-7 animate-spin" />
                </div>
              ) : invitations.length === 0 ? (
                <div className="rounded-2xl border border-dashed border-stone-300 bg-white p-12 text-center space-y-3">
                  <h2 className="font-royal text-2xl text-stone-800">
                    {copy.emptyTitle}
                  </h2>
                  <p className="text-sm text-stone-500 max-w-md mx-auto">
                    {copy.emptyDesc}
                  </p>
                  <button
                    type="button"
                    onClick={() => setView({ mode: "wizard", uid: null })}
                    className="inline-flex items-center gap-2 rounded-xl bg-[#0E3A30] px-4 py-2.5 text-xs font-semibold text-white hover:bg-[#144D41]"
                  >
                    <Plus className="w-4 h-4" />
                    {copy.newInvitation}
                  </button>
                </div>
              ) : (
                <div className="grid grid-cols-1 gap-3">
                  {invitations.map((inv) => {
                    const guestUrl = `${origin}/${inv.uid}`;
                    const hostUrl = `${origin}/${inv.uid}/stats?key=${encodeURIComponent(inv.stats_token || "")}`;
                    const displayTitle =
                      lang === "ru"
                        ? inv.title_ru || inv.title || inv.uid
                        : inv.title_kz || inv.title || inv.uid;

                    return (
                      <article
                        key={inv.id || inv.uid}
                        className="rounded-2xl border border-stone-200/90 bg-white p-4 sm:p-5 shadow-sm hover:border-stone-300 transition-colors"
                      >
                        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                          {/* Primary Info */}
                          <div className="space-y-2 min-w-0">
                            <div className="flex flex-wrap items-center gap-2">
                              <button
                                type="button"
                                onClick={() =>
                                  toggleStatusMutation.mutate({
                                    uid: inv.uid,
                                    isActive: !inv.is_active,
                                  })
                                }
                                title={
                                  inv.is_active
                                    ? copy.deactivateBtn
                                    : copy.activateBtn
                                }
                                className={cn(
                                  "inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[11px] font-semibold transition-colors",
                                  inv.is_active
                                    ? "border-emerald-200 bg-emerald-50 text-emerald-700 hover:bg-emerald-100"
                                    : "border-amber-200 bg-amber-50 text-amber-800 hover:bg-amber-100",
                                )}
                              >
                                <span
                                  className={cn(
                                    "w-1.5 h-1.5 rounded-full",
                                    inv.is_active
                                      ? "bg-emerald-500"
                                      : "bg-amber-500",
                                  )}
                                />
                                {inv.is_active
                                  ? copy.statusActive
                                  : copy.statusDraft}
                              </button>

                              <span className="rounded-full bg-stone-100 px-2.5 py-0.5 text-[11px] font-medium text-stone-700">
                                {getEventTypeLabel(inv.event_type, lang)}
                              </span>

                              <span className="rounded-full border border-stone-200 bg-white px-2.5 py-0.5 text-[11px] font-mono text-stone-600">
                                {inv.template_id}
                              </span>
                            </div>

                            <div>
                              <h2 className="font-royal text-2xl font-semibold text-stone-900 truncate">
                                {displayTitle}
                              </h2>
                              <div className="mt-1 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-stone-500">
                                <span className="font-mono text-stone-700">
                                  /{inv.uid}
                                </span>
                                {inv.event_date && (
                                  <span className="inline-flex items-center gap-1 tabular-nums">
                                    <Calendar className="w-3.5 h-3.5 text-stone-400" />
                                    {inv.event_date}
                                  </span>
                                )}
                                {inv.location && (
                                  <span className="inline-flex items-center gap-1 truncate max-w-[260px]">
                                    <MapPin className="w-3.5 h-3.5 text-stone-400 shrink-0" />
                                    {inv.location}
                                  </span>
                                )}
                                <span className="inline-flex items-center gap-1 font-medium text-[#0E3A30] tabular-nums">
                                  <Users className="w-3.5 h-3.5" />
                                  {inv.stats?.total_wishes ?? 0} {copy.responses} ·{" "}
                                  {inv.stats?.attending_guests ?? 0} {copy.guests}
                                </span>
                              </div>
                            </div>
                          </div>

                          {/* Quick Copy + Edit Actions */}
                          <div className="flex flex-wrap items-center gap-2 shrink-0">
                            <button
                              type="button"
                              onClick={() =>
                                copyLink(`guest-${inv.uid}`, guestUrl)
                              }
                              className="inline-flex items-center gap-1.5 rounded-xl border border-stone-200 bg-stone-50 px-3 py-2 text-xs font-semibold text-stone-700 hover:bg-stone-100 transition-colors"
                            >
                              {copiedId === `guest-${inv.uid}` ? (
                                <Check className="w-3.5 h-3.5 text-emerald-600" />
                              ) : (
                                <Copy className="w-3.5 h-3.5" />
                              )}
                              {copiedId === `guest-${inv.uid}`
                                ? copy.copied
                                : copy.copyGuest}
                            </button>

                            <button
                              type="button"
                              onClick={() =>
                                copyLink(`host-${inv.uid}`, hostUrl)
                              }
                              className="inline-flex items-center gap-1.5 rounded-xl border border-stone-200 bg-stone-50 px-3 py-2 text-xs font-semibold text-stone-700 hover:bg-stone-100 transition-colors"
                            >
                              {copiedId === `host-${inv.uid}` ? (
                                <Check className="w-3.5 h-3.5 text-emerald-600" />
                              ) : (
                                <KeyRound className="w-3.5 h-3.5" />
                              )}
                              {copiedId === `host-${inv.uid}`
                                ? copy.copied
                                : copy.copyHost}
                            </button>

                            <a
                              href={`/${inv.uid}?preview=1`}
                              target="_blank"
                              rel="noopener noreferrer"
                              aria-label={`${copy.open} ${inv.uid}`}
                              className="p-2 rounded-xl border border-stone-200 bg-white text-stone-600 hover:bg-stone-50"
                            >
                              <ExternalLink className="w-4 h-4" />
                            </a>

                            <button
                              type="button"
                              onClick={() =>
                                setView({ mode: "wizard", uid: inv.uid })
                              }
                              className="inline-flex items-center gap-1.5 rounded-xl bg-[#0E3A30] px-3.5 py-2 text-xs font-semibold text-white hover:bg-[#144D41] transition-colors shadow-sm"
                            >
                              <Edit3 className="w-3.5 h-3.5" />
                              {copy.edit}
                            </button>
                          </div>
                        </div>
                      </article>
                    );
                  })}
                </div>
              )}
            </div>
          )}
        </main>
      </div>
    </>
  );
}
