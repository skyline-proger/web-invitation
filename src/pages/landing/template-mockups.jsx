import { Link } from "react-router-dom";
import {
  ArrowUpRight,
  Calendar,
  CheckCircle2,
  Clock,
  Download,
  Heart,
  MapPin,
  Sparkles,
  Users,
  XCircle,
} from "lucide-react";
import {
  AtelierCorner,
  AtelierOyuDivider,
  BotanicalSprig,
} from "./ornaments";

/**
 * Miniature tactile mockup of the `kazakh-royal` invitation template.
 */
export function KazakhRoyalPreview({ compact = false }) {
  return (
    <div
      className={`relative overflow-hidden rounded-[26px] border border-[#C8A45D]/55 bg-[#FAF5EB] text-[#0F3D34] shadow-[0_22px_50px_rgba(14,58,48,0.18)] select-none ${
        compact ? "p-3.5" : "p-4 sm:p-5"
      }`}
      style={{
        backgroundImage:
          "linear-gradient(180deg, rgba(250,245,235,0.8) 0%, rgba(243,233,215,0.72) 55%, rgba(250,245,235,0.94) 100%), url('/templates/kazakh-royal/silk-ivory.webp')",
        backgroundSize: "cover",
        backgroundPosition: "center",
      }}
    >
      <div className="pointer-events-none absolute inset-2 rounded-[20px] border border-[#B88C3F]/30" />
      <AtelierCorner
        position="tl"
        className="pointer-events-none absolute top-2.5 left-2.5 w-6 h-6"
      />
      <AtelierCorner
        position="tr"
        className="pointer-events-none absolute top-2.5 right-2.5 w-6 h-6"
      />
      <AtelierCorner
        position="bl"
        className="pointer-events-none absolute bottom-2.5 left-2.5 w-6 h-6"
      />
      <AtelierCorner
        position="br"
        className="pointer-events-none absolute bottom-2.5 right-2.5 w-6 h-6"
      />

      <div className="relative z-10 flex flex-col items-center text-center py-2">
        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-[#0F3D34]/10 border border-[#B88C3F]/40 text-[9px] font-semibold uppercase tracking-[0.22em] text-[#0F3D34]">
          <Sparkles className="w-2.5 h-2.5 text-[#B88C3F]" />
          Қыз ұзату
        </span>

        {/* Emerald Arched Medallion */}
        <div
          className={`mt-3 rounded-t-[80px] rounded-b-2xl bg-gradient-to-b from-[#0F3D34] to-[#0A2922] border border-[#D8B772]/60 shadow-inner flex flex-col items-center justify-center ${
            compact ? "w-24 py-3.5" : "w-32 py-5"
          }`}
        >
          <div className="w-12 h-12 rounded-full border border-[#D8B772]/80 flex items-center justify-center bg-[#0F3D34]">
            <span className="font-royal text-2xl font-semibold text-[#F4DDA0]">
              Ә
            </span>
          </div>
          <span className="mt-1.5 text-[8px] uppercase tracking-[0.22em] text-[#E5C989]/85">
            12 · 09 · 2026
          </span>
        </div>

        <p
          className={`mt-3 font-royal font-semibold text-[#0F3D34] leading-tight ${
            compact ? "text-2xl" : "text-3xl"
          }`}
        >
          Әмина
        </p>

        <AtelierOyuDivider className="w-36 h-4 my-1.5" color="#B88C3F" />

        <p className="text-[10px] text-[#455650] max-w-[190px] leading-snug">
          Ақсарай мейрамханасы · Алматы
        </p>

        {!compact && (
          <div className="mt-3.5 grid grid-cols-4 gap-1.5 w-full max-w-[215px]">
            {[
              { v: "24", l: "күн" },
              { v: "08", l: "сағ" },
              { v: "35", l: "мин" },
              { v: "12", l: "сек" },
            ].map((unit) => (
              <div
                key={unit.l}
                className="rounded-lg bg-[#0F3D34] border border-[#D8B772]/40 py-1.5 text-center"
              >
                <span className="block font-royal text-sm font-semibold text-[#F0D594] leading-none tabular-nums">
                  {unit.v}
                </span>
                <span className="block text-[8px] text-[#FAF5EB]/70 mt-0.5">
                  {unit.l}
                </span>
              </div>
            ))}
          </div>
        )}

        <div className="mt-3.5 w-full max-w-[170px] py-1.5 rounded-full bg-[#0F3D34] text-[#FAF5EB] border border-[#D8B772]/50 text-[9px] uppercase tracking-[0.2em] font-semibold">
          Шақыруды ашу
        </div>
      </div>
    </div>
  );
}

/**
 * Miniature tactile mockup of the `classic-floral` invitation template.
 */
export function ClassicFloralPreview({ compact = false }) {
  return (
    <div
      className={`relative overflow-hidden rounded-[26px] border border-[#D9D5CE] bg-[#F7F5F1] text-[#171918] shadow-[0_22px_50px_rgba(23,25,24,0.12)] select-none ${
        compact ? "p-3.5" : "p-4 sm:p-5"
      }`}
      style={{
        backgroundImage:
          "linear-gradient(180deg, rgba(250,248,244,0.72) 0%, rgba(255,255,255,0.82) 55%, rgba(246,243,238,0.92) 100%), url('/images/landing_bg.webp')",
        backgroundSize: "cover",
        backgroundPosition: "center",
      }}
    >
      <div className="relative z-10 rounded-[18px] bg-white/75 backdrop-blur-md border border-black/10 px-3.5 py-4 flex flex-col items-center text-center">
        <div className="flex items-center gap-2 text-[9px] uppercase tracking-[0.2em] text-black/60 font-medium">
          <Calendar className="w-2.5 h-2.5" />
          <span>22 тамыз 2026</span>
          <span className="text-black/25">|</span>
          <Clock className="w-2.5 h-2.5" />
          <span>18:00</span>
        </div>

        <BotanicalSprig className="w-24 h-6 mt-2" color="#525652" />

        <div className="mt-1.5 font-serif text-[#111211] leading-[0.95] tracking-tight">
          <span className={`block uppercase ${compact ? "text-xl" : "text-2xl"}`}>
            Бауыржан
          </span>
          <span className="block text-sm italic font-light text-black/45 my-0.5">
            мен
          </span>
          <span className={`block uppercase ${compact ? "text-xl" : "text-2xl"}`}>
            Айзере
          </span>
        </div>

        <div className="w-10 h-px bg-black/20 my-2.5" />

        <p className="text-[10px] text-black/65 max-w-[185px] leading-snug">
          Салтанат сарайы · Атырау
        </p>

        {!compact && (
          <div className="mt-3 flex items-center gap-1.5 px-3 py-1 rounded-full bg-black/[0.04] border border-black/10 text-[9px] text-black/70">
            <Heart className="w-2.5 h-2.5 text-black/70" fill="currentColor" />
            <span>Той иелері: Ерлан &amp; Гүлмира</span>
          </div>
        )}

        <div className="mt-3.5 w-full max-w-[165px] py-1.5 rounded-full bg-[#111211] text-white text-[9px] uppercase tracking-[0.2em] font-semibold">
          Шақыруды ашу
        </div>
      </div>
    </div>
  );
}

/**
 * Miniature tactile mockup of the `minimal-editorial` invitation template.
 */
export function MinimalEditorialPreview({ compact = false }) {
  return (
    <div
      className={`relative overflow-hidden rounded-[26px] border border-[#C59B87]/60 bg-[#461B24] text-[#FDF7F2] shadow-[0_22px_50px_rgba(70,27,36,0.28)] select-none ${
        compact ? "p-3.5" : "p-4 sm:p-5"
      }`}
      style={{
        backgroundImage:
          "radial-gradient(ellipse at top, rgba(197,155,135,0.22), transparent 65%)",
      }}
    >
      <div className="border border-[#C59B87]/55 bg-[#38141C]/85 px-3.5 py-4 flex flex-col justify-between">
        <div className="flex items-center justify-between border-b border-[#C59B87]/35 pb-2 text-[8.5px] uppercase tracking-[0.22em] text-[#E4C5B6] font-semibold">
          <span>Сүндет той</span>
          <span className="tabular-nums">10 · 10 · 2026</span>
        </div>

        <div className="py-3 text-center space-y-2">
          <span className="inline-flex border border-[#C59B87]/65 px-2.5 py-0.5 font-serif italic text-[10px] tracking-[0.22em] text-[#F4DFD3]">
            Ә
          </span>
          <p
            className={`font-serif text-[#FDF7F2] tracking-tight leading-none ${
              compact ? "text-2xl" : "text-3xl"
            }`}
          >
            Әлихан
          </p>
          <p className="text-[10px] text-[#E8D4C9]/85">
            Хан Шатыр · Астана
          </p>
        </div>

        {!compact && (
          <div className="border-y border-[#C59B87]/35 py-2 my-1">
            <div className="grid grid-cols-4 divide-x divide-[#C59B87]/25 text-center">
              {[
                { v: "41", l: "күн" },
                { v: "11", l: "сағ" },
                { v: "20", l: "мин" },
                { v: "05", l: "сек" },
              ].map((u) => (
                <div key={u.l} className="px-0.5">
                  <span className="block font-serif text-xs text-[#FDF7F2] leading-none tabular-nums">
                    {u.v}
                  </span>
                  <span className="block text-[7.5px] uppercase text-[#D8B5A5] mt-0.5">
                    {u.l}
                  </span>
                </div>
              ))}
            </div>
          </div>
        )}

        <div className="mt-3 py-1.5 px-3 bg-[#FDF7F2] text-[#461B24] text-[9px] uppercase tracking-[0.2em] font-semibold flex items-center justify-between">
          <span>Шақыруды ашу</span>
          <ArrowUpRight className="w-3 h-3" />
        </div>
      </div>
    </div>
  );
}

/**
 * Dispatcher rendering the appropriate miniature preview by template ID.
 */
export function TemplatePreviewCard({ templateId, compact = false }) {
  if (templateId === "kazakh-royal") {
    return <KazakhRoyalPreview compact={compact} />;
  }
  if (templateId === "minimal-editorial") {
    return <MinimalEditorialPreview compact={compact} />;
  }
  return <ClassicFloralPreview compact={compact} />;
}

/**
 * High-craft interactive visual preview of the Host Statistics Dashboard (`/demo/stats`).
 */
export function StatsDashboardPreview({ copy }) {
  return (
    <Link
      to="/demo/stats"
      className="group block rounded-[28px] bg-[#FFFDF9] border border-[#DFD5C3] p-5 sm:p-6 shadow-[0_24px_60px_rgba(14,58,48,0.09)] hover:border-[#B88C3F] hover:shadow-[0_28px_70px_rgba(14,58,48,0.14)] transition-all duration-300"
    >
      {/* Top Bar */}
      <div className="flex flex-wrap items-center justify-between gap-2 pb-4 border-b border-[#EFE7D8]">
        <div>
          <span className="inline-flex items-center gap-1.5 text-[10px] uppercase tracking-[0.22em] text-[#8A6A2C] font-semibold">
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
            {copy.previewBadge}
          </span>
          <h3 className="mt-1 font-royal text-2xl font-semibold text-[#17211E]">
            {copy.previewTitle}
          </h3>
          <p className="text-xs text-[#646D69]">{copy.previewSub}</p>
        </div>

        <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-[#0E3A30] text-[#FAF5EC] text-[11px] font-semibold group-hover:bg-[#145244] transition-colors">
          <Download className="w-3.5 h-3.5 text-[#E5C989]" />
          {copy.exportPill}
        </span>
      </div>

      {/* KPI Row */}
      <div className="grid grid-cols-3 gap-2 sm:gap-2.5 my-4">
        <div className="rounded-2xl bg-[#0E3A30] text-[#FAF5EC] p-2.5 sm:p-3.5 min-w-0">
          <div className="flex items-center justify-between gap-1 text-[#E5C989]">
            <Users className="w-3.5 h-3.5 shrink-0" />
            <span className="text-[9px] sm:text-[10px] uppercase tracking-normal sm:tracking-wider opacity-80 truncate">
              {copy.kpiBadge}
            </span>
          </div>
          <p className="mt-2 font-royal text-2xl sm:text-3xl font-semibold leading-none tabular-nums">
            16
          </p>
          <p className="mt-1 text-[10px] text-[#FAF5EC]/75 truncate">
            {copy.kpiTotal}
          </p>
        </div>

        <div className="rounded-2xl bg-[#F6F0E4] border border-[#E7DCC7] p-2.5 sm:p-3.5 min-w-0">
          <p className="text-[10px] uppercase tracking-wider text-[#7A6A4B] font-semibold truncate">
            {copy.kpiAdults}
          </p>
          <p className="mt-2 font-royal text-2xl sm:text-3xl font-semibold text-[#17211E] leading-none tabular-nums">
            12
          </p>
          <p className="mt-1 text-[10px] text-emerald-700 font-medium">
            +75%
          </p>
        </div>

        <div className="rounded-2xl bg-[#F6F0E4] border border-[#E7DCC7] p-2.5 sm:p-3.5 min-w-0">
          <p className="text-[10px] uppercase tracking-wider text-[#7A6A4B] font-semibold truncate">
            {copy.kpiChildren}
          </p>
          <p className="mt-2 font-royal text-2xl sm:text-3xl font-semibold text-[#17211E] leading-none tabular-nums">
            4
          </p>
          <p className="mt-1 text-[10px] text-[#7A6A4B] font-medium">
            +25%
          </p>
        </div>
      </div>

      {/* Sample Live Guest Rows */}
      <div className="space-y-2">
        {copy.sampleGuests.map((guest) => (
          <div
            key={guest.name}
            className="flex items-center justify-between gap-2 rounded-xl bg-[#FAF6EE] border border-[#EDE4D3] px-3.5 py-2.5"
          >
            <div className="min-w-0">
              <p className="text-xs sm:text-sm font-semibold text-[#1B2420] truncate">
                {guest.name}
              </p>
              <p className="text-[11px] text-[#6B7470] truncate">{guest.meta}</p>
            </div>
            <span
              className={`shrink-0 inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[10px] font-semibold border ${
                guest.attending
                  ? "bg-emerald-50 text-emerald-800 border-emerald-200"
                  : "bg-rose-50 text-rose-700 border-rose-200"
              }`}
            >
              {guest.attending ? (
                <CheckCircle2 className="w-3 h-3" />
              ) : (
                <XCircle className="w-3 h-3" />
              )}
              {guest.status}
            </span>
          </div>
        ))}
      </div>

      <div className="mt-4 pt-3 border-t border-[#EFE7D8] flex items-center justify-between text-xs font-semibold text-[#0E3A30]">
        <span className="inline-flex items-center gap-1.5 text-[#5D6662] font-normal">
          <MapPin className="w-3.5 h-3.5 text-[#B88C3F]" />
          Салтанат сарайы · Атырау
        </span>
        <span className="inline-flex items-center gap-1 group-hover:translate-x-0.5 transition-transform">
          /demo/stats
          <ArrowUpRight className="w-3.5 h-3.5" />
        </span>
      </div>
    </Link>
  );
}
