import { motion } from "framer-motion";
import { ArrowUpRight } from "lucide-react";
import { useConfig } from "@/features/invitation/hooks/use-config";
import { formatEventDate } from "@/lib/format-event-date";

export default function MinimalEditorialLocation() {
  const config = useConfig();

  return (
    <section
      id="location"
      className="w-full bg-[#F4E7E0] text-[#2D1419] font-editorial py-20"
    >
      <div className="max-w-[430px] mx-auto px-5 space-y-7">
        {/* Section Heading */}
        <motion.div
          initial={{ opacity: 0, y: 14 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.55 }}
          className="border-b border-[#461B24]/30 pb-4"
        >
          <span className="block text-[10px] uppercase tracking-[0.26em] text-[#8B5E66] font-semibold">
            02 / Мекенжай
          </span>
          <h2 className="mt-1 font-serif text-3xl sm:text-4xl text-[#461B24] tracking-tight">
            Өтетін орны
          </h2>
        </motion.div>

        {/* Venue Specification Sheet */}
        <motion.div
          initial={{ opacity: 0, y: 14 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.55 }}
          className="bg-[#FFFDFB] border border-[#DFC4B8] divide-y divide-[#EFE2DA]"
        >
          <div className="p-5">
            <span className="block text-[10px] uppercase tracking-[0.24em] text-[#8B5E66] font-semibold">
              Мейрамхана / Зал
            </span>
            <h3 className="mt-1.5 font-serif text-2xl sm:text-3xl text-[#2D1419]">
              {config.location}
            </h3>
          </div>

          {config.address && (
            <div className="p-5">
              <span className="block text-[10px] uppercase tracking-[0.24em] text-[#8B5E66] font-semibold">
                Мекенжайы
              </span>
              <p className="mt-1 text-sm text-[#5A3B42] leading-relaxed">
                {config.address}
              </p>
            </div>
          )}

          <div className="grid grid-cols-2 divide-x divide-[#EFE2DA]">
            <div className="p-4 sm:p-5">
              <span className="block text-[10px] uppercase tracking-[0.24em] text-[#8B5E66] font-semibold">
                Күні
              </span>
              <p className="mt-1 text-xs sm:text-sm font-medium text-[#2D1419]">
                {formatEventDate(config.date, "short")}
              </p>
            </div>
            <div className="p-4 sm:p-5">
              <span className="block text-[10px] uppercase tracking-[0.24em] text-[#8B5E66] font-semibold">
                Уақыты
              </span>
              <p className="mt-1 text-xs sm:text-sm font-medium text-[#2D1419] tabular-nums">
                {config.time || "—"}
              </p>
            </div>
          </div>

          {config.maps_url && (
            <div className="p-5">
              <a
                href={config.maps_url}
                target="_blank"
                rel="noopener noreferrer"
                className="w-full py-3.5 px-4 bg-[#461B24] text-[#FDF7F2] text-xs font-semibold uppercase tracking-[0.22em] flex items-center justify-between hover:bg-[#5E2531] transition-colors"
              >
                <span>Картадан ашу</span>
                <ArrowUpRight className="w-4 h-4" />
              </a>
            </div>
          )}
        </motion.div>

        {/* Warm-Framed Map */}
        {config.maps_embed && (
          <motion.div
            initial={{ opacity: 0, y: 14 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.6 }}
            className="w-full h-[290px] border border-[#DFC4B8] bg-[#EFE2DA] overflow-hidden"
          >
            <iframe
              title={config.location || "Мекенжай картасы"}
              src={config.maps_embed}
              width="100%"
              height="100%"
              style={{ border: 0 }}
              allowFullScreen=""
              loading="lazy"
              referrerPolicy="no-referrer-when-downgrade"
              className="w-full h-full grayscale contrast-[1.04] hover:grayscale-0 transition-all duration-700"
            />
          </motion.div>
        )}
      </div>
    </section>
  );
}
