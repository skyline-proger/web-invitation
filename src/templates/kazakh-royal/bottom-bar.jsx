import { useMemo } from "react";
import { motion } from "framer-motion";
import { Home, CalendarHeart, MapPin, MessageCircleHeart } from "lucide-react";
import { cn } from "@/lib/utils";
import { useSectionSpy } from "@/templates/shared/use-section-spy";

const NAV_ITEMS = [
  { icon: Home, label: "Басты", href: "#hero", id: "hero" },
  { icon: CalendarHeart, label: "Бағдарлама", href: "#event", id: "event" },
  { icon: MapPin, label: "Мекенжай", href: "#location", id: "location" },
  { icon: MessageCircleHeart, label: "Тілек", href: "#wishes", id: "wishes" },
];

export default function KazakhRoyalBottomBar() {
  const sectionIds = useMemo(() => NAV_ITEMS.map((item) => item.id), []);
  const { activeSection, scrollToSection } = useSectionSpy(sectionIds);

  return (
    <div className="fixed bottom-0 left-0 right-0 z-50 flex justify-center px-4 pb-4 pointer-events-none font-editorial">
      <motion.nav
        initial={{ y: 70, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        transition={{ duration: 0.45, ease: "easeOut" }}
        aria-label="Шақыру навигациясы"
        className="pointer-events-auto flex items-center gap-0.5 sm:gap-1 px-2 py-2 rounded-full bg-[#0B2D26]/95 backdrop-blur-md border border-[#D8B772]/45 shadow-[0_14px_34px_rgba(0,0,0,0.35)] max-w-full"
      >
        {NAV_ITEMS.map((item) => {
          const isActive = activeSection === item.id;
          return (
            <a
              key={item.id}
              href={item.href}
              onClick={(e) => scrollToSection(e, item.href, item.id)}
              className={cn(
                "flex flex-col items-center justify-center px-2.5 sm:px-3.5 py-1.5 rounded-full transition-colors min-w-[60px]",
                isActive
                  ? "bg-[#D8B772]/20 text-[#F2DA9C]"
                  : "text-[#FAF5EB]/70 hover:text-[#FAF5EB]",
              )}
            >
              <item.icon className="w-4 h-4 mb-0.5" />
              <span className="text-[10px] font-semibold tracking-wide">
                {item.label}
              </span>
            </a>
          );
        })}
      </motion.nav>
    </div>
  );
}
