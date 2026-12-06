import { useEffect, useRef, useState } from "react";
import {
  BACKGROUND_FALLBACK_COLORS,
  BACKGROUND_IMAGES,
  BACKGROUND_THEMES,
  resolveBackgroundTheme,
} from "@/features/invitation/lib/background-theme";

export default function FixedBackground({ triggerRef }) {
  const [activeTheme, setActiveTheme] = useState(BACKGROUND_THEMES.HERO);
  const [loadedLayers, setLoadedLayers] = useState({
    [BACKGROUND_THEMES.HERO]: false,
    [BACKGROUND_THEMES.WISHES]: false,
  });
  const heroImgRef = useRef(null);
  const wishesImgRef = useRef(null);

  const markLayerLoaded = (theme) => {
    setLoadedLayers((prev) => (prev[theme] ? prev : { ...prev, [theme]: true }));
  };

  // Sync already-cached images and ensure both mounted bitmaps are decoded ahead of scroll swaps
  useEffect(() => {
    const entries = [
      [BACKGROUND_THEMES.HERO, heroImgRef.current],
      [BACKGROUND_THEMES.WISHES, wishesImgRef.current],
    ];

    entries.forEach(([theme, imgEl]) => {
      if (!imgEl) return;

      if (imgEl.complete && imgEl.naturalWidth > 0) {
        markLayerLoaded(theme);
      }

      if (typeof imgEl.decode === "function") {
        imgEl
          .decode()
          .then(() => {
            if (imgEl.naturalWidth > 0) {
              markLayerLoaded(theme);
            }
          })
          .catch((err) => {
            console.warn(
              `[FixedBackground] Image decode skipped for ${imgEl.getAttribute("src")}:`,
              err,
            );
          });
      }
    });
  }, []);

  // Track the curtain boundary between Events and Location (including iOS visualViewport resizes)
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

    const visualViewport = window.visualViewport;
    window.addEventListener("scroll", scheduleSync, { passive: true });
    window.addEventListener("resize", scheduleSync, { passive: true });
    window.addEventListener("orientationchange", scheduleSync, {
      passive: true,
    });
    visualViewport?.addEventListener("resize", scheduleSync, { passive: true });

    return () => {
      window.removeEventListener("scroll", scheduleSync);
      window.removeEventListener("resize", scheduleSync);
      window.removeEventListener("orientationchange", scheduleSync);
      visualViewport?.removeEventListener("resize", scheduleSync);
      if (rafId !== null) {
        window.cancelAnimationFrame(rafId);
      }
    };
  }, [triggerRef]);

  const isHeroActive = activeTheme === BACKGROUND_THEMES.HERO;

  return (
    <div
      className="fixed-backdrop"
      data-active-theme={activeTheme}
      style={{ backgroundColor: BACKGROUND_FALLBACK_COLORS[activeTheme] }}
      aria-hidden="true"
    >
      {/* Wishes layer stays mounted underneath with solid dark fallback so white text is always readable */}
      <div
        className="fixed-backdrop__layer"
        style={{
          backgroundColor: BACKGROUND_FALLBACK_COLORS[BACKGROUND_THEMES.WISHES],
        }}
      >
        <img
          ref={wishesImgRef}
          src={BACKGROUND_IMAGES[BACKGROUND_THEMES.WISHES]}
          alt=""
          loading="eager"
          decoding="async"
          onLoad={() => markLayerLoaded(BACKGROUND_THEMES.WISHES)}
          className="fixed-backdrop__img"
          style={{
            opacity: loadedLayers[BACKGROUND_THEMES.WISHES] ? 1 : 0,
          }}
        />
      </div>
      {/* Hero layer sits above and toggles opacity invisibly behind the opaque Events curtain */}
      <div
        className="fixed-backdrop__layer fixed-backdrop__layer--top"
        style={{
          backgroundColor: BACKGROUND_FALLBACK_COLORS[BACKGROUND_THEMES.HERO],
          opacity: isHeroActive ? 1 : 0,
        }}
      >
        <img
          ref={heroImgRef}
          src={BACKGROUND_IMAGES[BACKGROUND_THEMES.HERO]}
          alt=""
          loading="eager"
          decoding="async"
          onLoad={() => markLayerLoaded(BACKGROUND_THEMES.HERO)}
          className="fixed-backdrop__img"
          style={{
            opacity: loadedLayers[BACKGROUND_THEMES.HERO] ? 1 : 0,
          }}
        />
      </div>
    </div>
  );
}
