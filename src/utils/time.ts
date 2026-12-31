/**
 * Pure countdown, progress, and Cambodia timezone (UTC+7) helpers.
 */

export const CAMBODIA_TIME_ZONE = 'Asia/Phnom_Penh';

/** Start of 2026 in Cambodia (2026-01-01 00:00:00 UTC+7 = 2025-12-31 17:00:00 UTC). */
export const YEAR_2026_START_MS = Date.UTC(2025, 11, 31, 17, 0, 0, 0);

/** Target moment: 2027-01-01 00:00:00 UTC+7 = 2026-12-31 17:00:00 UTC. */
export const TARGET_2027_MS = Date.UTC(2026, 11, 31, 17, 0, 0, 0);

export interface CountdownSnapshot {
  totalMs: number;
  totalSeconds: number;
  days: number;
  hours: number;
  minutes: number;
  seconds: number;
  isNewYear: boolean;
  isFinalMinute: boolean;
  isFinalTenSeconds: boolean;
  progressPercent: number;
}

/**
 * Pads a non-negative integer to at least 2 digits.
 */
export function padTwo(value: number): string {
  const safe = Math.max(0, Math.floor(value));
  return safe.toString().padStart(2, '0');
}

/**
 * Computes exact remaining time until 2027-01-01 00:00:00 Cambodia time (UTC+7)
 * and elapsed progress percentage across calendar year 2026 (UTC+7).
 */
export function getCountdownSnapshot(
  nowMs: number,
  forceCelebrate = false
): CountdownSnapshot {
  const rawRemaining = TARGET_2027_MS - nowMs;
  const clampedRemaining = forceCelebrate ? 0 : Math.max(0, rawRemaining);
  const isNewYear = forceCelebrate || rawRemaining <= 0;

  const effectiveSeconds = isNewYear ? 0 : Math.ceil(clampedRemaining / 1000);

  const days = Math.floor(effectiveSeconds / 86400);
  const hours = Math.floor((effectiveSeconds % 86400) / 3600);
  const minutes = Math.floor((effectiveSeconds % 3600) / 60);
  const seconds = effectiveSeconds % 60;

  const yearSpan = TARGET_2027_MS - YEAR_2026_START_MS;
  const elapsed = forceCelebrate ? yearSpan : nowMs - YEAR_2026_START_MS;
  const progressPercent = Math.min(100, Math.max(0, (elapsed / yearSpan) * 100));

  return {
    totalMs: clampedRemaining,
    totalSeconds: effectiveSeconds,
    days,
    hours,
    minutes,
    seconds,
    isNewYear,
    isFinalMinute: !isNewYear && effectiveSeconds <= 60,
    isFinalTenSeconds: !isNewYear && effectiveSeconds >= 1 && effectiveSeconds <= 10,
    progressPercent,
  };
}

/**
 * Formats the progress percentage with clean precision so late-December
 * countdowns still visibly reflect progress without falsely rounding to 100%.
 */
export function formatProgress(progressPercent: number): string {
  if (progressPercent >= 100) return '100%';
  if (progressPercent <= 0) return '0%';
  if (progressPercent >= 99.99995) return '99.9999%';
  if (progressPercent >= 99.9) return `${progressPercent.toFixed(4)}%`;
  if (progressPercent >= 99) return `${progressPercent.toFixed(3)}%`;
  return `${progressPercent.toFixed(2)}%`;
}

export interface CambodiaClock {
  time: string;
  date: string;
}

const timeFormatter = new Intl.DateTimeFormat('en-GB', {
  timeZone: CAMBODIA_TIME_ZONE,
  hour: '2-digit',
  minute: '2-digit',
  second: '2-digit',
  hour12: false,
});

const dateFormatterEn = new Intl.DateTimeFormat('en-US', {
  timeZone: CAMBODIA_TIME_ZONE,
  weekday: 'short',
  month: 'short',
  day: 'numeric',
  year: 'numeric',
});

const dateFormatterKm = new Intl.DateTimeFormat('km-KH', {
  timeZone: CAMBODIA_TIME_ZONE,
  weekday: 'short',
  month: 'short',
  day: 'numeric',
  year: 'numeric',
});

/**
 * Returns the live Cambodia local time (ICT / UTC+7) and formatted date string.
 */
export function formatCambodiaClock(
  nowMs: number,
  locale: 'en' | 'km' = 'en'
): CambodiaClock {
  const date = new Date(nowMs);
  const formattedDate =
    locale === 'km'
      ? dateFormatterKm.format(date)
      : dateFormatterEn.format(date);
  return {
    time: timeFormatter.format(date),
    date: formattedDate,
  };
}

/**
 * Parses boolean URL query flags (?celebrate=1, ?final10=1).
 */
export function hasQueryFlag(search: string, key: string): boolean {
  try {
    const params = new URLSearchParams(search);
    const val = params.get(key);
    return val === '1' || val === 'true';
  } catch {
    return false;
  }
}

export function hasCelebrateQueryFlag(search: string): boolean {
  return hasQueryFlag(search, 'celebrate');
}

export function hasFinalTenQueryFlag(search: string): boolean {
  return hasQueryFlag(search, 'final10');
}
