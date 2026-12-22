import { useCallback, useEffect, useRef, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Helmet } from "react-helmet-async";
import { motion } from "framer-motion";
import {
  ArrowDown,
  ArrowRight,
  ArrowUpRight,
  BarChart3,
  Check,
  Clock,
  FileSpreadsheet,
  MapPin,
  MessageCircle,
  Music,
  Sparkles,
  Timer,
  Users,
} from "lucide-react";
import {
  buildGeneralOrderUrl,
  buildTemplateOrderUrl,
} from "@/lib/whatsapp";
import {
  DEFAULT_LANDING_LANG,
  LANDING_COPY,
  SHOWCASE_TEMPLATES,
} from "./landing/i18n";
import {
  AtelierCorner,
  AtelierOyuDivider,
  OfferBraceHorizontal,
  OfferBraceVertical,
  ShanyraqCrest,
  TumarBorderStrip,
} from "./landing/ornaments";
import {
  StatsDashboardPreview,
  TemplatePreviewCard,
} from "./landing/template-mockups";

const FEATURE_ICONS = {
  music: Music,
  countdown: Timer,
  map: MapPin,
  guests: Users,
  wishes: Sparkles,
  excel: FileSpreadsheet,
};

function WhatsAppIcon({ className = "w-4 h-4" }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.9"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden="true"
    >
      <path d="M21 11.5a8.38 8.38 0 0 1-.9 3.8 8.5 8.5 0 0 1-7.6 4.7 8.38 8.38 0 0 1-3.8-.9L3 21l1.9-5.7a8.38 8.38 0 0 1-.9-3.8 8.5 8.5 0 0 1 4.7-7.6 8.38 8.38 0 0 1 3.8-.9h.5a8.48 8.48 0 0 1 8 8v.5z" />
    </svg>
  );
}

function LanguageToggle({ lang, onChange }) {
  return (
    <div
      role="group"
      aria-label="Language switch"
      className="inline-flex items-center rounded-full bg-[#EFE7D8] border border-[#D9CCB4] p-0.5 text-[11px] font-semibold tracking-wider shrink-0"
    >
      <button
        type="button"
        onClick={() => onChange("kz")}
        aria-pressed={lang === "kz"}
        className={`px-3 py-1 rounded-full transition-all duration-200 ${
          lang === "kz"
            ? "bg-[#0E3A30] text-[#FAF5EC] shadow-sm"
            : "text-[#58615D] hover:text-[#0E3A30]"
        }`}
      >
        ҚАЗ
      </button>
      <button
        type="button"
        onClick={() => onChange("ru")}
        aria-pressed={lang === "ru"}
        className={`px-3 py-1 rounded-full transition-all duration-200 ${
          lang === "ru"
            ? "bg-[#0E3A30] text-[#FAF5EC] shadow-sm"
            : "text-[#58615D] hover:text-[#0E3A30]"
        }`}
      >
        РУС
      </button>
    </div>
  );
}

const HERO_SLIDES = [
  {
    id: "kazakh-royal",
    demoPath: "/demo-uzatu",
    activePillClass:
      "bg-[#0E3A30] text-[#FAF5EC] border-[#0E3A30] shadow-sm",
    idlePillClass:
      "bg-[#FFFDF9] text-[#0E3A30] border-[#D4C5AA] hover:border-[#0E3A30]",
    desktopPillClass:
      "bg-[#0E3A30] text-[#FAF5EC] hover:bg-[#144E40]",
    arrowClass: "text-[#E5C989]",
  },
  {
    id: "classic-floral",
    demoPath: "/demo",
    activePillClass: "bg-[#1A1E1C] text-white border-[#1A1E1C] shadow-sm",
    idlePillClass:
      "bg-[#FFFDF9] text-[#1D2421] border-[#D4C5AA] hover:border-[#1A1E1C]",
    desktopPillClass:
      "bg-[#FFFDF9] border border-[#D4C5AA] text-[#1D2421] hover:border-[#0E3A30]",
    arrowClass: "text-current",
  },
  {
    id: "minimal-editorial",
    demoPath: "/demo-sundet",
    activePillClass:
      "bg-[#461B24] text-[#FDF7F2] border-[#461B24] shadow-sm",
    idlePillClass:
      "bg-[#FFFDF9] text-[#461B24] border-[#D4C5AA] hover:border-[#461B24]",
    desktopPillClass:
      "bg-[#461B24] text-[#FDF7F2] hover:bg-[#5E2531]",
    arrowClass: "text-[#D8B5A5]",
  },
];

