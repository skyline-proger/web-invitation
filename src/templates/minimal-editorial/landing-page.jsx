import { motion } from "framer-motion";
import { ArrowRight } from "lucide-react";
import { useConfig } from "@/features/invitation/hooks/use-config";
import { formatEventDate } from "@/lib/format-event-date";
import {
  getCelebrantNames,
  getEventCopy,
  useGuestName,
} from "@/templates/shared/invitation-meta";

export default function MinimalEditorialLanding({ onOpenInvitation }) {
  const config = useConfig();
  const guestName = useGuestName();
  const eventCopy = getEventCopy(config);
  const celebrant = getCelebrantNames(config);

  return (
    <motion.section
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.4 }}
      className="min-h-[100dvh] w-full bg-[#461B24] bg-[radial-gradient(ellipse_at_top,_rgba(197,155,135,0.16),_transparent_62%)] text-[#FDF7F2] font-editorial flex flex-col justify-between px-5 py-7 sm:py-10"
    >
      <div className="w-full max-w-[420px] mx-auto flex-1 flex flex-col justify-between border border-[#C59B87]/70 bg-[#3B151E]/85 shadow-[0_24px_60px_rgba(24,7,11,0.35)] px-6 py-8 sm:px-8 sm:py-10">
        {/* Top Editorial Masthead */}
        <motion.header
          initial={{ opacity: 0, y: -8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5 }}
          className="flex items-center justify-between border-b border-[#C59B87]/40 pb-4 text-[10px] uppercase tracking-[0.24em] text-[#E4C5B6] font-semibold"
        >
          <span>{eventCopy.badge}</span>
          <span className="tabular-nums">
            {formatEventDate(config.date, "short")}
          </span>
        </motion.header>

        {/* Center Editorial Title */}
        <div className="my-auto py-10 text-center space-y-6">
          <motion.div
            initial={{ opacity: 0, scale: 0.94 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ delay: 0.1, duration: 0.5 }}
            className="inline-flex items-center justify-center border border-[#C59B87]/65 px-4 py-1.5 text-xs font-serif italic tracking-[0.22em] text-[#F4DFD3]"
          >
            {celebrant.monogram}
          </motion.div>

          {guestName && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ delay: 0.15 }}
              className="space-y-1"
            >
              <p className="text-[10px] uppercase tracking-[0.26em] text-[#D8B5A5]">
                Құрметті қонақ
              </p>
              <p className="font-serif italic text-xl text-[#FDF7F2]">
                {guestName}
              </p>
            </motion.div>
          )}

          <motion.div
            initial={{ opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.2, duration: 0.65 }}
          >
            {celebrant.isPair ? (
              <h1 className="font-serif text-[#FDF7F2] leading-[0.95] tracking-tight break-words">
                <span className="block text-4xl sm:text-5xl font-normal">
                  {celebrant.primary}
                </span>
                <span className="block text-2xl sm:text-3xl italic text-[#C59B87] my-2 font-normal">
                  мен
                </span>
                <span className="block text-4xl sm:text-5xl font-normal">
                  {celebrant.secondary}
                </span>
              </h1>
            ) : (
              <h1 className="font-serif text-4xl sm:text-5xl font-normal text-[#FDF7F2] leading-[1.02] tracking-tight break-words">
                {celebrant.primary}
              </h1>
            )}
          </motion.div>

          <motion.div
            initial={{ scaleX: 0 }}
            animate={{ scaleX: 1 }}
            transition={{ delay: 0.35, duration: 0.6 }}
            className="w-16 h-px bg-[#C59B87]/75 mx-auto"
          />

          <motion.p
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 0.4 }}
            className="text-xs sm:text-sm text-[#E8D4C9] leading-relaxed max-w-[260px] mx-auto"
          >
            {config.location ? `${config.location}` : eventCopy.shortInvitationLine}
            {config.time ? ` · ${config.time}` : ""}
          </motion.p>
        </div>

        {/* Bottom CTA */}
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.45, duration: 0.5 }}
          className="pt-5 border-t border-[#C59B87]/40"
        >
          <button
            type="button"
            onClick={onOpenInvitation}
            className="group w-full py-4 px-5 bg-[#FDF7F2] text-[#461B24] text-xs font-semibold uppercase tracking-[0.24em] flex items-center justify-between hover:bg-[#F3E5DD] transition-colors"
          >
            <span>Шақыруды ашу</span>
            <ArrowRight className="w-4 h-4 transition-transform duration-300 group-hover:translate-x-1" />
          </button>
        </motion.div>
      </div>
    </motion.section>
  );
}
