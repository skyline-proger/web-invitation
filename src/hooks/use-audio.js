import { useState, useRef, useEffect, useCallback } from "react";

export const DEFAULT_AUDIO_SRC =
  "https://ia600506.us.archive.org/17/items/leberch-invitation-wedding-375839/leberch-invitation-wedding-375839.mp3";

/**
 * Custom hook for managing audio playback.
 * Designed to work with browser autoplay policies by starting
 * audio during user interaction (e.g., button click).
 *
 * @param {Object} options - Audio configuration options
 * @param {string|null} options.src - Audio source URL
 * @param {boolean} options.loop - Whether to loop the audio
 * @returns {Object} Audio state and controls
 */
export function useAudio(options = {}) {
  const { src = DEFAULT_AUDIO_SRC, loop = true } = options;

  const [isPlaying, setIsPlaying] = useState(false);
  const [isReady, setIsReady] = useState(false);
  const audioRef = useRef(null);
  const wasPlayingRef = useRef(false);

  // Initialize audio element
  useEffect(() => {
    if (!src) {
      setIsReady(false);
      setIsPlaying(false);
      return undefined;
    }

    const audio = new Audio(src);
    audio.loop = loop;
    audio.preload = "auto";
    audioRef.current = audio;
    setIsReady(false);
    setIsPlaying(false);

    const handleCanPlay = () => setIsReady(true);
    const handlePlay = () => {
      setIsPlaying(true);
      wasPlayingRef.current = true;
    };
    const handlePause = () => setIsPlaying(false);
    const handleError = () => {
      console.error("Audio failed to load:", src, audio.error?.message || "");
      setIsPlaying(false);
      setIsReady(false);
    };

    audio.addEventListener("canplaythrough", handleCanPlay);
    audio.addEventListener("play", handlePlay);
    audio.addEventListener("pause", handlePause);
    audio.addEventListener("error", handleError);

    return () => {
      audio.removeEventListener("canplaythrough", handleCanPlay);
      audio.removeEventListener("play", handlePlay);
      audio.removeEventListener("pause", handlePause);
      audio.removeEventListener("error", handleError);
      audio.pause();
      if (audioRef.current === audio) {
        audioRef.current = null;
      }
    };
  }, [src, loop]);

  // Handle visibility changes - pause when tab is hidden
  useEffect(() => {
    const handleVisibilityChange = () => {
      if (!audioRef.current) return;

      if (document.hidden) {
        wasPlayingRef.current = isPlaying;
        if (isPlaying) {
          audioRef.current.pause();
        }
      } else if (wasPlayingRef.current) {
        audioRef.current.play().catch(console.error);
      }
    };

    const handleWindowBlur = () => {
      if (!audioRef.current) return;
      wasPlayingRef.current = isPlaying;
      if (isPlaying) {
        audioRef.current.pause();
      }
    };

    const handleWindowFocus = () => {
      if (!audioRef.current) return;
      if (wasPlayingRef.current) {
        audioRef.current.play().catch(console.error);
      }
    };

    document.addEventListener("visibilitychange", handleVisibilityChange);
    window.addEventListener("blur", handleWindowBlur);
    window.addEventListener("focus", handleWindowFocus);

    return () => {
      document.removeEventListener("visibilitychange", handleVisibilityChange);
      window.removeEventListener("blur", handleWindowBlur);
      window.removeEventListener("focus", handleWindowFocus);
    };
  }, [isPlaying]);

  // Handle page unload
  useEffect(() => {
    const handleBeforeUnload = () => {
      if (audioRef.current) {
        audioRef.current.pause();
      }
    };

    window.addEventListener("beforeunload", handleBeforeUnload);
    return () => window.removeEventListener("beforeunload", handleBeforeUnload);
  }, []);

  // Play audio - must be called from user interaction handler
  const play = useCallback(async () => {
    if (!audioRef.current) return false;
    try {
      await audioRef.current.play();
      return true;
    } catch (error) {
      console.error("Audio playback failed:", error);
      return false;
    }
  }, []);

  // Pause audio
  const pause = useCallback(() => {
    if (!audioRef.current) return;
    audioRef.current.pause();
    wasPlayingRef.current = false;
  }, []);

  // Toggle play/pause
  const toggle = useCallback(async () => {
    if (!audioRef.current) return;
    if (isPlaying) {
      pause();
    } else {
      await play();
    }
  }, [isPlaying, play, pause]);

  return {
    isPlaying,
    isReady,
    play,
    pause,
    toggle,
  };
}
