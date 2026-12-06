import { useEffect, useState } from "react";

export const COUNTDOWN_LABELS = {
  days: "күн",
  hours: "сағат",
  minutes: "минут",
  seconds: "секунд",
};

/**
 * Pure countdown calculator for a target ISO date string.
 * @param {string|Date|number} targetDate
 * @param {number} [nowMs=Date.now()]
 */
export function calculateCountdown(targetDate, nowMs = Date.now()) {
  const targetMs = new Date(targetDate).getTime();
  if (!Number.isFinite(targetMs) || !Number.isFinite(nowMs)) {
    return {
      isPast: true,
      days: 0,
      hours: 0,
      minutes: 0,
      seconds: 0,
      entries: [],
    };
  }

  const difference = targetMs - nowMs;
  if (difference <= 0) {
    return {
      isPast: true,
      days: 0,
      hours: 0,
      minutes: 0,
      seconds: 0,
      entries: [],
    };
  }

  const days = Math.floor(difference / (1000 * 60 * 60 * 24));
  const hours = Math.floor((difference / (1000 * 60 * 60)) % 24);
  const minutes = Math.floor((difference / (1000 * 60)) % 60);
  const seconds = Math.floor((difference / 1000) % 60);

  return {
    isPast: false,
    days,
    hours,
    minutes,
    seconds,
    entries: [
      { key: "days", label: COUNTDOWN_LABELS.days, value: days },
      { key: "hours", label: COUNTDOWN_LABELS.hours, value: hours },
      { key: "minutes", label: COUNTDOWN_LABELS.minutes, value: minutes },
      { key: "seconds", label: COUNTDOWN_LABELS.seconds, value: seconds },
    ],
  };
}

/**
 * Shared live 1-second countdown hook for all invitation templates.
 * @param {string|Date|number} targetDate
 */
export function useCountdown(targetDate) {
  const [countdown, setCountdown] = useState(() =>
    calculateCountdown(targetDate),
  );

  useEffect(() => {
    setCountdown(calculateCountdown(targetDate));
    const timer = setInterval(() => {
      setCountdown(calculateCountdown(targetDate));
    }, 1000);
    return () => clearInterval(timer);
  }, [targetDate]);

  return countdown;
}
