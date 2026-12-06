export const BACKGROUND_THEMES = {
  HERO: "hero",
  WISHES: "wishes",
};

export const BACKGROUND_IMAGES = {
  [BACKGROUND_THEMES.HERO]: "/images/hero_bg.webp",
  [BACKGROUND_THEMES.WISHES]: "/images/wishes_bg.webp",
};

export const LANDING_BACKGROUND_IMAGE = "/images/landing_bg.webp";

export const PRELOAD_BACKGROUND_IMAGES = [
  LANDING_BACKGROUND_IMAGE,
  BACKGROUND_IMAGES[BACKGROUND_THEMES.HERO],
  BACKGROUND_IMAGES[BACKGROUND_THEMES.WISHES],
];

export const BACKGROUND_FALLBACK_COLORS = {
  [BACKGROUND_THEMES.HERO]: "#f4f5f7",
  [BACKGROUND_THEMES.WISHES]: "#141210",
};

/**
 * Pure threshold resolver for the fixed background layer.
 * Flips from hero to wishes the moment the opaque Events/Location boundary
 * enters the bottom of the viewport (while Events fully covers Hero above).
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

  return boundaryTop <= viewportHeight
    ? BACKGROUND_THEMES.WISHES
    : BACKGROUND_THEMES.HERO;
}

const preloadedImages = new Map();

/**
 * Eagerly fetches and decodes the background images into browser memory
 * and retains references so browsers (notably iOS Safari) keep bitmaps warm.
 *
 * @param {string[]} [urls]
 */
export function preloadBackgroundImages(urls = PRELOAD_BACKGROUND_IMAGES) {
  if (typeof window === "undefined" || typeof Image === "undefined") {
    return;
  }

  urls.forEach((src) => {
    if (!src || preloadedImages.has(src)) {
      return;
    }

    const img = new Image();
    img.decoding = "async";
    if ("fetchPriority" in img) {
      img.fetchPriority = "high";
    }
    preloadedImages.set(src, img);

    img.onerror = () => {
      preloadedImages.delete(src);
    };
    img.src = src;

    if (typeof img.decode === "function") {
      img.decode().catch((err) => {
        preloadedImages.delete(src);
        console.warn(`[FixedBackground] Failed to pre-decode ${src}:`, err);
      });
    }
  });
}

/**
 * Clears the preload cache (used in unit tests).
 */
export function resetPreloadedBackgroundImages() {
  preloadedImages.clear();
}
