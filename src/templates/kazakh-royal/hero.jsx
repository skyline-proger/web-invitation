import { useState } from "react";
import { motion } from "framer-motion";
import { Calendar, Clock, ChevronDown } from "lucide-react";
import { useConfig } from "@/features/invitation/hooks/use-config";
import { formatEventDate } from "@/lib/format-event-date";
import { useCountdown } from "@/templates/shared/countdown";
import {
  getCelebrantNames,
  getEventCopy,
  getHostLines,
  getInvitationPhotos,
  useGuestName,
} from "@/templates/shared/invitation-meta";
import {
  OyuBorderStrip,
  OyuCorner,
  OyuDivider,
  OyuMedallion,
} from "./ornaments";

function RoyalCountdown({ targetDate }) {
  const { entries } = useCountdown(targetDate);

  if (entries.length === 0) {
    return (
      <div className="mt-8 rounded-2xl bg-[#0F3D34] text-[#FAF5EB] border border-[#D8B772]/40 px-6 py-4 text-center">
        <p className="font-royal text-2xl text-[#E5C989]">
          Той күні келіп жетті!
        </p>
      </div>
    );
  }

  return (
    <div className="mt-8 w-full">
      <p className="text-[11px] uppercase tracking-[0.26em] text-[#7A6130] font-semibold mb-3 text-center">
        Салтанатты күнге дейін
      </p>
      <div className="grid grid-cols-4 gap-2 sm:gap-3">
        {entries.map((item) => (
          <motion.div
            key={item.key}
            initial={{ opacity: 0, y: 12 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            className="flex flex-col items-center justify-center py-3.5 px-2 rounded-2xl bg-[#0F3D34] text-[#FAF5EB] border border-[#D8B772]/45 shadow-[0_10px_24px_rgba(15,61,52,0.16)]"
          >
            <span className="font-royal text-2xl sm:text-3xl font-semibold text-[#F0D594] tabular-nums leading-none">
              {String(item.value).padStart(2, "0")}
            </span>
            <span className="mt-1.5 text-[10px] uppercase tracking-[0.14em] text-[#FAF5EB]/75 font-medium">
              {item.label}
            </span>
          </motion.div>
        ))}
      </div>
    </div>
  );
}

export default function KazakhRoyalHero() {
  const config = useConfig();
  const guestName = useGuestName();
  const eventCopy = getEventCopy(config);
  const celebrant = getCelebrantNames(config);
  const hostLines = getHostLines(config);
  const { heroPhoto } = getInvitationPhotos(config);
  const [photoFailed, setPhotoFailed] = useState(false);

  const showPhoto = Boolean(heroPhoto && !photoFailed);

  return (
    <section
      id="hero"
      className="relative w-full overflow-hidden font-editorial text-[#172B26]"
      style={{
        backgroundColor: "#FAF5EB",
        backgroundImage:
          "linear-gradient(180deg, rgba(250,245,235,0.74) 0%, rgba(244,235,217,0.62) 50%, rgba(250,245,235,0.92) 100%), url('/templates/kazakh-royal/silk-ivory.webp')",
        backgroundSize: "cover",
        backgroundPosition: "center",
      }}
    >
      <div className="max-w-[430px] mx-auto px-5 pt-14 pb-16 flex flex-col items-center text-center">
        {/* Top Kazakh badge & ornament */}
        <motion.span
          initial={{ opacity: 0, y: -10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6 }}
          className="inline-block px-4 py-1 rounded-full bg-[#0F3D34]/8 border border-[#B68D40]/45 text-[#0F3D34] text-[11px] font-semibold uppercase tracking-[0.26em]"
        >
          {eventCopy.badge}
        </motion.span>

        {/* Centerpiece: Optional Arched Portrait Photo OR Ornamental Monogram Medallion */}
        <motion.div
          initial={{ opacity: 0, scale: 0.94 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ delay: 0.15, duration: 0.7 }}
          className="mt-7 mb-7 w-full flex justify-center"
        >
          {showPhoto ? (
            <div className="relative p-2.5 rounded-t-[140px] rounded-b-3xl border border-[#B68D40]/55 bg-[#FAF5EB]/80 shadow-[0_18px_42px_rgba(15,61,52,0.16)] w-[236px] sm:w-[260px]">
              <div className="overflow-hidden rounded-t-[130px] rounded-b-2xl aspect-[3/4] bg-[#EAE0CE]">
                <img
                  src={heroPhoto}
                  alt={celebrant.displayTitle}
                  onError={() => setPhotoFailed(true)}
                  className="w-full h-full object-cover"
                />
              </div>
              <div className="mt-2.5 pb-1 flex justify-center">
                <OyuDivider className="w-40 h-5" color="#B68D40" />
              </div>
            </div>
          ) : (
            <div className="relative w-full max-w-[300px] py-7 px-6 rounded-t-[140px] rounded-b-3xl border border-[#B68D40]/45 bg-gradient-to-b from-[#0F3D34] to-[#0B2D26] shadow-[0_18px_44px_rgba(15,61,52,0.22)] flex flex-col items-center">
              <div className="pointer-events-none absolute inset-2.5 rounded-t-[130px] rounded-b-2xl border border-[#D8B772]/35" />
              <OyuMedallion
                monogram={celebrant.monogram}
                sizeClass="w-32 h-32"
                variant="emerald"
              />
              <p className="mt-3 text-[11px] uppercase tracking-[0.26em] text-[#E5C989]/90 font-medium">
                {formatEventDate(config.date, "short")}
              </p>
            </div>
          )}
        </motion.div>

        {/* Main Greeting & Celebrant Names */}
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.25, duration: 0.7 }}
          className="space-y-4 w-full"
        >
          {guestName && (
            <p className="text-xs uppercase tracking-[0.2em] text-[#7A6130] font-semibold">
              Қадірлі {guestName}!
            </p>
          )}

          <h2 className="font-royal text-2xl sm:text-3xl font-semibold text-[#0F3D34] leading-snug">
            {eventCopy.greeting}
          </h2>

          <p className="font-royal italic text-lg sm:text-xl text-[#4D5C55]">
            {eventCopy.introLine}
          </p>

          <h1 className="font-royal text-4xl sm:text-5xl font-bold text-[#0F3D34] tracking-tight leading-[1.05] py-1">
            {celebrant.isPair ? (
              <>
                <span>{celebrant.primary}</span>
                <span className="mx-2.5 text-[#B68D40] font-normal italic text-3xl sm:text-4xl">
                  мен
                </span>
                <span>{celebrant.secondary}</span>
              </>
            ) : (
              celebrant.primary
            )}
          </h1>

          <p className="text-sm sm:text-[15px] text-[#3E4E48] leading-relaxed max-w-sm mx-auto">
            {config.description || eventCopy.invitationLine}
          </p>
        </motion.div>

        <div className="my-7 flex justify-center">
          <OyuDivider className="w-60 h-7" color="#B68D40" />
        </div>

        {/* Ceremonial Date, Time & Hosts Card */}
        <motion.div
          initial={{ opacity: 0, y: 18 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.65 }}
          className="relative w-full rounded-3xl bg-[#FAF5EB]/95 border border-[#B68D40]/45 shadow-[0_14px_36px_rgba(15,61,52,0.09)] px-6 py-7"
        >
          <OyuCorner
            position="tl"
            className="pointer-events-none absolute top-2.5 left-2.5 w-7 h-7"
          />
          <OyuCorner
            position="tr"
            className="pointer-events-none absolute top-2.5 right-2.5 w-7 h-7"
          />
          <OyuCorner
            position="bl"
            className="pointer-events-none absolute bottom-2.5 left-2.5 w-7 h-7"
          />
          <OyuCorner
            position="br"
            className="pointer-events-none absolute bottom-2.5 right-2.5 w-7 h-7"
          />

          <div className="space-y-4">
            <div>
              <p className="text-[10px] uppercase tracking-[0.26em] text-[#7A6130] font-semibold">
                Өтетін күні мен уақыты
              </p>
              <div className="mt-2.5 flex flex-col items-center gap-1.5">
                <div className="inline-flex items-center gap-2 font-royal text-xl font-semibold text-[#0F3D34]">
                  <Calendar className="w-4 h-4 text-[#B68D40]" />
                  <span>{formatEventDate(config.date, "full")}</span>
                </div>
                {config.time && (
                  <div className="inline-flex items-center gap-2 text-sm text-[#4D5C55] font-medium">
                    <Clock className="w-4 h-4 text-[#B68D40]" />
                    <span>{config.time}</span>
                  </div>
                )}
              </div>
            </div>

            {hostLines.length > 0 && (
              <div className="pt-4 border-t border-[#B68D40]/25">
                <p className="text-[10px] uppercase tracking-[0.26em] text-[#7A6130] font-semibold">
                  Той иелері
                </p>
                <div className="mt-2 space-y-1">
                  {hostLines.map((line) => (
                    <p
                      key={line}
                      className="font-royal text-2xl font-semibold text-[#0F3D34]"
                    >
                      {line}
                    </p>
                  ))}
                </div>
              </div>
            )}
          </div>
        </motion.div>

        {/* Live Countdown */}
        <RoyalCountdown targetDate={config.date} />

        {/* Subtle Scroll Cue */}
        <motion.div
          animate={{ y: [0, 6, 0] }}
          transition={{ duration: 2, repeat: Infinity, ease: "easeInOut" }}
          className="mt-10 flex flex-col items-center gap-1 text-[#7A6130]"
        >
          <span className="text-[10px] uppercase tracking-[0.24em] font-semibold">
            Бағдарлама
          </span>
          <ChevronDown className="w-4 h-4 text-[#B68D40]" />
        </motion.div>
      </div>

      <OyuBorderStrip color="#B68D40" />
    </section>
  );
}
