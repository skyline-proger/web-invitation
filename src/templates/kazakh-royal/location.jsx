import { motion } from "framer-motion";
import { CalendarCheck, Clock, ExternalLink, MapPin } from "lucide-react";
import { useConfig } from "@/features/invitation/hooks/use-config";
import { formatEventDate } from "@/lib/format-event-date";
import { OyuBorderStrip, OyuCorner, OyuDivider } from "./ornaments";

export default function KazakhRoyalLocation() {
  const config = useConfig();

  return (
    <section
      id="location"
      className="relative w-full overflow-hidden font-editorial text-[#172B26]"
      style={{
        backgroundColor: "#FAF5EB",
        backgroundImage:
          "linear-gradient(180deg, rgba(250,245,235,0.88) 0%, rgba(244,235,217,0.75) 100%), url('/templates/kazakh-royal/silk-ivory.webp')",
        backgroundSize: "cover",
        backgroundPosition: "center",
      }}
    >
      <div className="max-w-[430px] mx-auto px-5 py-20">
        <motion.div
          initial={{ opacity: 0, y: 18 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.65 }}
          className="text-center space-y-3 mb-10"
        >
          <span className="text-[11px] uppercase tracking-[0.28em] text-[#7A6130] font-semibold">
            Мекенжайы
          </span>
          <h2 className="font-royal text-4xl sm:text-5xl font-semibold text-[#0F3D34]">
            Той өтетін орын
          </h2>
          <div className="flex justify-center pt-1">
            <OyuDivider className="w-56 h-6" color="#B68D40" />
          </div>
        </motion.div>

        {/* Venue Details Card */}
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.6 }}
          className="relative rounded-3xl bg-[#FAF5EB]/95 border border-[#B68D40]/45 shadow-[0_14px_36px_rgba(15,61,52,0.09)] p-6 mb-6"
        >
          <OyuCorner
            position="tl"
            className="pointer-events-none absolute top-2.5 left-2.5 w-7 h-7"
          />
          <OyuCorner
            position="tr"
            className="pointer-events-none absolute top-2.5 right-2.5 w-7 h-7"
          />

          <h3 className="font-royal text-3xl font-semibold text-[#0F3D34] text-center mb-5">
            {config.location}
          </h3>

          <div className="space-y-3.5 text-sm text-[#3E4E48]">
            {config.address && (
              <div className="flex items-start gap-3">
                <MapPin className="w-4 h-4 text-[#B68D40] mt-0.5 shrink-0" />
                <span>{config.address}</span>
              </div>
            )}
            <div className="flex items-center gap-3">
              <CalendarCheck className="w-4 h-4 text-[#B68D40] shrink-0" />
              <span>{formatEventDate(config.date, "full")}</span>
            </div>
            {config.time && (
              <div className="flex items-center gap-3">
                <Clock className="w-4 h-4 text-[#B68D40] shrink-0" />
                <span>{config.time}</span>
              </div>
            )}
          </div>

          {config.maps_url && (
            <div className="mt-6">
              <a
                href={config.maps_url}
                target="_blank"
                rel="noopener noreferrer"
                className="w-full py-3.5 px-5 rounded-full bg-[#0F3D34] text-[#FAF5EB] border border-[#D8B772]/50 font-semibold text-xs uppercase tracking-[0.2em] flex items-center justify-center gap-2 hover:bg-[#144D41] transition-colors shadow-md"
              >
                <ExternalLink className="w-3.5 h-3.5 text-[#E5C989]" />
                Картадан ашу
              </a>
            </div>
          )}
        </motion.div>

        {/* Map Embed */}
        {config.maps_embed && (
          <motion.div
            initial={{ opacity: 0, y: 18 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.65 }}
            className="w-full h-[300px] rounded-3xl overflow-hidden border-2 border-[#B68D40]/45 shadow-[0_14px_34px_rgba(15,61,52,0.12)] bg-[#EFE6D4]"
          >
            <iframe
              title={config.location || "Той өтетін орын картасы"}
              src={config.maps_embed}
              width="100%"
              height="100%"
              style={{ border: 0 }}
              allowFullScreen=""
              loading="lazy"
              referrerPolicy="no-referrer-when-downgrade"
              className="w-full h-full"
            />
          </motion.div>
        )}
      </div>

      <OyuBorderStrip color="#B68D40" />
    </section>
  );
}
