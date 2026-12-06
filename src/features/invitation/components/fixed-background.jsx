import { useEffect, useRef, useState } from "react";
import {
  BACKGROUND_FALLBACK_COLORS,
  BACKGROUND_IMAGES,
  BACKGROUND_THEMES,
  resolveBackgroundTheme,
} from "@/features/invitation/lib/background-theme";

export default function FixedBackground({ triggerRef }) {
  const [activeTheme, setActiveTheme] = useState(BACKGROUND_THEMES.HERO);
  const heroImgRef = useRef(null);
  const wishesImgRef = useRef(null);

  // Ensure both mounted background bitmaps are decoded ahead of any scroll swap
  useEffect(() => {
    [heroImgRef.current, wishesImgRef.current].forEach((imgEl) => {
      if (imgEl && typeof imgEl.decode === "function") {
        imgEl.decode().catch((err) => {
          console.warn(
            `[FixedBackground] Image decode skipped for ${imgEl.getAttribute("src")}:`,
            err,
          );
        });
      }
    });
  }, []);

  // Track the midpoint boundary between opaque curtain sections (Events / Location)
  useEffect(() => {
    let rafId = null;

    const syncTheme = () => {
      rafId = null;
      const boundaryEl = triggerRef?.current;
      if (!boundaryEl) {
        return;
      }

      const { top } = boundaryEl.getBoundingClientRect();
      const nextTheme = resolveBackgroundTheme(top, window.innerHeight);
      setActiveTheme((prev) => (prev === nextTheme ? prev : nextTheme));
    };

    const scheduleSync = () => {
      if (rafId !== null) {
        return;
      }
      rafId = window.requestAnimationFrame(syncTheme);
    };

    syncTheme();

    window.addEventListener("scroll", scheduleSync, { passive: true });
    window.addEventListener("resize", scheduleSync, { passive: true });
    window.addEventListener("orientationchange", scheduleSync, {
      passive: true,
    });

    return () => {
      window.removeEventListener("scroll", scheduleSync);
      window.removeEventListener("resize", scheduleSync);
      window.removeEventListener("orientationchange", scheduleSync);
      if (rafId !== null) {
        window.cancelAnimationFrame(rafId);
      }
    };
  }, [triggerRef]);

  const isHeroActive = activeTheme === BACKGROUND_THEMES.HERO;

  return (
    <div className="fixed-backdrop" aria-hidden="true">
      {/* Wishes layer stays mounted at opacity: 1 underneath so iOS Safari keeps its bitmap decoded */}
      <img
        ref={wishesImgRef}
        src={BACKGROUND_IMAGES[BACKGROUND_THEMES.WISHES]}
        alt=""
        loading="eager"
        decoding="async"
        className="fixed-backdrop__layer"
        style={{
          backgroundColor: BACKGROUND_FALLBACK_COLORS[BACKGROUND_THEMES.WISHES],
        }}
      />
      {/* Hero layer sits above and toggles opacity invisibly behind the opaque curtain sections */}
      <img
        ref={heroImgRef}
        src={BACKGROUND_IMAGES[BACKGROUND_THEMES.HERO]}
        alt=""
        loading="eager"
        decoding="async"
        className="fixed-backdrop__layer fixed-backdrop__layer--top"
        style={{
          backgroundColor: BACKGROUND_FALLBACK_COLORS[BACKGROUND_THEMES.HERO],
          opacity: isHeroActive ? 1 : 0,
        }}
      />
    </div>
  );
}
