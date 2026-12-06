import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { CalendarPlus, Clock, MapPin, X, Chrome } from "lucide-react";
import { useConfig } from "@/features/invitation/hooks/use-config";
import {
  buildGoogleCalendarUrl,
  getAgendaTimeRange,
} from "@/templates/shared/calendar";
import { OyuBorderStrip, OyuDivider } from "./ornaments";

export default function KazakhRoyalEvents() {
  const config = useConfig();
  const [calendarEvent, setCalendarEvent] = useState(null);
  const agenda = Array.isArray(config?.agenda) ? config.agenda : [];

  return (
    <section
      id="event"
      className="relative w-full overflow-hidden font-editorial text-[#FAF5EB]"
      style={{
        backgroundColor: "#0B2D26",
        backgroundImage:
          "linear-gradient(180deg, rgba(11,45,38,0.82) 0%, rgba(15,61,52,0.72) 50%, rgba(10,38,32,0.9) 100%), url('/templates/kazakh-royal/emerald-marble.webp')",
        backgroundSize: "cover",
        backgroundPosition: "center",
      }}
    >
      <div className="max-w-[430px] mx-auto px-5 py-20">
        {/* Section Header */}
        <motion.div
          initial={{ opacity: 0, y: 18 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.65 }}
          className="text-center space-y-3 mb-12"
        >
          <span className="text-[11px] uppercase tracking-[0.28em] text-[#E5C989] font-semibold">
            Той бағдарламасы
          </span>
          <h2 className="font-royal text-4xl sm:text-5xl font-semibold text-[#FAF5EB] leading-tight">
            Салтанатты тізбе
          </h2>
          <div className="flex justify-center pt-2">
            <OyuDivider className="w-56 h-6" color="#D8B772" />
          </div>
        </motion.div>

        {/* Ceremonial Schedule Cards */}
        <div className="space-y-4">
          {agenda.map((event, index) => (
            <motion.article
              key={event.id ?? index}
              initial={{ opacity: 0, y: 18 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ delay: index * 0.08, duration: 0.5 }}
              className="relative rounded-2xl bg-[#FAF5EB]/[0.07] backdrop-blur-md border border-[#D8B772]/35 p-5 shadow-[0_14px_30px_rgba(0,0,0,0.22)]"
            >
              <div className="flex items-start justify-between gap-3 mb-2.5">
                <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#D8B772]/18 border border-[#D8B772]/45 text-[#F2DA9C] text-xs font-semibold tabular-nums">
                  <Clock className="w-3.5 h-3.5 text-[#D8B772]" />
                  {getAgendaTimeRange(event)}
                </span>
                <span className="font-royal text-lg italic text-[#D8B772]/70">
                  {String(index + 1).padStart(2, "0")}
                </span>
              </div>

              <h3 className="font-royal text-2xl font-semibold text-[#FAF5EB] leading-snug">
                {String(event.title || "").split(" - ")[0]}
              </h3>

              {event.description && (
                <p className="mt-1.5 text-sm text-[#FAF5EB]/75 leading-relaxed">
                  {event.description}
                </p>
              )}

              {event.location && (
                <div className="mt-3 flex items-start gap-2 text-xs text-[#E8DFCE]/85">
                  <MapPin className="w-3.5 h-3.5 text-[#D8B772] mt-0.5 shrink-0" />
                  <span>{event.location}</span>
                </div>
              )}

              <div className="mt-4 pt-3 border-t border-[#D8B772]/20">
                <button
                  type="button"
                  onClick={() => setCalendarEvent(event)}
                  className="inline-flex items-center gap-2 text-[11px] uppercase tracking-[0.2em] text-[#E5C989] hover:text-white font-semibold transition-colors"
                >
                  <CalendarPlus className="w-3.5 h-3.5" />
                  Күнтізбеге қосу
                </button>
              </div>
            </motion.article>
          ))}
        </div>
      </div>

      <OyuBorderStrip color="#D8B772" />

      {/* Google Calendar Modal */}
      <AnimatePresence>
        {calendarEvent && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setCalendarEvent(null)}
            className="fixed inset-0 z-[80] bg-black/70 backdrop-blur-sm flex items-center justify-center p-4"
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.94, y: 12 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.94, y: 12 }}
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-sm rounded-3xl bg-[#FAF5EB] text-[#0F3D34] border border-[#B68D40]/50 p-6 shadow-2xl space-y-5"
            >
              <div className="flex items-start justify-between gap-3">
                <div>
                  <p className="text-[10px] uppercase tracking-[0.24em] text-[#7A6130] font-semibold">
                    Күнтізбе
                  </p>
                  <h3 className="font-royal text-2xl font-semibold text-[#0F3D34] mt-0.5">
                    {calendarEvent.title}
                  </h3>
                </div>
                <button
                  type="button"
                  aria-label="Жабу"
                  onClick={() => setCalendarEvent(null)}
                  className="p-1.5 rounded-full text-[#0F3D34]/70 hover:bg-[#0F3D34]/10"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              <button
                type="button"
                onClick={() =>
                  window.open(buildGoogleCalendarUrl(calendarEvent), "_blank")
                }
                className="w-full py-3.5 px-4 rounded-xl bg-[#0F3D34] text-[#FAF5EB] border border-[#B68D40]/50 font-semibold text-xs uppercase tracking-[0.18em] flex items-center justify-center gap-2.5 hover:bg-[#144B40] transition-colors"
              >
                <Chrome className="w-4 h-4 text-[#E5C989]" />
                Google Calendar-ға сақтау
              </button>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </section>
  );
}
