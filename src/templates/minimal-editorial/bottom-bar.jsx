import { useMemo } from "react";
import { motion } from "framer-motion";
import { cn } from "@/lib/utils";
import { useSectionSpy } from "@/templates/shared/use-section-spy";

const NAV_ITEMS = [
  { label: "Басты", href: "#hero", id: "hero" },
  { label: "Кесте", href: "#event", id: "event" },
  { label: "Орын", href: "#location", id: "location" },
  { label: "ТІЛЕК", href: "#wishes", id: "wishes" },
];

export default function MinimalEditorialBottomBar() {
  const sectionIds = useMemo(() => NAV_ITEMS.map((item) => item.id), []);
  const { activeSection, scrollToSection } = useSectionSpy(sectionIds);

  return (
    <div className="fixed bottom-0 left-0 right-0 z-50 flex justify-center px-4 pb-4 pointer-events-none font-editorial">
      <motion.nav
        initial={{ y: 60, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        transition={{ duration: 0.4, ease: "easeOut" }}
        aria-label="Шақыру навигациясы"
        className="pointer-events-auto flex items-center divide-x divide-[#DFC4B8] bg-[#FFFDFB]/95 backdrop-blur-md border border-[#C59B87] shadow-[0_12px_30px_rgba(70,27,36,0.16)]"
      >
        {NAV_ITEMS.map((item) => {
          const isActive = activeSection === item.id;
          return (
            <a
              key={item.id}
              href={item.href}
              onClick={(e) => scrollToSection(e, item.href, item.id)}
              className={cn(
                "px-4 py-3 text-[10px] uppercase tracking-[0.2em] font-semibold transition-colors",
                isActive
                  ? "bg-[#461B24] text-[#FDF7F2]"
                  : "text-[#7A565E] hover:text-[#461B24]",
              )}
            >
              {item.label}
            </a>
          );
        })}
      </motion.nav>
    </div>
  );
}
