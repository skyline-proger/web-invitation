import { useEffect, useMemo, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  AlertTriangle,
  ArrowDown,
  ArrowLeft,
  ArrowUp,
  Calendar,
  Check,
  Copy,
  ExternalLink,
  Eye,
  KeyRound,
  Link2,
  Loader2,
  MapPin,
  MessageSquareText,
  Music,
  Plus,
  RefreshCw,
  Save,
  ShieldAlert,
  Sparkles,
  Trash2,
  Wand2,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { isDemoUid } from "@/templates/registry";
import {
  createAdminInvitationApi,
  deleteAdminInvitationApi,
  fetchAdminInvitation,
  replaceAdminAgendaApi,
  rotateAdminStatsTokenApi,
  updateAdminInvitationApi,
} from "../api";
import {
  EVENT_TYPE_OPTIONS,
  TEMPLATE_OPTIONS,
  getAdminCopy,
} from "../lib/i18n";
import {
  RESERVED_ADMIN_SLUGS,
  buildHandoverMessage,
  buildStarterAgenda,
  buildStarterCopy,
  createEmptyInvitationForm,
  extractMapEmbedUrl,
  formStateToApiPayload,
  generateInvitationSlug,
  invitationToFormState,
  isPairEventType,
} from "../lib/slugify";

const UID_FORMAT_PATTERN = /^[a-z0-9-]+$/;

function FieldLabel({ htmlFor, children, hint }) {
  return (
    <div className="space-y-0.5">
      <label
        htmlFor={htmlFor}
        className="block text-xs font-semibold uppercase tracking-wider text-stone-700"
      >
        {children}
      </label>
      {hint && <p className="text-xs text-stone-500">{hint}</p>}
    </div>
  );
}

const INPUT_CLASS =
  "w-full rounded-xl border border-stone-300 bg-white px-3.5 py-2.5 text-sm text-stone-900 placeholder:text-stone-400 focus:border-[#0E3A30] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#0E3A30]/15 disabled:bg-stone-100 disabled:text-stone-500";

export default function InvitationWizard({
  uid: initialUid,
  lang,
  onBack,
  onSavedUid,
  onDeleted,
}) {
  const copy = getAdminCopy(lang);
  const queryClient = useQueryClient();

  const [savedUid, setSavedUid] = useState(initialUid || null);
  const isEditMode = Boolean(savedUid);

  const [form, setForm] = useState(() => createEmptyInvitationForm());
  const [uidTouched, setUidTouched] = useState(Boolean(initialUid));
  const [activeLocaleTab, setActiveLocaleTab] = useState("kz");
  const [activeSection, setActiveSection] = useState("basics");
  const [agendaDirty, setAgendaDirty] = useState(false);
  const [formDirty, setFormDirty] = useState(false);
  const [iframeNotice, setIframeNotice] = useState(false);
  const [statusBanner, setStatusBanner] = useState(null);
  const [errorBanner, setErrorBanner] = useState("");
  const [copiedKey, setCopiedKey] = useState("");
  const [previewVersion, setPreviewVersion] = useState(1);
  const [confirmRotate, setConfirmRotate] = useState(false);
  const [confirmHardDelete, setConfirmHardDelete] = useState(false);
  const [hardDeleteInput, setHardDeleteInput] = useState("");

  const detailQuery = useQuery({
    queryKey: ["admin", "invitation", savedUid],
    queryFn: () => fetchAdminInvitation(savedUid),
    enabled: Boolean(savedUid),
    staleTime: 0,
  });

  // Hydrate form when loading an existing invitation
  useEffect(() => {
    if (detailQuery.data) {
      setForm(invitationToFormState(detailQuery.data));
      setUidTouched(true);
      setAgendaDirty(false);
      setFormDirty(false);
    }
  }, [detailQuery.data]);

  const statsToken = detailQuery.data?.stats_token || "";
  const isPair = isPairEventType(form.event_type);
  const isDemo = isDemoUid(savedUid);

  const origin =
    typeof window !== "undefined" ? window.location.origin : "https://myshaqyru.kz";
  const guestUrl = savedUid ? `${origin}/${savedUid}` : "";
  const hostStatsUrl =
    savedUid && statsToken
      ? `${origin}/${savedUid}/stats?key=${encodeURIComponent(statsToken)}`
      : "";
  const previewSrc = savedUid
    ? `/${savedUid}?preview=1&v=${previewVersion}`
    : "";

  const uidValidationError = useMemo(() => {
    if (isEditMode) return "";
    const trimmed = (form.uid || "").trim();
    if (!trimmed) return "";
    if (!UID_FORMAT_PATTERN.test(trimmed)) {
      return copy.uidHint;
    }
    if (RESERVED_ADMIN_SLUGS.has(trimmed)) {
      return `"${trimmed}" — reserved system path`;
    }
    return "";
  }, [form.uid, isEditMode, copy.uidHint]);

  function updateField(field, value) {
    setForm((prev) => {
      const next = { ...prev, [field]: value };
      if (
        !isEditMode &&
        !uidTouched &&
        (field === "event_type" || field === "event_date")
      ) {
        const suggested = generateInvitationSlug({
          groomName: next.locales.kz.groom_name || next.locales.ru.groom_name,
          brideName: next.locales.kz.bride_name || next.locales.ru.bride_name,
          title: next.locales.kz.title || next.locales.ru.title,
          eventType: next.event_type,
          eventDate: next.event_date,
        });
        if (suggested) next.uid = suggested;
      }
      return next;
    });
    setFormDirty(true);
    setStatusBanner(null);
  }

  function updateLocaleField(localeKey, field, value) {
    setForm((prev) => {
      const nextLocales = {
        ...prev.locales,
        [localeKey]: {
          ...prev.locales[localeKey],
          [field]: value,
        },
      };
      const next = { ...prev, locales: nextLocales };

      if (
        !isEditMode &&
        !uidTouched &&
        (field === "groom_name" || field === "bride_name" || field === "title")
      ) {
        const suggested = generateInvitationSlug({
          groomName: nextLocales.kz.groom_name || nextLocales.ru.groom_name,
          brideName: nextLocales.kz.bride_name || nextLocales.ru.bride_name,
          title: nextLocales.kz.title || nextLocales.ru.title,
          eventType: next.event_type,
          eventDate: next.event_date,
        });
        if (suggested) {
          next.uid = suggested;
        }
      }

      return next;
    });
    setFormDirty(true);
    setStatusBanner(null);
  }

  function handleAutoSlug() {
    const suggested = generateInvitationSlug({
      groomName: form.locales.kz.groom_name || form.locales.ru.groom_name,
      brideName: form.locales.kz.bride_name || form.locales.ru.bride_name,
      title: form.locales.kz.title || form.locales.ru.title,
      eventType: form.event_type,
      eventDate: form.event_date,
    });
    if (suggested) {
      setForm((prev) => ({ ...prev, uid: suggested }));
      setUidTouched(true);
      setFormDirty(true);
    }
  }

  function handleAutoFillCopy() {
    const starter = buildStarterCopy({
      eventType: form.event_type,
      groomName: form.locales.kz.groom_name || form.locales.ru.groom_name,
      brideName: form.locales.kz.bride_name || form.locales.ru.bride_name,
    });

    setForm((prev) => ({
      ...prev,
      locales: {
        kz: {
          ...prev.locales.kz,
          title: prev.locales.kz.title || starter.kz.title,
          description: prev.locales.kz.description || starter.kz.description,
        },
        ru: {
          ...prev.locales.ru,
          title: prev.locales.ru.title || starter.ru.title,
          description: prev.locales.ru.description || starter.ru.description,
        },
      },
    }));
    setFormDirty(true);
  }

  function handleMapsEmbedChange(raw) {
    const { url, extractedFromIframe } = extractMapEmbedUrl(raw);
    setIframeNotice(extractedFromIframe);
    updateField("maps_embed", url);
  }

  // Agenda editing helpers
  function updateAgendaItem(index, field, value) {
    setForm((prev) => {
      const nextAgenda = prev.agenda.map((item, idx) => {
        if (idx !== index) return item;
        const updated = { ...item, [field]: value };
        if (field === "start_time" || field === "end_time") {
          const s = (updated.start_time || "").trim();
          const e = (updated.end_time || "").trim();
          updated.time_label = s && e ? `${s} - ${e}` : s;
        }
        return updated;
      });
      return { ...prev, agenda: nextAgenda };
    });
    setAgendaDirty(true);
    setFormDirty(true);
    setStatusBanner(null);
  }

  function addAgendaItem() {
    setForm((prev) => ({
      ...prev,
      agenda: [
        ...prev.agenda,
        {
          start_time: "",
          end_time: "",
          time_label: "",
          title_kz: "",
          title_ru: "",
          description_kz: "",
          description_ru: "",
          location: "",
          address: "",
        },
      ],
    }));
    setAgendaDirty(true);
    setFormDirty(true);
  }

  function removeAgendaItem(index) {
    setForm((prev) => ({
      ...prev,
      agenda: prev.agenda.filter((_, idx) => idx !== index),
    }));
    setAgendaDirty(true);
    setFormDirty(true);
  }

  function moveAgendaItem(index, direction) {
    setForm((prev) => {
      const target = index + direction;
      if (target < 0 || target >= prev.agenda.length) return prev;
      const copyArr = [...prev.agenda];
      const [moved] = copyArr.splice(index, 1);
      copyArr.splice(target, 0, moved);
      return { ...prev, agenda: copyArr };
    });
    setAgendaDirty(true);
    setFormDirty(true);
  }

  function loadStarterAgenda() {
    setForm((prev) => ({
      ...prev,
      agenda: buildStarterAgenda(prev.event_type),
    }));
    setAgendaDirty(true);
    setFormDirty(true);
  }

  async function copyText(key, value) {
    if (!value) return;
    try {
      await navigator.clipboard.writeText(value);
      setCopiedKey(key);
      setTimeout(() => setCopiedKey((curr) => (curr === key ? "" : curr)), 2000);
    } catch {
      // Clipboard may be unavailable in restricted contexts
    }
  }

  const saveMutation = useMutation({
    mutationFn: async ({ forceActive } = {}) => {
      const payload = formStateToApiPayload({
        ...form,
        ...(forceActive !== undefined ? { is_active: forceActive } : {}),
      });

      if (!isEditMode) {
        return createAdminInvitationApi(payload);
      }

      const patch = {
        event_type: payload.event_type,
        template_id: payload.template_id,
        is_active: payload.is_active,
        event_date: payload.event_date,
        content: payload.content,
      };
      let updated = await updateAdminInvitationApi(savedUid, patch);
      if (agendaDirty) {
        const agendaResult = await replaceAdminAgendaApi(
          savedUid,
          payload.agenda,
        );
        updated = { ...updated, agenda: agendaResult.agenda };
      }
      return updated;
    },
    onSuccess: (saved) => {
      setErrorBanner("");
      const wasCreate = !isEditMode;
      setSavedUid(saved.uid);
      setForm(invitationToFormState(saved));
      setAgendaDirty(false);
      setFormDirty(false);
      setPreviewVersion((v) => v + 1);
      setStatusBanner(wasCreate ? copy.createdBanner : copy.savedBanner);
      queryClient.setQueryData(["admin", "invitation", saved.uid], saved);
      queryClient.invalidateQueries({ queryKey: ["admin", "invitations"] });
      onSavedUid?.(saved.uid);
    },
    onError: (error) => {
      setStatusBanner(null);
      setErrorBanner(error?.message || "Failed to save invitation");
    },
  });

  const rotateMutation = useMutation({
    mutationFn: () => rotateAdminStatsTokenApi(savedUid),
    onSuccess: (rotated) => {
      setConfirmRotate(false);
      setErrorBanner("");
      setStatusBanner(copy.rotateSuccess);
      queryClient.setQueryData(["admin", "invitation", savedUid], (prev) =>
        prev ? { ...prev, stats_token: rotated.stats_token } : prev,
      );
      queryClient.invalidateQueries({ queryKey: ["admin", "invitations"] });
    },
    onError: (error) => {
      setErrorBanner(error?.message || "Failed to rotate token");
    },
  });

  const toggleActiveMutation = useMutation({
    mutationFn: (nextActive) =>
      nextActive
        ? updateAdminInvitationApi(savedUid, { is_active: true })
        : deleteAdminInvitationApi(savedUid, { hard: false }),
    onSuccess: (_, nextActive) => {
      setErrorBanner("");
      setForm((prev) => ({ ...prev, is_active: nextActive }));
      setPreviewVersion((v) => v + 1);
      setStatusBanner(copy.savedBanner);
      queryClient.invalidateQueries({
        queryKey: ["admin", "invitation", savedUid],
      });
      queryClient.invalidateQueries({ queryKey: ["admin", "invitations"] });
    },
    onError: (error) => {
      setErrorBanner(error?.message || "Failed to update status");
    },
  });

  const hardDeleteMutation = useMutation({
    mutationFn: () => deleteAdminInvitationApi(savedUid, { hard: true }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["admin", "invitations"] });
      onDeleted?.();
    },
    onError: (error) => {
      setErrorBanner(error?.message || "Failed to delete invitation");
    },
  });

  function handleSave(options = {}) {
    setErrorBanner("");
    const payload = formStateToApiPayload(form);
    if (!isEditMode && !payload.uid) {
      setErrorBanner("UID is required");
      setActiveSection("basics");
      return;
    }
    if (uidValidationError) {
      setErrorBanner(uidValidationError);
      setActiveSection("basics");
      return;
    }
    if (
      !payload.content.locales.kz.title &&
      !payload.content.locales.ru.title
    ) {
      setErrorBanner("Title is required in Kazakh or Russian");
      setActiveSection("content");
      return;
    }
    saveMutation.mutate(options);
  }

  if (isEditMode && detailQuery.isLoading && !detailQuery.data) {
    return (
      <div className="py-20 flex items-center justify-center text-stone-500">
        <Loader2 className="w-7 h-7 animate-spin" />
      </div>
    );
  }

  if (isEditMode && detailQuery.isError) {
    return (
      <div className="rounded-2xl border border-red-200 bg-white p-8 text-center space-y-4">
        <AlertTriangle className="w-8 h-8 text-red-500 mx-auto" />
        <p className="text-sm text-red-700">
          {detailQuery.error?.message || "Failed to load invitation"}
        </p>
        <button
          type="button"
          onClick={onBack}
          className="inline-flex items-center gap-2 rounded-xl border border-stone-300 px-4 py-2 text-sm font-medium text-stone-700 hover:bg-stone-50"
        >
          <ArrowLeft className="w-4 h-4" />
          {copy.backToList}
        </button>
      </div>
    );
  }

  const sectionTabs = [
    { id: "basics", label: copy.sectionBasics },
    { id: "content", label: copy.sectionContent },
    { id: "maps", label: copy.sectionMaps },
    {
      id: "agenda",
      label: `${copy.sectionAgenda} (${form.agenda.length})`,
    },
  ];

  const currentLocale = form.locales[activeLocaleTab];
  const kzHasTitle = Boolean(form.locales.kz.title?.trim());
  const ruHasTitle = Boolean(form.locales.ru.title?.trim());

  return (
    <div className="space-y-5">
      {/* Wizard Header */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={onBack}
            className="inline-flex items-center gap-1.5 rounded-xl border border-stone-300 bg-white px-3 py-2 text-xs font-semibold text-stone-700 hover:bg-stone-50 transition-colors"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            {copy.backToList}
          </button>
          <div>
            <h2 className="font-royal text-2xl sm:text-3xl font-semibold text-stone-900 leading-none">
              {isEditMode ? copy.editHeading : copy.createHeading}
            </h2>
            {savedUid && (
              <p className="mt-1 font-mono text-xs text-stone-500">
                /{savedUid}
              </p>
            )}
          </div>
        </div>

        <div className="flex items-center gap-2">
          {formDirty && (
            <span className="hidden sm:inline-flex items-center gap-1.5 rounded-full bg-amber-50 border border-amber-200 px-3 py-1 text-xs font-medium text-amber-800">
              <span className="w-1.5 h-1.5 rounded-full bg-amber-500" />
              {copy.unsavedHint}
            </span>
          )}
          {!isEditMode && (
            <button
              type="button"
              disabled={saveMutation.isPending}
              onClick={() => handleSave({ forceActive: false })}
              className="inline-flex items-center gap-1.5 rounded-xl border border-stone-300 bg-white px-3.5 py-2.5 text-xs font-semibold text-stone-800 hover:bg-stone-50 transition-colors disabled:opacity-50"
            >
              <Eye className="w-3.5 h-3.5" />
              {copy.saveDraft}
            </button>
          )}
          <button
            type="button"
            disabled={saveMutation.isPending}
            onClick={() => handleSave()}
            className="inline-flex items-center gap-2 rounded-xl bg-[#0E3A30] px-4 py-2.5 text-xs font-semibold text-white hover:bg-[#144D41] transition-colors shadow-sm disabled:opacity-50"
          >
            {saveMutation.isPending ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              <Save className="w-4 h-4" />
            )}
            {saveMutation.isPending
              ? copy.saving
              : isEditMode
                ? copy.saveChanges
                : copy.createSubmit}
          </button>
        </div>
      </div>

      {/* Feedback Banners */}
      {statusBanner && (
        <div className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-900 flex items-center gap-2">
          <Check className="w-4 h-4 text-emerald-600 shrink-0" />
          <span>{statusBanner}</span>
        </div>
      )}

      {errorBanner && (
        <div
          role="alert"
          className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800 flex items-center gap-2"
        >
          <AlertTriangle className="w-4 h-4 text-red-600 shrink-0" />
          <span>{errorBanner}</span>
        </div>
      )}

      {/* Split Workspace: Form Left + Delivery/Preview Right */}
      <div className="grid grid-cols-1 xl:grid-cols-[minmax(0,1fr)_410px] gap-6 items-start">
        {/* LEFT: 4-Section Editor */}
        <div className="space-y-4">
          {/* Section Nav Pills */}
          <div className="flex flex-wrap gap-1.5 rounded-2xl border border-stone-200/90 bg-white p-1.5 shadow-sm">
            {sectionTabs.map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveSection(tab.id)}
                className={cn(
                  "flex-1 min-w-[115px] rounded-xl px-3 py-2 text-xs font-semibold transition-colors",
                  activeSection === tab.id
                    ? "bg-[#0E3A30] text-white shadow-sm"
                    : "text-stone-600 hover:text-stone-950 hover:bg-stone-100",
                )}
              >
                {tab.label}
              </button>
            ))}
          </div>

          {/* SECTION 1: BASICS */}
          {activeSection === "basics" && (
            <section className="rounded-2xl border border-stone-200/90 bg-white p-5 sm:p-6 shadow-sm space-y-6">
              {/* Event Type Grid */}
              <div className="space-y-2.5">
                <FieldLabel>{copy.eventTypeLabel}</FieldLabel>
                <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-2">
                  {EVENT_TYPE_OPTIONS.map((evt) => {
                    const selected = form.event_type === evt.id;
                    return (
                      <button
                        key={evt.id}
                        type="button"
                        onClick={() => updateField("event_type", evt.id)}
                        className={cn(
                          "rounded-xl border px-3 py-2.5 text-left transition-all",
                          selected
                            ? "border-[#0E3A30] bg-[#0E3A30]/5 text-[#0E3A30] ring-1 ring-[#0E3A30]"
                            : "border-stone-200 bg-white text-stone-700 hover:border-stone-300 hover:bg-stone-50",
                        )}
                      >
                        <div className="text-xs font-semibold">
                          {lang === "ru" ? evt.ru : evt.kz}
                        </div>
                        <div className="text-[10px] text-stone-500 mt-0.5">
                          {evt.pair ? "2 names" : "1 celebrant"}
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Template Picker Cards */}
              <div className="space-y-2.5">
                <FieldLabel>{copy.templateLabel}</FieldLabel>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  {TEMPLATE_OPTIONS.map((tpl) => {
                    const selected = form.template_id === tpl.id;
                    return (
                      <button
                        key={tpl.id}
                        type="button"
                        onClick={() => updateField("template_id", tpl.id)}
                        className={cn(
                          "rounded-xl border p-3.5 text-left transition-all space-y-2.5",
                          selected
                            ? "border-[#0E3A30] bg-[#0E3A30]/5 ring-1 ring-[#0E3A30]"
                            : "border-stone-200 bg-white hover:border-stone-300",
                        )}
                      >
                        <div className="flex items-center justify-between">
                          <div className="flex items-center gap-1.5">
                            {tpl.swatches.map((hex) => (
                              <span
                                key={hex}
                                className="w-4 h-4 rounded-full border border-stone-300/80 shadow-inner"
                                style={{ backgroundColor: hex }}
                              />
                            ))}
                          </div>
                          {selected && (
                            <Check className="w-4 h-4 text-[#0E3A30]" />
                          )}
                        </div>
                        <div>
                          <div className="text-sm font-semibold text-stone-900">
                            {tpl.name}
                          </div>
                          <div className="text-[11px] text-stone-500">
                            {lang === "ru" ? tpl.ruSubtitle : tpl.kzSubtitle}
                          </div>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* UID + Date + Default Locale */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-1.5 sm:col-span-2">
                  <div className="flex items-center justify-between gap-2">
                    <FieldLabel
                      htmlFor="wizard-uid"
                      hint={isEditMode ? copy.uidLocked : copy.uidHint}
                    >
                      {copy.uidLabel}
                    </FieldLabel>
                    {!isEditMode && (
                      <button
                        type="button"
                        onClick={handleAutoSlug}
                        className="inline-flex items-center gap-1 rounded-lg border border-stone-300 bg-stone-50 px-2.5 py-1 text-[11px] font-semibold text-stone-700 hover:bg-stone-100 shrink-0"
                      >
                        <Wand2 className="w-3 h-3" />
                        {copy.uidAuto}
                      </button>
                    )}
                  </div>
                  <div className="flex items-center rounded-xl border border-stone-300 bg-white overflow-hidden focus-within:border-[#0E3A30] focus-within:ring-2 focus-within:ring-[#0E3A30]/15">
                    <span className="px-3 py-2.5 text-xs font-mono text-stone-400 bg-stone-50 border-r border-stone-200 select-none">
                      myshaqyru.kz/
                    </span>
                    <input
                      id="wizard-uid"
                      type="text"
                      value={form.uid}
                      disabled={isEditMode}
                      onChange={(e) => {
                        setUidTouched(true);
                        updateField(
                          "uid",
                          e.target.value.toLowerCase().replace(/\s+/g, "-"),
                        );
                      }}
                      placeholder="bauyrzhan-aizere-2026"
                      className="flex-1 px-3 py-2.5 text-sm font-mono text-stone-900 focus:outline-none disabled:bg-stone-100 disabled:text-stone-500"
                    />
                  </div>
                  {uidValidationError && (
                    <p className="text-xs text-red-600">{uidValidationError}</p>
                  )}
                </div>

                <div className="space-y-1.5">
                  <FieldLabel htmlFor="wizard-date">
                    {copy.eventDateLabel}
                  </FieldLabel>
                  <div className="relative">
                    <Calendar className="w-4 h-4 text-stone-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                    <input
                      id="wizard-date"
                      type="date"
                      value={form.event_date}
                      onChange={(e) => updateField("event_date", e.target.value)}
                      className={cn(INPUT_CLASS, "pl-9 tabular-nums")}
                    />
                  </div>
                </div>

                <div className="space-y-1.5">
                  <FieldLabel htmlFor="wizard-default-locale">
                    {copy.defaultLocaleLabel}
                  </FieldLabel>
                  <select
                    id="wizard-default-locale"
                    value={form.default_locale}
                    onChange={(e) =>
                      updateField("default_locale", e.target.value)
                    }
                    className={INPUT_CLASS}
                  >
                    <option value="kz">Қазақша (kz)</option>
                    <option value="ru">Русский (ru)</option>
                  </select>
                </div>
              </div>

              {/* Active Status Toggle */}
              <label className="flex items-start justify-between gap-4 rounded-xl border border-stone-200 bg-stone-50/70 p-4 cursor-pointer">
                <div className="space-y-0.5">
                  <div className="text-sm font-semibold text-stone-900">
                    {copy.activeToggleLabel}
                  </div>
                  <p className="text-xs text-stone-500">
                    {copy.activeToggleHint}
                  </p>
                </div>
                <input
                  type="checkbox"
                  checked={form.is_active}
                  onChange={(e) => updateField("is_active", e.target.checked)}
                  className="mt-1 h-5 w-5 rounded border-stone-300 text-[#0E3A30] focus:ring-[#0E3A30]"
                />
              </label>
            </section>
          )}

          {/* SECTION 2: BILINGUAL CONTENT (KZ / RU) */}
          {activeSection === "content" && (
            <section className="rounded-2xl border border-stone-200/90 bg-white p-5 sm:p-6 shadow-sm space-y-5">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="inline-flex rounded-xl border border-stone-200 bg-stone-100/80 p-1">
                  <button
                    type="button"
                    onClick={() => setActiveLocaleTab("kz")}
                    className={cn(
                      "inline-flex items-center gap-2 rounded-lg px-3.5 py-1.5 text-xs font-semibold transition-colors",
                      activeLocaleTab === "kz"
                        ? "bg-white text-[#0E3A30] shadow-sm"
                        : "text-stone-600 hover:text-stone-900",
                    )}
                  >
                    ҚАЗ (Kazakh)
                    <span
                      className={cn(
                        "w-1.5 h-1.5 rounded-full",
                        kzHasTitle ? "bg-emerald-500" : "bg-stone-300",
                      )}
                    />
                  </button>
                  <button
                    type="button"
                    onClick={() => setActiveLocaleTab("ru")}
                    className={cn(
                      "inline-flex items-center gap-2 rounded-lg px-3.5 py-1.5 text-xs font-semibold transition-colors",
                      activeLocaleTab === "ru"
                        ? "bg-white text-[#0E3A30] shadow-sm"
                        : "text-stone-600 hover:text-stone-900",
                    )}
                  >
                    РУС (Russian)
                    <span
                      className={cn(
                        "w-1.5 h-1.5 rounded-full",
                        ruHasTitle ? "bg-emerald-500" : "bg-stone-300",
                      )}
                    />
                  </button>
                </div>

                <button
                  type="button"
                  onClick={handleAutoFillCopy}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-[#B68D40]/45 bg-[#FAF5EB] px-3 py-1.5 text-xs font-semibold text-[#6F5220] hover:bg-[#F3E9D4] transition-colors"
                >
                  <Sparkles className="w-3.5 h-3.5" />
                  {copy.autoFillCopy}
                </button>
              </div>

              {/* Celebrant / Couple Names */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <FieldLabel htmlFor="loc-groom">
                    {isPair ? copy.groomLabel : copy.celebrantLabel}
                  </FieldLabel>
                  <input
                    id="loc-groom"
                    type="text"
                    value={currentLocale.groom_name}
                    onChange={(e) =>
                      updateLocaleField(
                        activeLocaleTab,
                        "groom_name",
                        e.target.value,
                      )
                    }
                    placeholder={isPair ? "Бауыржан" : "Әлихан"}
                    className={INPUT_CLASS}
                  />
                </div>

                {isPair && (
                  <div className="space-y-1.5">
                    <FieldLabel htmlFor="loc-bride">
                      {copy.brideLabel}
                    </FieldLabel>
                    <input
                      id="loc-bride"
                      type="text"
                      value={currentLocale.bride_name}
                      onChange={(e) =>
                        updateLocaleField(
                          activeLocaleTab,
                          "bride_name",
                          e.target.value,
                        )
                      }
                      placeholder="Айзере"
                      className={INPUT_CLASS}
                    />
                  </div>
                )}

                <div className="space-y-1.5">
                  <FieldLabel htmlFor="loc-parent-groom">
                    {isPair ? copy.parentGroomLabel : copy.hostsSoloLabel}
                  </FieldLabel>
                  <input
                    id="loc-parent-groom"
                    type="text"
                    value={currentLocale.parent_groom}
                    onChange={(e) =>
                      updateLocaleField(
                        activeLocaleTab,
                        "parent_groom",
                        e.target.value,
                      )
                    }
                    placeholder="Ерлан & Гүлмира"
                    className={INPUT_CLASS}
                  />
                </div>

                {isPair && (
                  <div className="space-y-1.5">
                    <FieldLabel htmlFor="loc-parent-bride">
                      {copy.parentBrideLabel}
                    </FieldLabel>
                    <input
                      id="loc-parent-bride"
                      type="text"
                      value={currentLocale.parent_bride}
                      onChange={(e) =>
                        updateLocaleField(
                          activeLocaleTab,
                          "parent_bride",
                          e.target.value,
                        )
                      }
                      placeholder="Нұрлан & Салтанат"
                      className={INPUT_CLASS}
                    />
                  </div>
                )}
              </div>

              {/* Title & Description */}
              <div className="space-y-4 pt-2 border-t border-stone-100">
                <div className="space-y-1.5">
                  <FieldLabel htmlFor="loc-title">
                    {copy.titleLabel} ({activeLocaleTab.toUpperCase()})
                  </FieldLabel>
                  <input
                    id="loc-title"
                    type="text"
                    value={currentLocale.title}
                    onChange={(e) =>
                      updateLocaleField(activeLocaleTab, "title", e.target.value)
                    }
                    placeholder={
                      activeLocaleTab === "kz"
                        ? "Бауыржан мен Айзеренің үйлену тойы"
                        : "Свадьба Бауыржана и Айзере"
                    }
                    className={INPUT_CLASS}
                  />
                </div>

                <div className="space-y-1.5">
                  <FieldLabel htmlFor="loc-desc">
                    {copy.descriptionLabel} ({activeLocaleTab.toUpperCase()})
                  </FieldLabel>
                  <textarea
                    id="loc-desc"
                    rows={4}
                    value={currentLocale.description}
                    onChange={(e) =>
                      updateLocaleField(
                        activeLocaleTab,
                        "description",
                        e.target.value,
                      )
                    }
                    className={cn(INPUT_CLASS, "resize-y")}
                  />
                </div>
              </div>

              {/* Venue & Time */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2 border-t border-stone-100">
                <div className="space-y-1.5">
                  <FieldLabel htmlFor="loc-venue-name">
                    {copy.venueNameLabel}
                  </FieldLabel>
                  <input
                    id="loc-venue-name"
                    type="text"
                    value={currentLocale.venue_name}
                    onChange={(e) =>
                      updateLocaleField(
                        activeLocaleTab,
                        "venue_name",
                        e.target.value,
                      )
                    }
                    placeholder="Салтанат сарайы"
                    className={INPUT_CLASS}
                  />
                </div>

                <div className="space-y-1.5">
                  <FieldLabel htmlFor="loc-time">{copy.timeLabel}</FieldLabel>
                  <input
                    id="loc-time"
                    type="text"
                    value={currentLocale.time_label}
                    onChange={(e) =>
                      updateLocaleField(
                        activeLocaleTab,
                        "time_label",
                        e.target.value,
                      )
                    }
                    placeholder="18:00 - 00:00"
                    className={cn(INPUT_CLASS, "tabular-nums")}
                  />
                </div>

                <div className="space-y-1.5 sm:col-span-2">
                  <FieldLabel htmlFor="loc-venue-address">
                    {copy.venueAddressLabel}
                  </FieldLabel>
                  <input
                    id="loc-venue-address"
                    type="text"
                    value={currentLocale.venue_address}
                    onChange={(e) =>
                      updateLocaleField(
                        activeLocaleTab,
                        "venue_address",
                        e.target.value,
                      )
                    }
                    placeholder="Әбілқайыр хан даңғылы 79, Атырау"
                    className={INPUT_CLASS}
                  />
                </div>
              </div>
            </section>
          )}

          {/* SECTION 3: MAPS & MEDIA */}
          {activeSection === "maps" && (
            <section className="rounded-2xl border border-stone-200/90 bg-white p-5 sm:p-6 shadow-sm space-y-5">
              <div className="space-y-4">
                <div className="flex items-center gap-2 text-sm font-semibold text-stone-900">
                  <MapPin className="w-4 h-4 text-[#0E3A30]" />
                  <span>2GIS & Google Maps</span>
                </div>

                <div className="space-y-1.5">
                  <FieldLabel htmlFor="maps-url">{copy.mapsUrlLabel}</FieldLabel>
                  <input
                    id="maps-url"
                    type="url"
                    value={form.maps_url}
                    onChange={(e) => updateField("maps_url", e.target.value)}
                    placeholder="https://2gis.kz/almaty/firm/..."
                    className={INPUT_CLASS}
                  />
                </div>

                <div className="space-y-1.5">
                  <FieldLabel
                    htmlFor="maps-embed"
                    hint={copy.mapsEmbedHint}
                  >
                    {copy.mapsEmbedLabel}
                  </FieldLabel>
                  <textarea
                    id="maps-embed"
                    rows={3}
                    value={form.maps_embed}
                    onChange={(e) => handleMapsEmbedChange(e.target.value)}
                    placeholder="https://www.google.com/maps/embed?pb=...  or  <iframe src='...'></iframe>"
                    className={cn(INPUT_CLASS, "font-mono text-xs resize-y")}
                  />
                  {iframeNotice && (
                    <p className="inline-flex items-center gap-1.5 text-xs font-medium text-emerald-700">
                      <Check className="w-3.5 h-3.5" />
                      {copy.iframeExtracted}
                    </p>
                  )}
                </div>
              </div>

              <div className="space-y-4 pt-4 border-t border-stone-100">
                <div className="flex items-center gap-2 text-sm font-semibold text-stone-900">
                  <Music className="w-4 h-4 text-[#0E3A30]" />
                  <span>Media & Audio</span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="space-y-1.5">
                    <FieldLabel htmlFor="media-hero">
                      {copy.heroImageLabel}
                    </FieldLabel>
                    <input
                      id="media-hero"
                      type="text"
                      value={form.hero_image}
                      onChange={(e) => updateField("hero_image", e.target.value)}
                      placeholder="https://... or /images/..."
                      className={INPUT_CLASS}
                    />
                  </div>

                  <div className="space-y-1.5">
                    <FieldLabel htmlFor="media-secondary">
                      {copy.secondaryPhotoLabel}
                    </FieldLabel>
                    <input
                      id="media-secondary"
                      type="text"
                      value={form.secondary_photo}
                      onChange={(e) =>
                        updateField("secondary_photo", e.target.value)
                      }
                      placeholder="https://..."
                      className={INPUT_CLASS}
                    />
                  </div>

                  <div className="space-y-1.5 sm:col-span-2">
                    <FieldLabel htmlFor="media-og">
                      {copy.ogImageLabel}
                    </FieldLabel>
                    <input
                      id="media-og"
                      type="text"
                      value={form.og_image}
                      onChange={(e) => updateField("og_image", e.target.value)}
                      placeholder="https://... (defaults to brand card)"
                      className={INPUT_CLASS}
                    />
                  </div>

                  <div className="space-y-1.5">
                    <FieldLabel htmlFor="media-audio-src">
                      {copy.audioSrcLabel}
                    </FieldLabel>
                    <input
                      id="media-audio-src"
                      type="text"
                      value={form.audio_src}
                      onChange={(e) => updateField("audio_src", e.target.value)}
                      placeholder="https://.../track.mp3"
                      className={INPUT_CLASS}
                    />
                  </div>

                  <div className="space-y-1.5">
                    <FieldLabel htmlFor="media-audio-title">
                      {copy.audioTitleLabel}
                    </FieldLabel>
                    <input
                      id="media-audio-title"
                      type="text"
                      value={form.audio_title}
                      onChange={(e) =>
                        updateField("audio_title", e.target.value)
                      }
                      placeholder="Wedding Song"
                      className={INPUT_CLASS}
                    />
                  </div>
                </div>
              </div>
            </section>
          )}

          {/* SECTION 4: AGENDA EDITOR */}
          {activeSection === "agenda" && (
            <section className="rounded-2xl border border-stone-200/90 bg-white p-5 sm:p-6 shadow-sm space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h3 className="text-sm font-semibold text-stone-900">
                  {copy.agendaTitle}
                </h3>
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={loadStarterAgenda}
                    className="inline-flex items-center gap-1.5 rounded-xl border border-[#B68D40]/45 bg-[#FAF5EB] px-3 py-1.5 text-xs font-semibold text-[#6F5220] hover:bg-[#F3E9D4]"
                  >
                    <Sparkles className="w-3.5 h-3.5" />
                    {copy.loadStarterAgenda}
                  </button>
                  <button
                    type="button"
                    onClick={addAgendaItem}
                    className="inline-flex items-center gap-1.5 rounded-xl bg-[#0E3A30] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#144D41]"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    {copy.addAgendaItem}
                  </button>
                </div>
              </div>

              {form.agenda.length === 0 ? (
                <div className="rounded-xl border border-dashed border-stone-300 bg-stone-50/70 p-8 text-center space-y-3">
                  <p className="text-sm text-stone-600">{copy.agendaEmpty}</p>
                  <button
                    type="button"
                    onClick={loadStarterAgenda}
                    className="inline-flex items-center gap-1.5 rounded-xl border border-stone-300 bg-white px-3.5 py-2 text-xs font-semibold text-stone-800 hover:bg-stone-50"
                  >
                    <Sparkles className="w-3.5 h-3.5 text-[#B68D40]" />
                    {copy.loadStarterAgenda}
                  </button>
                </div>
              ) : (
                <div className="space-y-3">
                  {form.agenda.map((item, idx) => (
                    <div
                      key={idx}
                      className="rounded-xl border border-stone-200 bg-stone-50/50 p-4 space-y-3"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="inline-flex items-center gap-1.5 text-xs font-bold text-[#0E3A30] tabular-nums">
                          #{String(idx + 1).padStart(2, "0")}
                          {item.time_label ? ` · ${item.time_label}` : ""}
                        </span>
                        <div className="flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => moveAgendaItem(idx, -1)}
                            disabled={idx === 0}
                            aria-label="Move up"
                            className="p-1.5 rounded-lg border border-stone-200 bg-white text-stone-600 hover:bg-stone-100 disabled:opacity-40"
                          >
                            <ArrowUp className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => moveAgendaItem(idx, 1)}
                            disabled={idx === form.agenda.length - 1}
                            aria-label="Move down"
                            className="p-1.5 rounded-lg border border-stone-200 bg-white text-stone-600 hover:bg-stone-100 disabled:opacity-40"
                          >
                            <ArrowDown className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => removeAgendaItem(idx)}
                            aria-label="Remove item"
                            className="p-1.5 rounded-lg border border-red-200 bg-white text-red-600 hover:bg-red-50"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>

                      <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                        <div>
                          <label className="block text-[11px] font-medium text-stone-600 mb-1">
                            {copy.startTime}
                          </label>
                          <input
                            type="text"
                            value={item.start_time}
                            onChange={(e) =>
                              updateAgendaItem(idx, "start_time", e.target.value)
                            }
                            placeholder="18:00"
                            className={cn(INPUT_CLASS, "py-2 text-xs tabular-nums")}
                          />
                        </div>
                        <div>
                          <label className="block text-[11px] font-medium text-stone-600 mb-1">
                            {copy.endTime}
                          </label>
                          <input
                            type="text"
                            value={item.end_time}
                            onChange={(e) =>
                              updateAgendaItem(idx, "end_time", e.target.value)
                            }
                            placeholder="19:00"
                            className={cn(INPUT_CLASS, "py-2 text-xs tabular-nums")}
                          />
                        </div>
                        <div className="col-span-2 sm:col-span-1">
                          <label className="block text-[11px] font-medium text-stone-600 mb-1">
                            {copy.customTimeLabel}
                          </label>
                          <input
                            type="text"
                            value={item.time_label}
                            onChange={(e) =>
                              updateAgendaItem(idx, "time_label", e.target.value)
                            }
                            placeholder="18:00 - 19:00"
                            className={cn(INPUT_CLASS, "py-2 text-xs tabular-nums")}
                          />
                        </div>
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        <div>
                          <label className="block text-[11px] font-medium text-stone-600 mb-1">
                            {copy.agendaItemTitleKz}
                          </label>
                          <input
                            type="text"
                            value={item.title_kz}
                            onChange={(e) =>
                              updateAgendaItem(idx, "title_kz", e.target.value)
                            }
                            placeholder="Қонақтарды қарсы алу"
                            className={cn(INPUT_CLASS, "py-2 text-xs")}
                          />
                        </div>
                        <div>
                          <label className="block text-[11px] font-medium text-stone-600 mb-1">
                            {copy.agendaItemTitleRu}
                          </label>
                          <input
                            type="text"
                            value={item.title_ru}
                            onChange={(e) =>
                              updateAgendaItem(idx, "title_ru", e.target.value)
                            }
                            placeholder="Сбор гостей"
                            className={cn(INPUT_CLASS, "py-2 text-xs")}
                          />
                        </div>
                        <div>
                          <label className="block text-[11px] font-medium text-stone-600 mb-1">
                            {copy.agendaItemDescKz}
                          </label>
                          <input
                            type="text"
                            value={item.description_kz}
                            onChange={(e) =>
                              updateAgendaItem(
                                idx,
                                "description_kz",
                                e.target.value,
                              )
                            }
                            className={cn(INPUT_CLASS, "py-2 text-xs")}
                          />
                        </div>
                        <div>
                          <label className="block text-[11px] font-medium text-stone-600 mb-1">
                            {copy.agendaItemDescRu}
                          </label>
                          <input
                            type="text"
                            value={item.description_ru}
                            onChange={(e) =>
                              updateAgendaItem(
                                idx,
                                "description_ru",
                                e.target.value,
                              )
                            }
                            className={cn(INPUT_CLASS, "py-2 text-xs")}
                          />
                        </div>
                      </div>

                      <div>
                        <label className="block text-[11px] font-medium text-stone-600 mb-1">
                          {copy.agendaLocation}
                        </label>
                        <input
                          type="text"
                          value={item.location}
                          onChange={(e) =>
                            updateAgendaItem(idx, "location", e.target.value)
                          }
                          className={cn(INPUT_CLASS, "py-2 text-xs")}
                        />
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </section>
          )}
        </div>

        {/* RIGHT: Sticky Delivery Hub & Live Mobile Preview */}
        <aside className="space-y-4 xl:sticky xl:top-20">
          {/* Client Delivery Links Card */}
          {isEditMode && (
            <div className="rounded-2xl border border-stone-200/90 bg-white p-5 shadow-sm space-y-4">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <Link2 className="w-4 h-4 text-[#0E3A30]" />
                  <h3 className="text-sm font-semibold text-stone-900">
                    {copy.deliveryCardTitle}
                  </h3>
                </div>
                <span
                  className={cn(
                    "rounded-full px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider",
                    form.is_active
                      ? "bg-emerald-50 text-emerald-700 border border-emerald-200"
                      : "bg-amber-50 text-amber-800 border border-amber-200",
                  )}
                >
                  {form.is_active ? copy.statusActive : copy.statusDraft}
                </span>
              </div>

              {/* Guest URL */}
              <div className="space-y-1.5">
                <div className="text-[11px] font-semibold uppercase tracking-wider text-stone-500">
                  {copy.guestLinkLabel}
                </div>
                <div className="flex items-center gap-1.5">
                  <input
                    type="text"
                    readOnly
                    value={guestUrl}
                    className="flex-1 min-w-0 rounded-lg border border-stone-200 bg-stone-50 px-2.5 py-1.5 font-mono text-xs text-stone-700"
                  />
                  <button
                    type="button"
                    onClick={() => copyText("guest", guestUrl)}
                    className="inline-flex items-center gap-1 rounded-lg bg-[#0E3A30] px-2.5 py-1.5 text-xs font-semibold text-white hover:bg-[#144D41] shrink-0"
                  >
                    {copiedKey === "guest" ? (
                      <Check className="w-3.5 h-3.5" />
                    ) : (
                      <Copy className="w-3.5 h-3.5" />
                    )}
                    {copiedKey === "guest" ? copy.copied : copy.copyGuest}
                  </button>
                  <a
                    href={guestUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label={copy.open}
                    className="p-1.5 rounded-lg border border-stone-200 text-stone-600 hover:bg-stone-100"
                  >
                    <ExternalLink className="w-3.5 h-3.5" />
                  </a>
                </div>
              </div>

              {/* Host Stats Magic URL */}
              <div className="space-y-1.5">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[11px] font-semibold uppercase tracking-wider text-stone-500">
                    {copy.hostLinkLabel}
                  </span>
                  <button
                    type="button"
                    onClick={() => setConfirmRotate((prev) => !prev)}
                    className="inline-flex items-center gap-1 text-[11px] font-semibold text-amber-700 hover:text-amber-900"
                  >
                    <KeyRound className="w-3 h-3" />
                    {copy.rotateToken}
                  </button>
                </div>

                <div className="flex items-center gap-1.5">
                  <input
                    type="text"
                    readOnly
                    value={hostStatsUrl}
                    className="flex-1 min-w-0 rounded-lg border border-stone-200 bg-stone-50 px-2.5 py-1.5 font-mono text-xs text-stone-700"
                  />
                  <button
                    type="button"
                    onClick={() => copyText("host", hostStatsUrl)}
                    className="inline-flex items-center gap-1 rounded-lg border border-stone-300 bg-white px-2.5 py-1.5 text-xs font-semibold text-stone-800 hover:bg-stone-50 shrink-0"
                  >
                    {copiedKey === "host" ? (
                      <Check className="w-3.5 h-3.5 text-emerald-600" />
                    ) : (
                      <Copy className="w-3.5 h-3.5" />
                    )}
                    {copiedKey === "host" ? copy.copied : copy.copyHost}
                  </button>
                  <a
                    href={hostStatsUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label={copy.open}
                    className="p-1.5 rounded-lg border border-stone-200 text-stone-600 hover:bg-stone-100"
                  >
                    <ExternalLink className="w-3.5 h-3.5" />
                  </a>
                </div>

                {confirmRotate && (
                  <div className="rounded-xl border border-amber-200 bg-amber-50 p-3 text-xs text-amber-900 space-y-2">
                    <p>{copy.rotateConfirm}</p>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        disabled={rotateMutation.isPending}
                        onClick={() => rotateMutation.mutate()}
                        className="rounded-lg bg-amber-700 px-3 py-1.5 font-semibold text-white hover:bg-amber-800 disabled:opacity-50"
                      >
                        {rotateMutation.isPending ? (
                          <Loader2 className="w-3.5 h-3.5 animate-spin" />
                        ) : (
                          copy.rotateToken
                        )}
                      </button>
                      <button
                        type="button"
                        onClick={() => setConfirmRotate(false)}
                        className="rounded-lg border border-amber-300 bg-white px-3 py-1.5 font-semibold text-amber-900"
                      >
                        {copy.cancel}
                      </button>
                    </div>
                  </div>
                )}
              </div>

              {/* 1-Click WhatsApp Handover Message */}
              <button
                type="button"
                onClick={() =>
                  copyText(
                    "handover",
                    buildHandoverMessage({
                      title:
                        lang === "ru"
                          ? form.locales.ru.title || form.locales.kz.title
                          : form.locales.kz.title || form.locales.ru.title,
                      guestUrl,
                      statsUrl: hostStatsUrl,
                      lang,
                    }),
                  )
                }
                className="w-full inline-flex items-center justify-center gap-2 rounded-xl border border-[#B68D40]/45 bg-[#FAF5EB] px-3.5 py-2.5 text-xs font-semibold text-[#6F5220] hover:bg-[#F3E9D4] transition-colors"
              >
                {copiedKey === "handover" ? (
                  <Check className="w-4 h-4 text-emerald-600" />
                ) : (
                  <MessageSquareText className="w-4 h-4" />
                )}
                {copiedKey === "handover" ? copy.copied : copy.copyHandover}
              </button>
            </div>
          )}

          {/* Live Mobile Preview Frame (supports active AND draft via ?preview=1) */}
          <div className="rounded-2xl border border-stone-200/90 bg-white p-4 shadow-sm space-y-3">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Eye className="w-4 h-4 text-[#0E3A30]" />
                <h3 className="text-sm font-semibold text-stone-900">
                  {copy.previewTitle}
                </h3>
                {isEditMode && (
                  <span
                    className={cn(
                      "rounded-full px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider",
                      form.is_active
                        ? "bg-emerald-50 text-emerald-700 border border-emerald-200"
                        : "bg-amber-50 text-amber-800 border border-amber-200",
                    )}
                  >
                    {form.is_active
                      ? copy.previewLiveBadge
                      : copy.previewDraftBadge}
                  </span>
                )}
              </div>

              {isEditMode && (
                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    onClick={() => setPreviewVersion((v) => v + 1)}
                    aria-label={copy.previewRefresh}
                    className="p-1.5 rounded-lg border border-stone-200 text-stone-600 hover:bg-stone-100"
                  >
                    <RefreshCw className="w-3.5 h-3.5" />
                  </button>
                  <a
                    href={previewSrc}
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label={copy.open}
                    className="p-1.5 rounded-lg border border-stone-200 text-stone-600 hover:bg-stone-100"
                  >
                    <ExternalLink className="w-3.5 h-3.5" />
                  </a>
                </div>
              )}
            </div>

            {isEditMode ? (
              <div className="mx-auto w-full max-w-[375px] rounded-[28px] border-[6px] border-stone-900 bg-stone-900 shadow-xl overflow-hidden">
                <div className="h-5 bg-stone-900 flex items-center justify-center">
                  <div className="w-16 h-1.5 rounded-full bg-stone-700" />
                </div>
                <iframe
                  key={`${savedUid}-${previewVersion}`}
                  title={`Mobile preview: ${savedUid}`}
                  src={previewSrc}
                  className="w-full h-[580px] bg-white"
                />
              </div>
            ) : (
              <div className="rounded-2xl border border-dashed border-stone-300 bg-stone-50/80 p-6 text-center space-y-3">
                <p className="font-royal text-2xl text-stone-800">
                  {form.locales.kz.title ||
                    form.locales.ru.title ||
                    "MyShaqyru.kz"}
                </p>
                <p className="text-xs text-stone-500 leading-relaxed">
                  {copy.previewUnsavedHint}
                </p>
                <button
                  type="button"
                  disabled={saveMutation.isPending}
                  onClick={() => handleSave({ forceActive: false })}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-stone-900 px-3.5 py-2 text-xs font-semibold text-white hover:bg-stone-800 disabled:opacity-50"
                >
                  <Eye className="w-3.5 h-3.5" />
                  {copy.saveDraft}
                </button>
              </div>
            )}
          </div>

          {/* Danger / Lifecycle Zone */}
          {isEditMode && (
            <div className="rounded-2xl border border-stone-200/90 bg-white p-4 shadow-sm space-y-3">
              <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-stone-600">
                <ShieldAlert className="w-4 h-4 text-stone-500" />
                <span>{copy.dangerZone}</span>
              </div>

              <button
                type="button"
                disabled={toggleActiveMutation.isPending}
                onClick={() => toggleActiveMutation.mutate(!form.is_active)}
                className={cn(
                  "w-full rounded-xl border px-3.5 py-2 text-xs font-semibold transition-colors disabled:opacity-50",
                  form.is_active
                    ? "border-amber-300 bg-amber-50 text-amber-900 hover:bg-amber-100"
                    : "border-emerald-300 bg-emerald-50 text-emerald-900 hover:bg-emerald-100",
                )}
              >
                {form.is_active ? copy.deactivateBtn : copy.activateBtn}
              </button>

              {isDemo ? (
                <p className="text-[11px] text-stone-500">
                  {copy.demoProtectedHint}
                </p>
              ) : !confirmHardDelete ? (
                <button
                  type="button"
                  onClick={() => {
                    setHardDeleteInput("");
                    setConfirmHardDelete(true);
                  }}
                  className="w-full rounded-xl border border-red-200 bg-white px-3.5 py-2 text-xs font-semibold text-red-700 hover:bg-red-50 transition-colors"
                >
                  {copy.hardDeleteBtn}
                </button>
              ) : (
                <div className="rounded-xl border border-red-200 bg-red-50/70 p-3 space-y-2.5">
                  <p className="text-xs text-red-900">
                    {copy.hardDeletePrompt}{" "}
                    <span className="font-mono font-bold">{savedUid}</span>
                  </p>
                  <input
                    type="text"
                    value={hardDeleteInput}
                    onChange={(e) => setHardDeleteInput(e.target.value)}
                    placeholder={savedUid}
                    className="w-full rounded-lg border border-red-300 bg-white px-3 py-1.5 font-mono text-xs text-stone-900"
                  />
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      disabled={
                        hardDeleteInput.trim() !== savedUid ||
                        hardDeleteMutation.isPending
                      }
                      onClick={() => hardDeleteMutation.mutate()}
                      className="rounded-lg bg-red-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-red-700 disabled:opacity-40"
                    >
                      {copy.hardDeleteConfirm}
                    </button>
                    <button
                      type="button"
                      onClick={() => setConfirmHardDelete(false)}
                      className="rounded-lg border border-stone-300 bg-white px-3 py-1.5 text-xs font-semibold text-stone-700"
                    >
                      {copy.cancel}
                    </button>
                  </div>
                </div>
              )}
            </div>
          )}
        </aside>
      </div>
    </div>
  );
}
