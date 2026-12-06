export const BACKGROUND_THEMES = {
  HERO: "hero",
  WISHES: "wishes",
};

export const BACKGROUND_IMAGES = {
  [BACKGROUND_THEMES.HERO]: "/images/hero_bg.jpg",
  [BACKGROUND_THEMES.WISHES]: "/images/wishes_bg.png",
};

export const BACKGROUND_FALLBACK_COLORS = {
  [BACKGROUND_THEMES.HERO]: "#f4f5f7",
  [BACKGROUND_THEMES.WISHES]: "#141210",
};

/**
 * Pure threshold resolver for the fixed background layer.
 * Flips between the hero and wishes backgrounds when the opaque curtain
 * boundary (between Events and Location) crosses the viewport midpoint.
 *
 * @param {number} boundaryTop - getBoundingClientRect().top of the curtain boundary element
 * @param {number} viewportHeight - window.innerHeight
 * @returns {"hero" | "wishes"}
 */
export function resolveBackgroundTheme(boundaryTop, viewportHeight) {
  if (
    !Number.isFinite(boundaryTop) ||
    !Number.isFinite(viewportHeight) ||
    viewportHeight <= 0
  ) {
    return BACKGROUND_THEMES.HERO;
  }

  return boundaryTop <= viewportHeight * 0.5
    ? BACKGROUND_THEMES.WISHES
    : BACKGROUND_THEMES.HERO;
}

const preloadedImageUrls = new Set();

/**
 * Eagerly fetches and decodes the fixed background images into browser memory
 * so switching layers never waits on network I/O or on-demand image decoding.
 *
 * @param {string[]} [urls]
 */
export function preloadBackgroundImages(
  urls = Object.values(BACKGROUND_IMAGES),
) {
  if (typeof window === "undefined" || typeof Image === "undefined") {
    return;
  }

  urls.forEach((src) => {
    if (!src || preloadedImageUrls.has(src)) {
      return;
    }

    preloadedImageUrls.add(src);
    const img = new Image();
    img.decoding = "async";
    img.src = src;

    if (typeof img.decode === "function") {
      img.decode().catch((err) => {
        console.warn(`[FixedBackground] Failed to pre-decode ${src}:`, err);
      });
    }
  });
}

/**
 * Clears the preload cache (used in unit tests).
 */
export function resetPreloadedBackgroundImages() {
  preloadedImageUrls.clear();
}
