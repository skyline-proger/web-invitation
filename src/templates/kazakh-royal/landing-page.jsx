import { motion } from "framer-motion";
import { Calendar, Clock, Sparkles } from "lucide-react";
import { useConfig } from "@/features/invitation/hooks/use-config";
import { formatEventDate } from "@/lib/format-event-date";
import {
  getCelebrantNames,
  getEventCopy,
  useGuestName,
} from "@/templates/shared/invitation-meta";
import { OyuCorner, OyuDivider, OyuMedallion } from "./ornaments";

export default function KazakhRoyalLanding({ onOpenInvitation }) {
  const config = useConfig();
  const guestName = useGuestName();
  const eventCopy = getEventCopy(config);
  const celebrant = getCelebrantNames(config);

  return (
    <motion.section
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.45 }}
      className="min-h-[100dvh] w-full relative overflow-hidden flex items-center justify-center px-4 py-8 font-editorial"
      style={{
        backgroundColor: "#FAF5EB",
        backgroundImage:
          "linear-gradient(180deg, rgba(250,245,235,0.72) 0%, rgba(243,233,215,0.58) 55%, rgba(250,245,235,0.82) 100%), url('/templates/kazakh-royal/silk-ivory.webp')",
        backgroundSize: "cover",
        backgroundPosition: "center",
      }}
    >
      {/* Subtle emerald top & bottom ceremonial bars */}
      <div
        className="pointer-events-none absolute inset-x-0 top-0 h-1.5"
        style={{
          background:
            "linear-gradient(90deg, #0F3D34 0%, #B68D40 50%, #0F3D34 100%)",
        }}
      />
      <div
        className="pointer-events-none absolute inset-x-0 bottom-0 h-1.5"
        style={{
          background:
            "linear-gradient(90deg, #0F3D34 0%, #B68D40 50%, #0F3D34 100%)",
        }}
      />

      {/* Ceremonial Framed Invitation Card */}
      <motion.div
        initial={{ opacity: 0, y: 20, scale: 0.97 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        transition={{ duration: 0.75, ease: "easeOut" }}
        className="relative w-full max-w-[410px] rounded-[28px] bg-[#FAF5EB]/90 backdrop-blur-md border border-[#B68D40]/45 shadow-[0_24px_60px_rgba(15,61,52,0.14)] px-6 py-10 sm:px-8 sm:py-12 text-center"
      >
        {/* Inner gold hairline frame */}
        <div className="pointer-events-none absolute inset-3 rounded-[20px] border border-[#B68D40]/30" />

        {/* Four Kazakh Oyu Corners */}
        <OyuCorner
          position="tl"
          className="pointer-events-none absolute top-3.5 left-3.5 w-9 h-9"
        />
        <OyuCorner
          position="tr"
          className="pointer-events-none absolute top-3.5 right-3.5 w-9 h-9"
        />
        <OyuCorner
          position="bl"
          className="pointer-events-none absolute bottom-3.5 left-3.5 w-9 h-9"
        />
        <OyuCorner
          position="br"
          className="pointer-events-none absolute bottom-3.5 right-3.5 w-9 h-9"
        />

        <div className="relative z-10 flex flex-col items-center">
          {/* Event type crest */}
          <motion.span
            initial={{ opacity: 0, y: -8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.15 }}
            className="inline-flex items-center gap-1.5 px-3.5 py-1 rounded-full bg-[#0F3D34]/8 border border-[#B68D40]/40 text-[#0F3D34] text-[11px] font-semibold uppercase tracking-[0.24em]"
          >
            <Sparkles className="w-3 h-3 text-[#B68D40]" />
            {eventCopy.badge}
          </motion.span>

          {/* Royal Medallion Seal */}
          <motion.div
            initial={{ scale: 0.85, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            transition={{ delay: 0.25, duration: 0.6 }}
            className="mt-6 mb-5"
          >
            <OyuMedallion
              monogram={celebrant.monogram}
              sizeClass="w-28 h-28"
              variant="emerald"
            />
          </motion.div>

          {/* Celebrant Names */}
          <motion.div
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.35, duration: 0.65 }}
            className="space-y-1.5"
          >
            {celebrant.isPair ? (
              <h1 className="font-royal text-[#0F3D34] leading-[0.98] tracking-tight">
                <span className="block text-4xl sm:text-5xl font-semibold">
                  {celebrant.primary}
                </span>
                <span className="block text-2xl sm:text-3xl italic font-normal text-[#B68D40] my-1">
                  мен
                </span>
                <span className="block text-4xl sm:text-5xl font-semibold">
                  {celebrant.secondary}
                </span>
              </h1>
            ) : (
              <h1 className="font-royal text-4xl sm:text-5xl font-semibold text-[#0F3D34] leading-tight">
                {celebrant.primary}
              </h1>
            )}
          </motion.div>

          <div className="my-5 flex justify-center">
            <OyuDivider className="w-52 h-6" color="#B68D40" />
          </div>

          {/* Personalized Guest Greeting */}
          {guestName && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ delay: 0.45 }}
              className="mb-5 px-4 py-2 rounded-xl bg-[#F2E7D3]/70 border border-[#B68D40]/25"
            >
              <p className="text-[10px] uppercase tracking-[0.22em] text-[#7A6130] font-semibold">
                Құрметті қонағымыз
              </p>
              <p className="font-royal text-xl font-semibold text-[#0F3D34] mt-0.5">
                {guestName}
              </p>
            </motion.div>
          )}

          {/* Event Date & Time */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 0.5 }}
            className="flex flex-wrap items-center justify-center gap-x-4 gap-y-2 text-xs text-[#3F4E48] font-medium mb-8"
          >
            <span className="inline-flex items-center gap-1.5">
              <Calendar className="w-3.5 h-3.5 text-[#B68D40]" />
              {formatEventDate(config.date, "short")}
            </span>
            {config.time && (
              <>
                <span className="w-1 h-1 rounded-full bg-[#B68D40]" />
                <span className="inline-flex items-center gap-1.5">
                  <Clock className="w-3.5 h-3.5 text-[#B68D40]" />
                  {config.time}
                </span>
              </>
            )}
          </motion.div>

          {/* CTA Button */}
          <motion.button
            type="button"
            whileHover={{ scale: 1.02 }}
            whileTap={{ scale: 0.97 }}
            onClick={onOpenInvitation}
            className="w-full py-4 px-6 rounded-full bg-[#0F3D34] text-[#FAF5EB] border border-[#D8B772]/60 font-semibold text-xs uppercase tracking-[0.22em] shadow-[0_12px_28px_rgba(15,61,52,0.28)] hover:bg-[#134C41] transition-colors"
          >
            Шақыруды ашу
          </motion.button>
        </div>
      </motion.div>
    </motion.section>
  );
}
