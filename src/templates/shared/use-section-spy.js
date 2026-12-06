import { useState, useEffect, useCallback } from "react";

/**
 * Shared IntersectionObserver section spy + smooth scroll helper for template navbars.
 * @param {string[]} sectionIds
 */
export function useSectionSpy(sectionIds) {
  const [activeSection, setActiveSection] = useState(sectionIds[0] || "hero");

  const scrollToSection = useCallback((e, href, id) => {
    if (e?.preventDefault) {
      e.preventDefault();
    }
    const element = document.querySelector(href);
    if (element) {
      setActiveSection(id);
      element.scrollIntoView({
        behavior: "smooth",
        block: "start",
      });
    }
  }, []);

  useEffect(() => {
    if (typeof window === "undefined" || typeof IntersectionObserver === "undefined") {
      return undefined;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting && sectionIds.includes(entry.target.id)) {
            setActiveSection(entry.target.id);
          }
        });
      },
      {
        root: null,
        rootMargin: "-20% 0px -80% 0px",
        threshold: 0,
      },
    );

    sectionIds.forEach((id) => {
      const element = document.getElementById(id);
      if (element) {
        observer.observe(element);
      }
    });

    return () => observer.disconnect();
  }, [sectionIds]);

  return { activeSection, setActiveSection, scrollToSection };
}
