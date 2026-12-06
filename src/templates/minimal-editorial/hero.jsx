import { useState } from "react";
import { motion } from "framer-motion";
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

function EditorialCountdown({ targetDate }) {
  const { entries } = useCountdown(targetDate);

  if (entries.length === 0) {
    return (
      <div className="border-y border-[#C59B87]/45 py-5 text-center">
        <p className="font-serif italic text-xl text-[#FDF7F2]">
          Мереке күні келіп жетті
        </p>
      </div>
    );
  }

  return (
    <div className="border-y border-[#C59B87]/45">
      <div className="grid grid-cols-4 divide-x divide-[#C59B87]/30">
        {entries.map((item) => (
          <div key={item.key} className="py-4 px-1 text-center">
            <span className="block font-serif text-2xl sm:text-3xl text-[#FDF7F2] tabular-nums leading-none">
              {String(item.value).padStart(2, "0")}
            </span>
            <span className="mt-2 block text-[10px] uppercase tracking-[0.16em] text-[#D8B5A5] font-medium">
              {item.label}
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}

export default function MinimalEditorialHero() {
  const config = useConfig();
  const guestName = useGuestName();
  const eventCopy = getEventCopy(config);
  const celebrant = getCelebrantNames(config);
  const hostLines = getHostLines(config);
  const { heroPhoto } = getInvitationPhotos(config);
  const [photoFailed, setPhotoFailed] = useState(false);

  const showPhoto = Boolean(heroPhoto && !photoFailed);
  const dateParts = String(config?.date || "").slice(0, 10).split("-");
  const formattedNumericDate =
    dateParts.length === 3
      ? `${dateParts[2]} · ${dateParts[1]} · ${dateParts[0]}`
      : formatEventDate(config.date, "short");

  return (
    <section
      id="hero"
      className="w-full bg-[#461B24] bg-[radial-gradient(ellipse_at_top,_rgba(197,155,135,0.16),_transparent_62%)] text-[#FDF7F2] font-editorial pt-14 pb-16 border-b border-[#C59B87]/45"
    >
      <div className="max-w-[430px] mx-auto px-5 space-y-8">
        {/* Top Meta Rule */}
        <motion.div
          initial={{ opacity: 0, y: -8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5 }}
          className="flex items-center justify-between border-b border-[#C59B87]/45 pb-3.5 text-[10px] uppercase tracking-[0.24em] text-[#E4C5B6] font-semibold"
        >
          <span>{eventCopy.badge}</span>
          <span className="tabular-nums">{formattedNumericDate}</span>
        </motion.div>

        {/* Display Masthead */}
        <motion.div
          initial={{ opacity: 0, y: 14 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.1, duration: 0.65 }}
          className="space-y-4"
        >
          {guestName && (
            <p className="text-[11px] uppercase tracking-[0.22em] text-[#D8B5A5] font-semibold">
              Құрметті {guestName},
            </p>
          )}

          <h1 className="font-serif text-4xl sm:text-5xl text-[#FDF7F2] leading-[1.03] tracking-tight">
            {celebrant.isPair ? (
              <>
                <span className="block">{celebrant.primary}</span>
                <span className="font-normal italic text-[#C59B87] text-3xl sm:text-4xl mr-2">
                  мен
                </span>
                <span>{celebrant.secondary}</span>
              </>
            ) : (
              celebrant.primary
            )}
          </h1>

          <p className="text-sm text-[#E8D4C9] leading-relaxed">
            {config.description ||
              `${eventCopy.greeting} ${eventCopy.introLine} ${eventCopy.invitationLine}`}
          </p>
        </motion.div>

        {/* Editorial Visual Block: Photo Plate OR Typographic Date Specimen */}
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.2, duration: 0.65 }}
        >
          {showPhoto ? (
            <figure className="border border-[#C59B87]/70 bg-[#38141C]/90 p-3 shadow-[0_18px_40px_rgba(24,7,11,0.28)]">
              <div className="aspect-[4/5] w-full overflow-hidden bg-[#2E1016]">
                <img
                  src={heroPhoto}
                  alt={celebrant.displayTitle}
                  onError={() => setPhotoFailed(true)}
                  className="w-full h-full object-cover"
                />
              </div>
              <figcaption className="mt-3 pt-2.5 border-t border-[#C59B87]/35 flex items-center justify-between text-[10px] uppercase tracking-[0.22em] text-[#E4C5B6]">
                <span>{celebrant.monogram}</span>
                <span>{formatEventDate(config.date, "short")}</span>
              </figcaption>
            </figure>
          ) : (
            <div className="border border-[#C59B87]/70 bg-[#38141C]/90 p-6 sm:p-7 shadow-[0_18px_40px_rgba(24,7,11,0.28)]">
              <div className="flex items-start justify-between gap-4 border-b border-[#C59B87]/35 pb-5">
                <div>
                  <p className="text-[10px] uppercase tracking-[0.24em] text-[#D8B5A5] font-semibold">
                    Күні
                  </p>
                  <p className="mt-1.5 font-serif text-2xl text-[#FDF7F2]">
                    {formatEventDate(config.date, "full")}
                  </p>
                </div>
                <span className="border border-[#C59B87]/60 px-3 py-1 font-serif italic text-lg text-[#F4DFD3] shrink-0">
                  {celebrant.monogram}
                </span>
              </div>

              <div className="grid grid-cols-2 divide-x divide-[#C59B87]/30 pt-5">
                <div className="pr-4">
                  <p className="text-[10px] uppercase tracking-[0.24em] text-[#D8B5A5] font-semibold">
                    Уақыты
                  </p>
                  <p className="mt-1 text-sm font-semibold text-[#FDF7F2] tabular-nums">
                    {config.time || "—"}
                  </p>
                </div>
                <div className="pl-4">
                  <p className="text-[10px] uppercase tracking-[0.24em] text-[#D8B5A5] font-semibold">
                    Орны
                  </p>
                  <p className="mt-1 text-sm font-semibold text-[#FDF7F2] line-clamp-2">
                    {config.location || "—"}
                  </p>
                </div>
              </div>
            </div>
          )}
        </motion.div>

        {/* Hosts Credit Row */}
        {hostLines.length > 0 && (
          <motion.div
            initial={{ opacity: 0 }}
            whileInView={{ opacity: 1 }}
            viewport={{ once: true }}
            className="flex flex-col sm:flex-row sm:items-baseline sm:justify-between gap-1.5 border-t border-[#C59B87]/40 pt-5"
          >
            <span className="text-[10px] uppercase tracking-[0.24em] text-[#D8B5A5] font-semibold shrink-0">
              Той иелері
            </span>
            <div className="sm:text-right">
              {hostLines.map((line) => (
                <p key={line} className="font-serif text-xl text-[#FDF7F2]">
                  {line}
                </p>
              ))}
            </div>
          </motion.div>
        )}

        {/* Editorial Countdown Strip */}
        <EditorialCountdown targetDate={config.date} />
      </div>
    </section>
  );
}
