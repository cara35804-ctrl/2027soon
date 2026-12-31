/**
 * Pure device-capability helper that scales canvas particle budgets, DPR, and
 * frame pacing so animations stay smooth on both iPhones/low-power devices and
 * widescreen desktops while conserving battery.
 */

export type PerformanceTier = 'low' | 'medium' | 'high';

export interface DeviceHints {
  hardwareConcurrency?: number;
  deviceMemory?: number;
  viewportWidth: number;
  viewportHeight: number;
  isTouchDevice?: boolean;
  isIOS?: boolean;
  reducedMotion?: boolean;
}

export interface PerformanceBudget {
  tier: PerformanceTier;
  maxDpr: number;
  maxStars: number;
  maxDust: number;
  maxParticles: number;
  burstBaseCount: number;
  confettiCap: number;
  maxSmoke: number;
  minFrameMs: number;
  enableReflections: boolean;
}

export function detectPerformanceTier(hints: DeviceHints): PerformanceTier {
  if (hints.reducedMotion) {
    return 'low';
  }

  const cores = hints.hardwareConcurrency ?? 4;
  const memory = hints.deviceMemory ?? 4;
  const isSmallScreen = Math.min(hints.viewportWidth, hints.viewportHeight) < 600;
  const area = hints.viewportWidth * hints.viewportHeight;

  if (cores <= 2 || memory <= 2) {
    return 'low';
  }

  if (cores <= 4 || memory <= 4 || isSmallScreen || hints.isIOS) {
    return 'medium';
  }

  if (area >= 900_000 && cores >= 6 && memory >= 6 && !hints.isTouchDevice) {
    return 'high';
  }

  return 'medium';
}

export function getPerformanceBudget(tier: PerformanceTier, isCompact: boolean): PerformanceBudget {
  if (tier === 'low') {
    return {
      tier: 'low',
      maxDpr: 1,
      maxStars: isCompact ? 75 : 110,
      maxDust: isCompact ? 12 : 18,
      maxParticles: 420,
      burstBaseCount: isCompact ? 30 : 42,
      confettiCap: isCompact ? 36 : 55,
      maxSmoke: 12,
      minFrameMs: 32, // ~30fps cap for battery & low-end stability
      enableReflections: false,
    };
  }

  if (tier === 'medium') {
    return {
      tier: 'medium',
      maxDpr: 1.5,
      maxStars: isCompact ? 120 : 190,
      maxDust: isCompact ? 20 : 32,
      maxParticles: 760,
      burstBaseCount: isCompact ? 42 : 64,
      confettiCap: isCompact ? 64 : 110,
      maxSmoke: 24,
      minFrameMs: 0,
      enableReflections: true,
    };
  }

  return {
    tier: 'high',
    maxDpr: 1.5,
    maxStars: 260,
    maxDust: 48,
    maxParticles: 1100,
    burstBaseCount: 78,
    confettiCap: 150,
    maxSmoke: 36,
    minFrameMs: 0,
    enableReflections: true,
  };
}

export function collectRuntimeDeviceHints(): DeviceHints {
  if (typeof window === 'undefined') {
    return { viewportWidth: 1280, viewportHeight: 720 };
  }

  const nav = navigator as Navigator & { deviceMemory?: number };
  const ua = nav.userAgent || '';
  const isIOS =
    /iPad|iPhone|iPod/.test(ua) ||
    (nav.platform === 'MacIntel' && nav.maxTouchPoints > 1);
  const isTouchDevice =
    nav.maxTouchPoints > 0 || window.matchMedia?.('(pointer: coarse)').matches;
  const reducedMotion = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

  return {
    hardwareConcurrency: nav.hardwareConcurrency,
    deviceMemory: nav.deviceMemory,
    viewportWidth: window.innerWidth,
    viewportHeight: window.innerHeight,
    isTouchDevice,
    isIOS,
    reducedMotion,
  };
}
