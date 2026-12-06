import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import {
  BACKGROUND_THEMES,
  resolveBackgroundTheme,
  preloadBackgroundImages,
  resetPreloadedBackgroundImages,
} from "./background-theme.js";

describe("resolveBackgroundTheme", () => {
  it("returns HERO while the curtain boundary is below the viewport bottom", () => {
    expect(resolveBackgroundTheme(1200, 800)).toBe(BACKGROUND_THEMES.HERO);
    expect(resolveBackgroundTheme(801, 800)).toBe(BACKGROUND_THEMES.HERO);
  });

  it("returns WISHES the moment the curtain boundary enters the viewport bottom", () => {
    expect(resolveBackgroundTheme(800, 800)).toBe(BACKGROUND_THEMES.WISHES);
    expect(resolveBackgroundTheme(400, 800)).toBe(BACKGROUND_THEMES.WISHES);
    expect(resolveBackgroundTheme(0, 800)).toBe(BACKGROUND_THEMES.WISHES);
    expect(resolveBackgroundTheme(-900, 800)).toBe(BACKGROUND_THEMES.WISHES);
  });

  it("falls back safely to HERO on invalid or non-finite measurements", () => {
    expect(resolveBackgroundTheme(NaN, 800)).toBe(BACKGROUND_THEMES.HERO);
    expect(resolveBackgroundTheme(200, 0)).toBe(BACKGROUND_THEMES.HERO);
    expect(resolveBackgroundTheme(200, -100)).toBe(BACKGROUND_THEMES.HERO);
    expect(resolveBackgroundTheme(Infinity, 800)).toBe(BACKGROUND_THEMES.HERO);
    expect(resolveBackgroundTheme(undefined, undefined)).toBe(
      BACKGROUND_THEMES.HERO,
    );
  });
});

describe("preloadBackgroundImages", () => {
  const originalWindow = globalThis.window;
  const originalImage = globalThis.Image;

  beforeEach(() => {
    resetPreloadedBackgroundImages();
  });

  afterEach(() => {
    globalThis.window = originalWindow;
    globalThis.Image = originalImage;
    vi.restoreAllMocks();
  });

  it("preloads and decodes each unique URL only once", async () => {
    const createdImages = [];
    class MockImage {
      constructor() {
        this.src = "";
        this.decoding = "";
        this.fetchPriority = "";
        this.decode = vi.fn(() => Promise.resolve());
        createdImages.push(this);
      }
    }

    globalThis.window = {};
    globalThis.Image = MockImage;

    preloadBackgroundImages(["/images/a.jpg", "/images/b.png"]);
    preloadBackgroundImages(["/images/a.jpg", "/images/b.png"]);

    expect(createdImages).toHaveLength(2);
    expect(createdImages[0].src).toBe("/images/a.jpg");
    expect(createdImages[0].decoding).toBe("async");
    expect(createdImages[0].fetchPriority).toBe("high");
    expect(createdImages[0].decode).toHaveBeenCalledTimes(1);
    expect(createdImages[1].src).toBe("/images/b.png");
    expect(createdImages[1].decode).toHaveBeenCalledTimes(1);
  });

  it("evicts failed entries and logs a warning so retries can succeed", async () => {
    const warnSpy = vi.spyOn(console, "warn").mockImplementation(() => {});
    const decodeError = new Error("decode failed");
    let attempts = 0;

    class MockImage {
      constructor() {
        attempts += 1;
        this.src = "";
        this.decoding = "";
        this.decode = vi.fn(() =>
          attempts === 1 ? Promise.reject(decodeError) : Promise.resolve(),
        );
      }
    }

    globalThis.window = {};
    globalThis.Image = MockImage;

    preloadBackgroundImages(["/images/broken.png"]);

    await Promise.resolve();
    expect(warnSpy).toHaveBeenCalledWith(
      "[FixedBackground] Failed to pre-decode /images/broken.png:",
      decodeError,
    );

    preloadBackgroundImages(["/images/broken.png"]);
    expect(attempts).toBe(2);
  });

  it("is a no-op outside browser environments", () => {
    globalThis.window = undefined;
    expect(() => preloadBackgroundImages(["/images/a.jpg"])).not.toThrow();
  });
});
