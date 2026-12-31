/**
 * Pure audio profile & polyphony helpers for the cinematic fireworks SFX engine.
 * Keeps pitch, boom depth, crackle richness, stereo panning, and volume curve
 * math decoupled from Web Audio nodes so every rule is unit-testable.
 */

export type FireworkBurstStyle =
  | 'peony'
  | 'willow'
  | 'ring'
  | 'chrysanthemum'
  | 'double';

export type AudioIntensityMode = 'normal' | 'final10' | 'celebration';

export interface LaunchSoundEvent {
  xNorm: number; // 0..1 across screen width
  hue: number; // 0..360
  intensity: number; // ~0.7..1.4
}

export interface ExplosionSoundEvent {
  xNorm: number; // 0..1 across screen width
  hue: number; // 0..360
  secondaryHue: number;
  style: FireworkBurstStyle;
  intensity: number; // ~0.7..1.4
}

export interface ExplosionSoundProfile {
  pan: number;
  scale: number;
  boomFreqHz: number;
  boomDurationSec: number;
  boomGain: number;
  burstCutoffHz: number;
  burstDurationSec: number;
  burstGain: number;
  crackleCount: number;
  crackleDurationSec: number;
  crackleGain: number;
  crackleBrightnessHz: number;
  reverbWet: number;
  distantEchoDelaySec: number;
  distantEchoGain: number;
  hasSecondaryBoom: boolean;
  secondaryBoomDelaySec: number;
}

export function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

/**
 * Maps normalized horizontal sky position (0..1) to a natural stereo pan
 * without extreme hard-left/right headphone fatigue.
 */
export function computeStereoPan(xNorm: number): number {
  const safeX = Number.isFinite(xNorm) ? clamp(xNorm, 0, 1) : 0.5;
  return (safeX * 2 - 1) * 0.78;
}

/**
 * Smooth perceptual volume mapping so low settings stay gentle while high
 * settings sound full and powerful.
 */
export function computePerceptualGain(volume: number): number {
  const v = clamp(volume, 0, 1);
  return v * (0.45 + 0.55 * v);
}

/**
 * Distinguishes warm hues (gold, red, amber, crimson) from cool hues
 * (sapphire, cyan, violet, emerald) to color each firework's acoustic tone.
 */
function hueWarmth(hue: number): number {
  const normalized = ((hue % 360) + 360) % 360;
  // Warm around 0..70 and 315..360
  if (normalized <= 70 || normalized >= 315) return 1;
  if (normalized >= 165 && normalized <= 290) return 0;
  return 0.5;
}

export function getExplosionProfile(
  event: ExplosionSoundEvent,
  mode: AudioIntensityMode,
  rng: () => number = Math.random
): ExplosionSoundProfile {
  const pan = computeStereoPan(event.xNorm);
  const modeBoost =
    mode === 'celebration' ? 1.18 : mode === 'final10' ? 1.12 : 1.0;
  const scale = clamp(event.intensity, 0.55, 1.38) * modeBoost;
  const warmth = hueWarmth(event.hue);

  // Subtle organic randomization so repeated bursts never sound identical
  const jitter = () => (rng() - 0.5) * 2; // -1..1

  let boomFreqHz = 86 + (1 - warmth) * 22 + jitter() * 14;
  let boomDurationSec = 0.58 + warmth * 0.16 + rng() * 0.14;
  let boomGain = (0.36 + warmth * 0.08) * scale;

  let burstCutoffHz = 1850 + (1 - warmth) * 900 + jitter() * 340;
  let burstDurationSec = 1.15 + rng() * 0.38;
  let burstGain = 0.38 * scale;

  let crackleCount = Math.round((4 + rng() * 4) * scale);
  let crackleDurationSec = 0.72 + rng() * 0.34;
  let crackleGain = (0.11 + (1 - warmth) * 0.04) * scale;
  let crackleBrightnessHz = 3100 + (1 - warmth) * 1400 + jitter() * 450;

  let reverbWet = 0.42 + (1 - clamp(event.intensity, 0.5, 1.2) * 0.35) * 0.25;
  let distantEchoDelaySec = 0.22 + rng() * 0.28;
  let distantEchoGain = 0.14 + rng() * 0.1;

  let hasSecondaryBoom = false;
  let secondaryBoomDelaySec = 0.16 + rng() * 0.12;

  switch (event.style) {
    case 'willow':
      // Deep golden boom + long trailing cascading glitter crackle
      boomFreqHz -= 12;
      boomDurationSec += 0.24;
      boomGain *= 1.14;
      crackleCount = Math.round(crackleCount * 1.65);
      crackleDurationSec = 1.55 + rng() * 0.45;
      crackleGain *= 1.18;
      reverbWet = clamp(reverbWet + 0.12, 0.25, 0.85);
      break;
    case 'double':
      // Dramatic dual-stage detonation
      hasSecondaryBoom = true;
      boomGain *= 1.08;
      burstDurationSec += 0.25;
      crackleCount = Math.round(crackleCount * 1.25);
      break;
    case 'ring':
      // Focused cinematic pop with crisp echo
      boomFreqHz += 10;
      burstCutoffHz += 550;
      burstDurationSec *= 0.88;
      distantEchoGain *= 1.3;
      break;
    case 'chrysanthemum':
      // Wide luminous boom + bright sparkling halo
      burstGain *= 1.08;
      crackleCount = Math.round(crackleCount * 1.35);
      crackleBrightnessHz += 500;
      break;
    case 'peony':
    default:
      break;
  }

  return {
    pan,
    scale: clamp(scale, 0.5, 1.65),
    boomFreqHz: clamp(boomFreqHz, 48, 160),
    boomDurationSec: clamp(boomDurationSec, 0.35, 1.25),
    boomGain: clamp(boomGain, 0.08, 0.62),
    burstCutoffHz: clamp(burstCutoffHz, 950, 4200),
    burstDurationSec: clamp(burstDurationSec, 0.65, 2.0),
    burstGain: clamp(burstGain, 0.08, 0.58),
    crackleCount: clamp(crackleCount, 2, 14),
    crackleDurationSec: clamp(crackleDurationSec, 0.4, 2.2),
    crackleGain: clamp(crackleGain, 0.04, 0.28),
    crackleBrightnessHz: clamp(crackleBrightnessHz, 2000, 6200),
    reverbWet: clamp(reverbWet, 0.2, 0.85),
    distantEchoDelaySec: clamp(distantEchoDelaySec, 0.14, 0.6),
    distantEchoGain: clamp(distantEchoGain, 0.05, 0.32),
    hasSecondaryBoom,
    secondaryBoomDelaySec: clamp(secondaryBoomDelaySec, 0.11, 0.36),
  };
}

/**
 * Prevents dense salvos from spawning too many overlapping voices and causing
 * distortion or CPU spikes on mobile devices.
 */
export function canTriggerVoice(
  activeVoices: number,
  maxVoices: number,
  nowMs: number,
  lastTriggerMs: number,
  minGapMs: number
): boolean {
  if (activeVoices >= maxVoices) return false;
  if (nowMs - lastTriggerMs < minGapMs) return false;
  return true;
}
