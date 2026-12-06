import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { CalendarPlus, MapPin, X, Chrome } from "lucide-react";
import { useConfig } from "@/features/invitation/hooks/use-config";
import {
  buildGoogleCalendarUrl,
  getAgendaTimeRange,
} from "@/templates/shared/calendar";

export default function MinimalEditorialEvents() {
  const config = useConfig();
  const [calendarEvent, setCalendarEvent] = useState(null);
  const agenda = Array.isArray(config?.agenda) ? config.agenda : [];

  return (
    <section
      id="event"
      className="w-full bg-[#F8EFEA] text-[#2D1419] font-editorial py-20 border-b border-[#DFC4B8]"
    >
      <div className="max-w-[430px] mx-auto px-5">
        {/* Section Heading */}
        <motion.div
          initial={{ opacity: 0, y: 14 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.55 }}
          className="flex items-end justify-between border-b border-[#461B24]/30 pb-4 mb-8"
        >
          <div>
            <span className="block text-[10px] uppercase tracking-[0.26em] text-[#8B5E66] font-semibold">
              01 / Кесте
            </span>
            <h2 className="mt-1 font-serif text-3xl sm:text-4xl text-[#461B24] tracking-tight">
              Той бағдарламасы
            </h2>
          </div>
          <span className="text-xs font-medium text-[#7A565E] tabular-nums">
            {String(agenda.length).padStart(2, "0")} кезең
          </span>
        </motion.div>

        {/* Structured Schedule Cards */}
        <div className="space-y-3">
          {agenda.map((event, index) => (
            <motion.article
              key={event.id ?? index}
              initial={{ opacity: 0, y: 14 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ delay: index * 0.06, duration: 0.45 }}
              className="bg-[#FFFDFB] border border-[#DFC4B8] p-5"
            >
              <div className="flex items-baseline justify-between gap-3 pb-3 border-b border-[#EFE2DA]">
                <span className="text-xs font-semibold tracking-[0.14em] uppercase text-[#461B24] tabular-nums">
                  {getAgendaTimeRange(event)}
                </span>
                <span className="text-[11px] font-mono text-[#9C737A]">
                  {String(index + 1).padStart(2, "0")}
                </span>
              </div>

              <div className="pt-3.5 space-y-2">
                <h3 className="font-serif text-2xl text-[#2D1419] leading-snug">
                  {String(event.title || "").split(" - ")[0]}
                </h3>

                {event.description && (
                  <p className="text-xs sm:text-sm text-[#5A3B42] leading-relaxed">
                    {event.description}
                  </p>
                )}

                {event.location && (
                  <p className="inline-flex items-start gap-1.5 text-xs text-[#7A565E] pt-1">
                    <MapPin className="w-3.5 h-3.5 text-[#461B24] mt-0.5 shrink-0" />
                    <span>{event.location}</span>
                  </p>
                )}
              </div>

              <div className="mt-4 pt-3 border-t border-[#EFE2DA]">
                <button
                  type="button"
                  onClick={() => setCalendarEvent(event)}
                  className="inline-flex items-center gap-2 text-[10px] font-semibold uppercase tracking-[0.22em] text-[#461B24] hover:text-[#7A3544] transition-colors"
                >
                  <CalendarPlus className="w-3.5 h-3.5" />
                  Күнтізбеге қосу
                </button>
              </div>
            </motion.article>
          ))}
        </div>
      </div>

      {/* Calendar Modal */}
      <AnimatePresence>
        {calendarEvent && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setCalendarEvent(null)}
            className="fixed inset-0 z-[80] bg-[#2D1419]/60 backdrop-blur-sm flex items-center justify-center p-4"
          >
            <motion.div
              initial={{ opacity: 0, y: 12, scale: 0.96 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 12, scale: 0.96 }}
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-sm bg-[#FFFDFB] border border-[#DFC4B8] p-6 shadow-2xl space-y-5"
            >
              <div className="flex items-start justify-between gap-3 border-b border-[#EFE2DA] pb-4">
                <div>
                  <span className="text-[10px] uppercase tracking-[0.24em] text-[#8B5E66] font-semibold">
                    Күнтізбе
                  </span>
                  <h3 className="font-serif text-2xl text-[#461B24] mt-0.5">
                    {calendarEvent.title}
                  </h3>
                </div>
                <button
                  type="button"
                  aria-label="Жабу"
                  onClick={() => setCalendarEvent(null)}
                  className="p-1 text-[#7A565E] hover:text-[#461B24]"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              <button
                type="button"
                onClick={() =>
                  window.open(buildGoogleCalendarUrl(calendarEvent), "_blank")
                }
                className="w-full py-3.5 px-4 bg-[#461B24] text-[#FDF7F2] text-xs font-semibold uppercase tracking-[0.2em] flex items-center justify-center gap-2.5 hover:bg-[#5E2531] transition-colors"
              >
                <Chrome className="w-4 h-4" />
                Google Calendar
              </button>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </section>
  );
}
