import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import {
  BACKGROUND_THEMES,
  resolveBackgroundTheme,
  preloadBackgroundImages,
  resetPreloadedBackgroundImages,
} from "./background-theme.js";

describe("resolveBackgroundTheme", () => {
  it("returns HERO when the curtain boundary is below the viewport midpoint", () => {
    expect(resolveBackgroundTheme(1200, 800)).toBe(BACKGROUND_THEMES.HERO);
    expect(resolveBackgroundTheme(401, 800)).toBe(BACKGROUND_THEMES.HERO);
  });

  it("returns WISHES when the curtain boundary reaches or passes above the viewport midpoint", () => {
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
    expect(createdImages[0].decode).toHaveBeenCalledTimes(1);
    expect(createdImages[1].src).toBe("/images/b.png");
    expect(createdImages[1].decode).toHaveBeenCalledTimes(1);
  });

  it("logs a warning instead of throwing when decode rejects", async () => {
    const warnSpy = vi.spyOn(console, "warn").mockImplementation(() => {});
    const decodeError = new Error("decode failed");

    class MockImage {
      constructor() {
        this.src = "";
        this.decoding = "";
        this.decode = vi.fn(() => Promise.reject(decodeError));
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
  });

  it("is a no-op outside browser environments", () => {
    globalThis.window = undefined;
    expect(() => preloadBackgroundImages(["/images/a.jpg"])).not.toThrow();
  });
});