function HeroTriptychShowcase({ hint, lang }) {
  const navigate = useNavigate();
  const trackRef = useRef(null);
  const slideRefs = useRef([]);
  const rafRef = useRef(null);
  const [activeSlide, setActiveSlide] = useState(0);
  const templateMeta = Object.fromEntries(
    SHOWCASE_TEMPLATES.map((t) => {
      const tCopy = t[lang] || t.kz;
      return [
        t.id,
        {
          displayName: tCopy.displayName,
          ariaLabel: `${tCopy.displayName} — ${tCopy.ctaDemo}`,
        },
      ];
    })
  );

  const syncActiveSlideFromScroll = useCallback(() => {
    const track = trackRef.current;
    if (!track) return;

    const trackCenter = track.scrollLeft + track.clientWidth / 2;
    let closestIndex = 0;
    let minDistance = Number.POSITIVE_INFINITY;

    slideRefs.current.forEach((el, index) => {
      if (!el) return;
      const slideCenter = el.offsetLeft + el.offsetWidth / 2;
      const distance = Math.abs(slideCenter - trackCenter);
      if (distance < minDistance) {
        minDistance = distance;
        closestIndex = index;
      }
    });

    setActiveSlide(closestIndex);
  }, []);

  const handleTrackScroll = useCallback(() => {
    if (rafRef.current !== null) return;
    rafRef.current = window.requestAnimationFrame(() => {
      rafRef.current = null;
      syncActiveSlideFromScroll();
    });
  }, [syncActiveSlideFromScroll]);

  useEffect(() => {
    return () => {
      if (rafRef.current !== null && typeof window !== "undefined") {
        window.cancelAnimationFrame(rafRef.current);
      }
    };
  }, []);

  const scrollToSlide = useCallback((index) => {
    const track = trackRef.current;
    const target = slideRefs.current[index];
    if (!track || !target) return;

    const targetLeft =
      target.offsetLeft - (track.clientWidth - target.offsetWidth) / 2;
    track.scrollTo({
      left: Math.max(0, targetLeft),
      behavior: "smooth",
    });
    setActiveSlide(index);
  }, []);

  const handleMobilePillClick = (index, demoPath) => {
    if (activeSlide === index) {
      navigate(demoPath);
    } else {
      scrollToSlide(index);
    }
  };

  return (
    <div className="relative w-full max-w-full md:max-w-[500px] pt-4 pb-6">
      {/* Soft gold backdrop aura */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-8 top-10 bottom-6 rounded-full bg-gradient-to-tr from-[#0E3A30]/12 via-[#D8B772]/20 to-[#461B24]/12 blur-2xl"
      />

      {/* Mobile Horizontal Scroll-Snap Carousel (< 768px) */}
      <div className="md:hidden relative -mx-4 w-[calc(100%+2rem)] sm:mx-0 sm:w-full">
        <div
          ref={trackRef}
          onScroll={handleTrackScroll}
          aria-label="Template designs carousel"
          className="flex items-center gap-3.5 overflow-x-auto snap-x snap-mandatory scroll-smooth no-scrollbar py-2 px-[calc(50%-122px)]"
        >
          {HERO_SLIDES.map((slide, index) => {
            const isActive = activeSlide === index;
            return (
              <Link
                key={slide.id}
                ref={(el) => {
                  slideRefs.current[index] = el;
                }}
                to={slide.demoPath}
                aria-label={templateMeta[slide.id].ariaLabel}
                className={`snap-center shrink-0 w-[244px] block transition-all duration-300 ${
                  isActive ? "scale-100 opacity-100" : "scale-[0.94] opacity-80"
                }`}
              >
                <TemplatePreviewCard templateId={slide.id} />
              </Link>
            );
          })}
        </div>

        {/* Subtle Pagination Dots */}
        <div
          className="mt-3 flex items-center justify-center gap-2"
          role="tablist"
          aria-label="Template slides"
        >
          {HERO_SLIDES.map((slide, index) => {
            const isActive = activeSlide === index;
            return (
              <button
                key={slide.id}
                type="button"
                role="tab"
                aria-selected={isActive}
                aria-label={templateMeta[slide.id].displayName}
                onClick={() => scrollToSlide(index)}
                className={`h-1.5 rounded-full transition-all duration-300 ${
                  isActive
                    ? "w-6 bg-[#0E3A30]"
                    : "w-1.5 bg-[#C8B99E] hover:bg-[#9A712B]"
                }`}
              />
            );
          })}
        </div>

        {/* Mobile Synced Pill Buttons */}
        <div className="mt-4 flex flex-wrap items-center justify-center gap-2 px-2">
          {HERO_SLIDES.map((slide, index) => {
            const isActive = activeSlide === index;
            return (
              <button
                key={slide.id}
                type="button"
                onClick={() => handleMobilePillClick(index, slide.demoPath)}
                aria-pressed={isActive}
                className={`inline-flex items-center gap-1 px-3 py-1.5 rounded-full border text-[11px] font-semibold transition-all duration-200 ${
                  isActive ? slide.activePillClass : slide.idlePillClass
                }`}
              >
                <span>{templateMeta[slide.id].displayName}</span>
                {isActive && (
                  <ArrowUpRight className={`w-3 h-3 ${slide.arrowClass}`} />
                )}
              </button>
            );
          })}
        </div>
      </div>

      {/* Desktop Fanned Triptych (>= 768px, unchanged) */}
      <div className="hidden md:flex relative items-center justify-center px-2">
        {/* Left Card: Classic Floral */}
        <Link
          to="/demo"
          aria-label={templateMeta["classic-floral"].ariaLabel}
          className="w-[185px] -mr-10 translate-y-6 -rotate-6 hover:-rotate-2 hover:-translate-y-1 hover:z-30 transition-all duration-300 z-10"
        >
          <TemplatePreviewCard templateId="classic-floral" compact />
        </Link>

        {/* Center Elevated Card: Kazakh Royal */}
        <Link
          to="/demo-uzatu"
          aria-label={templateMeta["kazakh-royal"].ariaLabel}
          className="relative z-20 w-[235px] hover:-translate-y-2 transition-transform duration-300"
        >
          <TemplatePreviewCard templateId="kazakh-royal" />
        </Link>

        {/* Right Card: Minimal Editorial */}
        <Link
          to="/demo-sundet"
          aria-label={templateMeta["minimal-editorial"].ariaLabel}
          className="w-[185px] -ml-10 translate-y-6 rotate-6 hover:rotate-2 hover:-translate-y-1 hover:z-30 transition-all duration-300 z-10"
        >
          <TemplatePreviewCard templateId="minimal-editorial" compact />
        </Link>
      </div>

      {/* Desktop Quick Demo Switcher Pills */}
      <div className="hidden md:flex mt-5 flex-wrap items-center justify-center gap-2">
        {HERO_SLIDES.map((slide) => (
          <Link
            key={slide.id}
            to={slide.demoPath}
            className={`inline-flex items-center gap-1 px-3 py-1.5 rounded-full text-[11px] font-semibold transition-colors ${slide.desktopPillClass}`}
          >
            <span>{templateMeta[slide.id].displayName}</span>
            <ArrowUpRight className={`w-3 h-3 ${slide.arrowClass}`} />
          </Link>
        ))}
      </div>

      <p className="mt-3 text-center text-[11px] text-[#756A56]">{hint}</p>
    </div>
  );
}

export default function ShowcaseLandingPage({
  initialLang = DEFAULT_LANDING_LANG,
}) {
  const [lang, setLang] = useState(initialLang === "ru" ? "ru" : "kz");
  const [selectedOccasion, setSelectedOccasion] = useState("");

  const copy = LANDING_COPY[lang] || LANDING_COPY.kz;
  const generalWhatsAppUrl = buildGeneralOrderUrl({
    occasion: selectedOccasion,
    lang,
  });

  return (
    <div className="min-h-screen w-full overflow-x-clip bg-[#FAF5EC] text-[#1A1E1C] font-editorial selection:bg-[#0E3A30] selection:text-[#FAF5EC]">
      <Helmet>
        <html lang={lang === "ru" ? "ru" : "kk"} />
        <title>{copy.metaTitle}</title>
        <meta name="description" content={copy.metaDescription} />
        <meta property="og:title" content={copy.metaTitle} />
        <meta property="og:description" content={copy.metaDescription} />
        <meta name="theme-color" content="#0E3A30" />
      </Helmet>

      {/* Subtle warm radial light wash */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 z-0 opacity-70"
        style={{
          backgroundImage:
            "radial-gradient(circle at 12% 8%, rgba(217,180,106,0.16), transparent 40%), radial-gradient(circle at 88% 18%, rgba(14,58,48,0.08), transparent 44%), radial-gradient(circle at 50% 82%, rgba(184,140,63,0.10), transparent 50%)",
        }}
      />

      {/* Sticky Atelier Header */}
      <header className="sticky top-0 z-40 w-full bg-[#FAF5EC]/88 backdrop-blur-md border-b border-[#E5DAC6]/80">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 h-16 sm:h-[72px] flex items-center justify-between gap-2">
          <a
            href="#top"
            className="flex items-center gap-2.5 min-w-0 group"
          >
            <ShanyraqCrest
              className="w-8 h-8 sm:w-9 sm:h-9 shrink-0 transition-transform duration-500 group-hover:rotate-45"
              color="#B88C3F"
            />
            <div className="min-w-0">
              <span className="block font-royal text-xl sm:text-2xl font-semibold tracking-tight text-[#0E3A30] leading-none truncate">
                MyShaqyru.kz
              </span>
              <span className="hidden sm:block text-[10px] uppercase tracking-[0.2em] text-[#7D6538] font-medium mt-0.5">
                {copy.brandTagline}
              </span>
            </div>
          </a>

          <nav
            aria-label="Primary navigation"
            className="hidden lg:flex items-center gap-7 text-xs font-semibold uppercase tracking-[0.16em] text-[#47524E]"
          >
            <a
              href="#templates"
              className="hover:text-[#0E3A30] transition-colors"
            >
              {copy.nav.templates}
            </a>
            <a
              href="#included"
              className="hover:text-[#0E3A30] transition-colors"
            >
              {copy.nav.included}
            </a>
            <a
              href="#stats"
              className="hover:text-[#0E3A30] transition-colors"
            >
              {copy.nav.stats}
            </a>
            <a href="#how" className="hover:text-[#0E3A30] transition-colors">
              {copy.nav.how}
            </a>
          </nav>

          <div className="flex items-center gap-2 sm:gap-3 shrink-0">
            <LanguageToggle lang={lang} onChange={setLang} />
            <a
              href={generalWhatsAppUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="hidden sm:inline-flex items-center gap-2 px-4 py-2 rounded-full bg-[#0E3A30] text-[#FAF5EC] text-xs font-semibold tracking-wide hover:bg-[#155244] transition-colors shadow-sm"
            >
              <WhatsAppIcon className="w-3.5 h-3.5 text-[#E5C989]" />
              <span>{copy.nav.orderCta}</span>
            </a>
          </div>
        </div>
      </header>

      <main id="top" className="relative z-10">
        {/* ==================== HERO SECTION ==================== */}
        <section className="relative pt-10 pb-16 sm:pt-16 sm:pb-24 lg:pt-20 lg:pb-28 overflow-x-clip">
          {/* Giant Faint Shanyraq Watermark */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -top-12 -right-24 sm:right-[-60px] w-[340px] h-[340px] sm:w-[480px] sm:h-[480px] opacity-[0.06]"
          >
            <ShanyraqCrest className="w-full h-full" color="#0E3A30" />
          </div>

          <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 lg:gap-10 items-center">
              {/* Left Column: Editorial Headline & Value Prop */}
              <motion.div
                initial={{ opacity: 0, y: 18 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.65, ease: "easeOut" }}
                className="lg:col-span-6 space-y-6 text-center lg:text-left"
              >
                <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-[#F2E9D8] border border-[#D8C5A0] text-[#7A5E29] text-[11px] font-semibold uppercase tracking-[0.2em]">
                  <Sparkles className="w-3.5 h-3.5 text-[#B88C3F] shrink-0" />
                  <span>{copy.hero.eyebrow}</span>
                </div>

                <h1 className="font-royal text-[42px] sm:text-6xl lg:text-[64px] font-semibold text-[#0E3A30] leading-[1.02] tracking-tight">
                  {copy.hero.titleStart}{" "}
                  <span className="italic font-medium text-[#9A712B]">
                    {copy.hero.titleHighlight}
                  </span>{" "}
                  {copy.hero.titleEnd}
                </h1>

                <p className="text-sm sm:text-base lg:text-[17px] text-[#4C5551] leading-relaxed max-w-xl mx-auto lg:mx-0">
                  {copy.hero.subtitle}
                </p>

                {/* Price & Turnaround Highlight Pill */}
                <div className="flex flex-wrap items-center justify-center lg:justify-start gap-2.5 sm:gap-3 pt-1">
                  <div className="inline-flex items-baseline gap-2 px-4 py-2 rounded-2xl bg-[#0E3A30] text-[#FAF5EC] shadow-md">
                    <span className="text-[11px] uppercase tracking-[0.16em] text-[#E5C989] font-semibold">
                      {copy.hero.pricePillLabel}
                    </span>
                    <span className="font-royal text-2xl font-bold text-white tabular-nums">
                      {copy.hero.priceValue}
                    </span>
                  </div>

                  <div className="inline-flex items-center gap-2 px-4 py-2.5 rounded-2xl bg-[#FFFDF8] border border-[#DFD2BA] text-xs sm:text-sm font-semibold text-[#2B3531]">
                    <Clock className="w-4 h-4 text-[#B88C3F] shrink-0" />
                    <span>{copy.hero.readyPill}</span>
                  </div>
                </div>

                {/* Primary Hero CTAs */}
                <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-center lg:justify-start gap-3 pt-2">
                  <a
                    href={generalWhatsAppUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center justify-center gap-2.5 px-7 py-4 rounded-full bg-[#0E3A30] text-[#FAF5EC] border border-[#C8A45D]/50 text-xs sm:text-sm font-semibold uppercase tracking-[0.16em] shadow-[0_14px_34px_rgba(14,58,48,0.24)] hover:bg-[#144E40] transition-all"
                  >
                    <WhatsAppIcon className="w-4 h-4 text-[#E5C989]" />
                    <span>{copy.hero.primaryCta}</span>
                  </a>

                  <a
                    href="#templates"
                    className="inline-flex items-center justify-center gap-2 px-6 py-4 rounded-full bg-[#FFFDF9] text-[#0E3A30] border border-[#D4C3A3] text-xs sm:text-sm font-semibold uppercase tracking-[0.16em] hover:border-[#0E3A30] hover:bg-[#F5EEE0] transition-all"
                  >
                    <span>{copy.hero.secondaryCta}</span>
                    <ArrowRight className="w-4 h-4" />
                  </a>
                </div>

                {/* Suitable Occasions Ribbon */}
                <div className="pt-4 border-t border-[#E6DBC8]">
                  <p className="text-[11px] uppercase tracking-[0.2em] text-[#7D6538] font-semibold mb-2.5">
                    {copy.hero.occasionsLabel}
                  </p>
                  <div className="flex flex-wrap items-center justify-center lg:justify-start gap-2">
                    {copy.hero.occasions.map((occasion) => (
                      <span
                        key={occasion}
                        className="px-3 py-1 rounded-full bg-[#F3ECE0] border border-[#E2D4BC] text-xs font-medium text-[#2E3834]"
                      >
                        {occasion}
                      </span>
                    ))}
                  </div>
                </div>
              </motion.div>

              {/* Right Column: Interactive Swipe Carousel (Mobile) / Fanned Triptych (Desktop) */}
              <motion.div
                initial={{ opacity: 0, y: 24 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.75, delay: 0.15, ease: "easeOut" }}
                className="lg:col-span-6 flex flex-col items-center w-full min-w-0"
              >
                <HeroTriptychShowcase hint={copy.hero.triptychHint} lang={lang} />
              </motion.div>
            </div>
          </div>
        </section>

        {/* ==================== 3 TEMPLATES SHOWCASE ==================== */}
        <section
          id="templates"
          className="relative py-16 sm:py-24 border-t border-[#E6DBC8] bg-[#F5EFE3]/75"
        >
          <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="max-w-2xl mx-auto text-center space-y-3 mb-12 sm:mb-16">
              <span className="inline-block text-[11px] uppercase tracking-[0.26em] text-[#8A6A2C] font-semibold">
                {copy.templates.eyebrow}
              </span>
              <h2 className="font-royal text-3xl sm:text-5xl font-semibold text-[#0E3A30] leading-tight">
                {copy.templates.title}
              </h2>
              <p className="text-sm sm:text-base text-[#525C58] leading-relaxed">
                {copy.templates.subtitle}
              </p>
              <div className="flex justify-center pt-2">
                <AtelierOyuDivider className="w-56 sm:w-64 h-6" color="#B88C3F" />
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 lg:gap-7">
              {SHOWCASE_TEMPLATES.map((template, index) => {
                const tCopy = template[lang] || template.kz;
                const orderHref = buildTemplateOrderUrl({
                  templateName: template.name,
                  styleLabel: tCopy.styleBadge,
                  lang,
                });

                return (
                  <motion.article
                    key={template.id}
                    initial={{ opacity: 0, y: 20 }}
                    whileInView={{ opacity: 1, y: 0 }}
                    viewport={{ once: true, margin: "-60px" }}
                    transition={{ duration: 0.55, delay: index * 0.08 }}
                    className={`group flex flex-col rounded-[30px] bg-[#FFFDF9] border p-5 sm:p-6 transition-all duration-300 ${
                      template.featured
                        ? "border-[#C8A45D] shadow-[0_24px_60px_rgba(14,58,48,0.12)]"
                        : "border-[#E3D8C5] shadow-[0_14px_38px_rgba(26,30,28,0.06)] hover:border-[#C8A45D]/70"
                    }`}
                  >
                    {/* Card Top Metadata */}
                    {template.featured ? (
                      <div className="flex items-center justify-between gap-2 mb-4 h-7">
                        <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#F4EDE0] border border-[#E0D2B8] text-[11px] font-semibold text-[#0E3A30] whitespace-nowrap">
                          {tCopy.styleBadge}
                        </span>
                        <span className="text-[10px] uppercase tracking-[0.18em] text-[#8A6A2C] font-semibold whitespace-nowrap">
                          {tCopy.tag}
                        </span>
                      </div>
                    ) : (
                      <div className="hidden md:block mb-4 h-7" aria-hidden="true" />
                    )}

                    {/* Interactive Phone Preview Frame */}
                    <Link
                      to={template.demoPath}
                      className="block mb-5 rounded-[28px] transition-transform duration-300 group-hover:-translate-y-1"
                      aria-label={`${tCopy.displayName} — ${tCopy.ctaDemo}`}
                    >
                      <TemplatePreviewCard templateId={template.id} />
                    </Link>

                    {/* Title & Description */}
                    <div className="flex-1 space-y-2">
                      <div className="flex flex-wrap items-baseline justify-between gap-x-2 gap-y-0.5">
                        <h3 className="font-royal text-3xl font-semibold text-[#0E3A30]">
                          {tCopy.displayName}
                        </h3>
                        <span className="text-xs font-medium text-[#7A6A4B] shrink-0">
                          {tCopy.demoLabel}
                        </span>
                      </div>
                      <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[#9A712B]">
                        {tCopy.subtitle}
                      </p>
                      <p className="text-sm text-[#4F5854] leading-relaxed pt-1">
                        {tCopy.description}
                      </p>
                    </div>

                    {/* Action Buttons: Live Demo + Direct WhatsApp Order */}
                    <div className="mt-6 pt-5 border-t border-[#EFE7D8] flex flex-col gap-2.5">
                      <Link
                        to={template.demoPath}
                        className="w-full py-3 px-4 rounded-full bg-[#F6F0E4] text-[#0E3A30] border border-[#D8C8AC] text-xs font-semibold uppercase tracking-[0.16em] flex items-center justify-center gap-2 hover:bg-[#0E3A30] hover:text-[#FAF5EC] hover:border-[#0E3A30] transition-colors"
                      >
                        <span>{tCopy.ctaDemo}</span>
                        <ArrowUpRight className="w-3.5 h-3.5" />
                      </Link>

                      <a
                        href={orderHref}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="w-full py-3.5 px-4 rounded-full bg-[#0E3A30] text-[#FAF5EC] border border-[#C8A45D]/45 text-xs font-semibold uppercase tracking-[0.16em] flex items-center justify-center gap-2 hover:bg-[#144E40] transition-colors shadow-sm"
                      >
                        <WhatsAppIcon className="w-4 h-4 text-[#E5C989]" />
                        <span>{tCopy.ctaOrder}</span>
                      </a>
                    </div>
                  </motion.article>
                );
              })}
            </div>
          </div>
        </section>

        {/* ==================== ALL-INCLUSIVE 5 000 ₸ BAND ==================== */}
        <section
          id="included"
          className="relative bg-[#0E3A30] text-[#FAF5EC] overflow-hidden"
          style={{
            backgroundImage:
              "radial-gradient(ellipse at top right, rgba(217,180,106,0.16), transparent 55%), radial-gradient(ellipse at bottom left, rgba(217,180,106,0.10), transparent 50%)",
          }}
        >
          <TumarBorderStrip color="#D8B772" />

          <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-16 sm:py-24">
            <div className="grid grid-cols-1 lg:grid-cols-[minmax(310px,4.4fr)_56px_minmax(0,7.6fr)] items-stretch gap-y-0 lg:gap-x-0">
              {/* Pricing Ceremonial Plaque */}
              <motion.div
                initial={{ opacity: 0, y: 18 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ duration: 0.6 }}
                className="lg:self-center relative rounded-[28px] bg-[#0A2C24]/90 border border-[#D8B772]/45 p-6 sm:p-8 shadow-[0_24px_56px_rgba(0,0,0,0.28)]"
              >
                <AtelierCorner
                  position="tl"
                  color="#D8B772"
                  className="pointer-events-none absolute top-3 left-3 w-7 h-7"
                />
                <AtelierCorner
                  position="br"
                  color="#D8B772"
                  className="pointer-events-none absolute bottom-3 right-3 w-7 h-7"
                />

                <h2 className="font-royal text-3xl sm:text-4xl lg:text-[40px] font-semibold text-[#FAF5EC] leading-[1.08]">
                  {copy.offer.title}
                </h2>

                <div className="my-6 py-5 border-y border-[#D8B772]/30 flex flex-col gap-2.5">
                  <span className="font-royal text-5xl sm:text-6xl font-bold text-[#F3D899] tabular-nums leading-none">
                    {copy.offer.price}
                  </span>
                  <span className="inline-flex items-center gap-2 text-xs sm:text-sm font-medium text-[#FAF5EC]/85">
                    <Clock className="w-4 h-4 text-[#E5C989] shrink-0" />
                    <span>{copy.offer.priceNote}</span>
                  </span>
                </div>

                <a
                  href={generalWhatsAppUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="w-full py-4 px-4 sm:px-6 rounded-full bg-[#E5C989] text-[#0B2A23] font-bold text-xs sm:text-sm uppercase tracking-[0.12em] sm:tracking-[0.16em] flex items-center justify-center gap-2 sm:gap-2.5 hover:bg-[#F2DA9F] transition-colors shadow-lg text-center"
                >
                  <WhatsAppIcon className="w-4 h-4" />
                  <span>{copy.offer.cta}</span>
                </a>

                <div className="mt-5 pt-4 border-t border-[#D8B772]/20 flex items-center justify-center lg:justify-between gap-2 text-xs sm:text-sm font-medium text-[#E5C989]">
                  <span>{copy.offer.whatsIncludedCue}</span>
                  <ArrowRight
                    className="hidden lg:block w-4 h-4 text-[#E5C989] shrink-0"
                    aria-hidden="true"
                  />
                  <ArrowDown
                    className="block lg:hidden w-4 h-4 text-[#E5C989] shrink-0"
                    aria-hidden="true"
                  />
                </div>
              </motion.div>

              {/* Desktop Vertical Calligraphic Brace (>= lg) */}
              <div
                aria-hidden="true"
                className="hidden lg:flex items-stretch justify-center relative py-2"
              >
                <OfferBraceVertical
                  className="w-full h-full"
                  color="#D8B772"
                />
              </div>

              {/* Mobile/Tablet Horizontal Calligraphic Brace (< lg) */}
              <div
                aria-hidden="true"
                className="flex lg:hidden flex-col items-center pt-0 pb-2 px-2 w-full max-w-full overflow-hidden"
              >
                <span className="h-3.5 w-px bg-gradient-to-b from-[#D8B772]/55 to-[#D8B772]" />
                <div className="inline-flex items-center justify-center px-4 py-1 rounded-full bg-[#0A2C24] border border-[#D8B772]/65 shadow-[0_6px_18px_rgba(0,0,0,0.22)]">
                  <span className="font-royal text-base font-bold text-[#F3D899] tabular-nums leading-none tracking-wide">
                    {copy.offer.price}
                  </span>
                </div>
                <OfferBraceHorizontal
                  className="w-full h-9"
                  color="#D8B772"
                />
              </div>

              {/* 6 All-Inclusive Features Grid */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {copy.offer.features.map((feature, index) => {
                  const Icon = FEATURE_ICONS[feature.id] || Sparkles;
                  return (
                    <motion.div
                      key={feature.id}
                      initial={{ opacity: 0, y: 16 }}
                      whileInView={{ opacity: 1, y: 0 }}
                      viewport={{ once: true }}
                      transition={{ duration: 0.45, delay: index * 0.05 }}
                      className="flex flex-col rounded-2xl bg-[#FAF5EC]/[0.06] border border-[#D8B772]/25 p-5 hover:border-[#D8B772]/55 transition-colors"
                    >
                      <div className="w-10 h-10 rounded-xl bg-[#D8B772]/15 border border-[#D8B772]/40 flex items-center justify-center text-[#E5C989] mb-3.5">
                        <Icon className="w-5 h-5" />
                      </div>
                      <h3 className="font-royal text-2xl font-semibold text-[#FAF5EC]">
                        {feature.title}
                      </h3>
                      <p className="mt-1.5 text-xs sm:text-sm text-[#FAF5EC]/80 leading-relaxed">
                        {feature.desc}
                      </p>
                    </motion.div>
                  );
                })}
              </div>
            </div>
          </div>

          <TumarBorderStrip color="#D8B772" />
        </section>

        {/* ==================== HOST STATS DASHBOARD SHOWCASE ==================== */}
        <section id="stats" className="relative py-16 sm:py-24">
          <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-center">
              {/* Left: Explanation & Direct /demo/stats CTA */}
              <motion.div
                initial={{ opacity: 0, y: 18 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ duration: 0.6 }}
                className="lg:col-span-6 space-y-5"
              >
                <span className="inline-flex items-center gap-2 text-[11px] uppercase tracking-[0.24em] text-[#8A6A2C] font-semibold">
                  <BarChart3 className="w-4 h-4 text-[#B88C3F]" />
                  {copy.stats.eyebrow}
                </span>

                <h2 className="font-royal text-3xl sm:text-5xl font-semibold text-[#0E3A30] leading-tight">
                  {copy.stats.title}
                </h2>

                <p className="text-sm sm:text-base text-[#4D5652] leading-relaxed">
                  {copy.stats.subtitle}
                </p>

                <ul className="space-y-3 pt-1">
                  {copy.stats.bullets.map((bullet) => (
                    <li
                      key={bullet}
                      className="flex items-start gap-3 text-sm text-[#232D29]"
                    >
                      <span className="mt-0.5 w-5 h-5 rounded-full bg-[#0E3A30]/10 border border-[#0E3A30]/20 flex items-center justify-center shrink-0">
                        <Check className="w-3 h-3 text-[#0E3A30]" />
                      </span>
                      <span>{bullet}</span>
                    </li>
                  ))}
                </ul>

                <div className="pt-3">
                  <Link
                    to="/demo/stats"
                    className="w-full sm:w-auto inline-flex items-center justify-center gap-2 sm:gap-2.5 px-5 sm:px-7 py-4 rounded-full bg-[#0E3A30] text-[#FAF5EC] border border-[#C8A45D]/50 text-xs sm:text-sm font-semibold uppercase tracking-[0.12em] sm:tracking-[0.16em] shadow-[0_14px_34px_rgba(14,58,48,0.2)] hover:bg-[#144E40] transition-all text-center"
                  >
                    <BarChart3 className="w-4 h-4 text-[#E5C989]" />
                    <span>{copy.stats.cta}</span>
                    <ArrowUpRight className="w-4 h-4 text-[#E5C989]" />
                  </Link>
                </div>
              </motion.div>

              {/* Right: Clickable Live Stats Preview Card */}
              <motion.div
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ duration: 0.65, delay: 0.1 }}
                className="lg:col-span-6"
              >
                <StatsDashboardPreview copy={copy.stats} />
              </motion.div>
            </div>
          </div>
        </section>

        {/* ==================== 3 SIMPLE STEPS ==================== */}
        <section
          id="how"
          className="relative py-16 sm:py-24 border-t border-[#E6DBC8] bg-[#F5EFE3]/70"
        >
          <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="max-w-2xl mx-auto text-center space-y-3 mb-12">
              <span className="inline-block text-[11px] uppercase tracking-[0.24em] text-[#8A6A2C] font-semibold">
                {copy.steps.eyebrow}
              </span>
              <h2 className="font-royal text-3xl sm:text-5xl font-semibold text-[#0E3A30]">
                {copy.steps.title}
              </h2>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              {copy.steps.items.map((step, index) => (
                <motion.div
                  key={step.num}
                  initial={{ opacity: 0, y: 16 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true }}
                  transition={{ duration: 0.5, delay: index * 0.08 }}
                  className="rounded-[26px] bg-[#FFFDF9] border border-[#E2D6C1] p-6 sm:p-7 flex flex-col justify-between"
                >
                  <div>
                    <span className="font-royal text-5xl font-light text-[#C49C4D] leading-none">
                      {step.num}
                    </span>
                    <div className="w-10 h-px bg-[#D8C5A0] my-4" />
                    <h3 className="font-royal text-2xl sm:text-3xl font-semibold text-[#0E3A30]">
                      {step.title}
                    </h3>
                    <p className="mt-2.5 text-sm text-[#4F5854] leading-relaxed">
                      {step.desc}
                    </p>
                  </div>
                </motion.div>
              ))}
            </div>
          </div>
        </section>

        {/* ==================== CLOSING CEREMONIAL CTA ==================== */}
        <section className="relative py-16 sm:py-24">
          <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="relative rounded-[32px] bg-[#0E3A30] text-[#FAF5EC] border border-[#C8A45D]/50 px-6 py-12 sm:px-12 sm:py-16 text-center overflow-hidden shadow-[0_28px_70px_rgba(14,58,48,0.22)]">
              <AtelierCorner
                position="tl"
                color="#D8B772"
                className="pointer-events-none absolute top-3.5 left-3.5 w-8 h-8"
              />
              <AtelierCorner
                position="tr"
                color="#D8B772"
                className="pointer-events-none absolute top-3.5 right-3.5 w-8 h-8"
              />
              <AtelierCorner
                position="bl"
                color="#D8B772"
                className="pointer-events-none absolute bottom-3.5 left-3.5 w-8 h-8"
              />
              <AtelierCorner
                position="br"
                color="#D8B772"
                className="pointer-events-none absolute bottom-3.5 right-3.5 w-8 h-8"
              />

              <div className="relative z-10 max-w-2xl mx-auto space-y-5">
                <span className="inline-block text-[11px] uppercase tracking-[0.26em] text-[#E5C989] font-semibold">
                  {copy.closing.eyebrow}
                </span>

                <h2 className="font-royal text-3xl sm:text-5xl font-semibold text-[#FAF5EC] leading-tight">
                  {copy.closing.title}
                </h2>

                <p className="text-sm sm:text-base text-[#FAF5EC]/80 leading-relaxed">
                  {copy.closing.subtitle}
                </p>

                {/* Interactive Occasion Selector -> Pre-fills WhatsApp Message */}
                <div className="pt-2">
                  <p className="text-[11px] uppercase tracking-[0.2em] text-[#E5C989]/80 font-semibold mb-3">
                    {copy.closing.occasionsHint}
                  </p>
                  <div className="flex flex-wrap items-center justify-center gap-2">
                    {copy.hero.occasions.map((occasion) => {
                      const isActive = selectedOccasion === occasion;
                      return (
                        <button
                          key={occasion}
                          type="button"
                          onClick={() =>
                            setSelectedOccasion(isActive ? "" : occasion)
                          }
                          aria-pressed={isActive}
                          className={`px-3.5 py-1.5 rounded-full text-xs font-semibold border transition-all ${
                            isActive
                              ? "bg-[#E5C989] text-[#0B2A23] border-[#E5C989]"
                              : "bg-[#FAF5EC]/10 text-[#FAF5EC] border-[#D8B772]/35 hover:border-[#E5C989]"
                          }`}
                        >
                          {occasion}
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div className="pt-4">
                  <a
                    href={generalWhatsAppUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="w-full sm:w-auto inline-flex items-center justify-center gap-2 sm:gap-2.5 px-5 sm:px-8 py-4 rounded-full bg-[#E5C989] text-[#0B2A23] text-xs sm:text-sm font-bold uppercase tracking-[0.12em] sm:tracking-[0.16em] hover:bg-[#F3DC9F] transition-colors shadow-xl text-center"
                  >
                    <WhatsAppIcon className="w-4 h-4" />
                    <span>{copy.closing.cta}</span>
                  </a>
                </div>
              </div>
            </div>
          </div>
        </section>
      </main>

      {/* ==================== FOOTER ==================== */}
      <footer className="relative z-10 border-t border-[#E4D9C5] bg-[#F4EDE0]/90">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-10 flex flex-col sm:flex-row items-center justify-between gap-6">
          <div className="flex items-center gap-2.5">
            <ShanyraqCrest className="w-7 h-7" color="#B88C3F" />
            <span className="text-xs sm:text-sm font-semibold text-[#0E3A30]">
              {copy.footer.rights}
            </span>
          </div>

          <div className="flex flex-wrap items-center justify-center gap-x-5 gap-y-2 text-xs font-medium text-[#4D5652]">
            {SHOWCASE_TEMPLATES.map((template) => (
              <Link
                key={template.id}
                to={template.demoPath}
                className="hover:text-[#0E3A30] transition-colors"
              >
                {(template[lang] || template.kz).displayName}
              </Link>
            ))}
            <a
              href={generalWhatsAppUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 text-[#0E3A30] font-semibold hover:underline"
            >
              <MessageCircle className="w-3.5 h-3.5 text-[#B88C3F]" />
              {copy.footer.contactLink}
            </a>
          </div>
        </div>
      </footer>
    </div>
  );
}
