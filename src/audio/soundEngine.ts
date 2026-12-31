/**
 * Cinematic Web Audio API sound effects engine (completely independent from
 * the YouTube celebration music player).
 *
 * Features:
 * - Preloaded multi-variation stereo buffers synthesized on unlock for zero-
 *   latency playback across iPhone, iPad, Android, and PC (no 404 fetches).
 * - Realistic outdoor nighttime reverb impulse response (ConvolverNode) +
 *   distant skyline slapback echo (DelayNode).
 * - Stereo panning matched to each firework's sky position (StereoPannerNode).
 * - Color-, size-, and style-reactive booms, whistles, willow shimmer tails,
 *   double-detonation salvos, and organic pitch/timing randomization.
 * - Master DynamicsCompressor + soft-clipper bus + polyphony limiter to keep
 *   simultaneous fireworks huge, punchy, and distortion-free.
 * - Smooth perceptual volume transitions & optional external MP3/WAV loader.
 */

import {
  AudioIntensityMode,
  ExplosionSoundEvent,
  LaunchSoundEvent,
  canTriggerVoice,
  clamp,
  computePerceptualGain,
  computeStereoPan,
  getExplosionProfile,
} from './audioProfiles';

const MAX_EXPLOSION_VOICES = 7;
const MAX_LAUNCH_VOICES = 4;
const EXPLOSION_MIN_GAP_MS = 45;
const LAUNCH_MIN_GAP_MS = 75;

function createSoftClipCurve(samples = 1024): Float32Array<ArrayBuffer> {
  const curve = new Float32Array(new ArrayBuffer(samples * 4));
  for (let i = 0; i < samples; i++) {
    const x = (i * 2) / samples - 1;
    // Gentle hyperbolic saturation prevents harsh digital clipping on salvos
    curve[i] = Math.tanh(x * 1.15) / Math.tanh(1.15);
  }
  return curve;
}

/**
 * Generates a realistic pink-tinted rumble buffer (much warmer and more
 * cinematic than harsh raw white noise).
 */
function buildWarmNoiseBuffer(
  ctx: BaseAudioContext,
  durationSec: number,
  brownBlend: number
): AudioBuffer {
  const length = Math.floor(ctx.sampleRate * durationSec);
  const buffer = ctx.createBuffer(2, length, ctx.sampleRate);

  for (let ch = 0; ch < 2; ch++) {
    const data = buffer.getChannelData(ch);
    let b0 = 0;
    let b1 = 0;
    let b2 = 0;
    let brown = 0;

    for (let i = 0; i < length; i++) {
      const white = Math.random() * 2 - 1;
      // Paul Kellet pink filter approximation
      b0 = 0.997 * b0 + white * 0.029;
      b1 = 0.985 * b1 + white * 0.032;
      b2 = 0.95 * b2 + white * 0.048;
      const pink = (b0 + b1 + b2 + white * 0.18) * 1.4;

      brown = (brown + 0.02 * white) / 1.02;
      data[i] = clamp(pink * (1 - brownBlend) + brown * 3.1 * brownBlend, -1, 1);
    }
  }
  return buffer;
}

/**
 * Pre-renders crisp discrete micro-snap crackle clusters simulating magnesium
 * glitter & crackling star shells exploding across the night sky.
 */
function buildCrackleClusterBuffer(
  ctx: BaseAudioContext,
  durationSec: number,
  density: number
): AudioBuffer {
  const length = Math.floor(ctx.sampleRate * durationSec);
  const buffer = ctx.createBuffer(2, length, ctx.sampleRate);
  const sampleRate = ctx.sampleRate;

  for (let ch = 0; ch < 2; ch++) {
    const data = buffer.getChannelData(ch);
    const snapCount = Math.floor(density * durationSec);
    for (let s = 0; s < snapCount; s++) {
      const pos = Math.floor(Math.pow(Math.random(), 0.72) * (length - 256));
      const snapLen = 18 + Math.floor(Math.random() * 74);
      const amp = 0.35 + Math.random() * 0.65;
      for (let k = 0; k < snapLen && pos + k < length; k++) {
        const env = Math.exp((-k / snapLen) * 5.2);
        data[pos + k] += (Math.random() * 2 - 1) * env * amp;
      }
    }
    // Subtle shimmering hiss bed under snaps
    const fadeSamples = Math.floor(sampleRate * 0.08);
    for (let i = 0; i < length; i++) {
      const fadeOut =
        i > length - fadeSamples ? (length - i) / fadeSamples : 1;
      data[i] = clamp(data[i] * fadeOut, -1, 1);
    }
  }
  return buffer;
}

/**
 * Generates an outdoor open-sky & river-horizon impulse response so booms
 * breathe naturally with soft distant dark decay (never boxy or metallic).
 */
function buildOutdoorImpulseResponse(ctx: BaseAudioContext): AudioBuffer {
  const durationSec = 2.6;
  const length = Math.floor(ctx.sampleRate * durationSec);
  const impulse = ctx.createBuffer(2, length, ctx.sampleRate);

  for (let ch = 0; ch < 2; ch++) {
    const data = impulse.getChannelData(ch);
    let lp = 0;
    for (let i = 0; i < length; i++) {
      const t = i / length;
      const env = Math.pow(1 - t, 2.35) * Math.min(1, i / (ctx.sampleRate * 0.018));
      const raw = (Math.random() * 2 - 1) * env;
      // Progressive high-frequency absorption across night air
      const cutoff = 0.08 + (1 - t) * 0.28;
      lp = lp + cutoff * (raw - lp);
      data[i] = lp * 1.15;
    }
    // Add subtle distant skyline reflection slaps
    const taps = [0.19, 0.37, 0.62, 0.94];
    taps.forEach((sec, idx) => {
      const tapIdx = Math.floor((sec + (ch === 1 ? 0.022 : 0)) * ctx.sampleRate);
      if (tapIdx < length) {
        data[tapIdx] += 0.24 / (idx + 1.5);
      }
    });
  }
  return impulse;
}

class SoundEngine {
  private ctx: AudioContext | null = null;
  private sfxMaster: GainNode | null = null;
  private reverbSend: GainNode | null = null;
  private echoSend: GainNode | null = null;
  private preloaded = false;

  private rumbleBuffers: AudioBuffer[] = [];
  private burstBuffers: AudioBuffer[] = [];
  private crackleBuffers: AudioBuffer[] = [];
  private customSamples: Map<string, AudioBuffer[]> = new Map();

  private sfxEnabled = false;
  private volume = 0.75; // 0..1
  private intensityMode: AudioIntensityMode = 'normal';

  private activeExplosions = 0;
  private activeLaunches = 0;
  private lastExplosionMs = 0;
  private lastLaunchMs = 0;

  private ensureContext(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext })
          .webkitAudioContext;
      if (!AudioCtx) return null;

      try {
        this.ctx = new AudioCtx();
      } catch {
        return null;
      }

      // Master bus: smooth volume -> warm EQ -> limiter -> soft clip -> destination
      this.sfxMaster = this.ctx.createGain();
      this.sfxMaster.gain.value = computePerceptualGain(this.volume);

      const lowShelf = this.ctx.createBiquadFilter();
      lowShelf.type = 'lowshelf';
      lowShelf.frequency.value = 88;
      lowShelf.gain.value = 3.2;

      const highShelf = this.ctx.createBiquadFilter();
      highShelf.type = 'highshelf';
      highShelf.frequency.value = 6200;
      highShelf.gain.value = 1.4;

      const compressor = this.ctx.createDynamicsCompressor();
      compressor.threshold.value = -13;
      compressor.knee.value = 12;
      compressor.ratio.value = 6;
      compressor.attack.value = 0.004;
      compressor.release.value = 0.16;

      const softClipper = this.ctx.createWaveShaper();
      softClipper.curve = createSoftClipCurve();
      softClipper.oversample = '2x';

      this.sfxMaster.connect(lowShelf);
      lowShelf.connect(highShelf);
      highShelf.connect(compressor);
      compressor.connect(softClipper);
      softClipper.connect(this.ctx.destination);

      // Outdoor nighttime reverb send (ConvolverNode)
      const convolver = this.ctx.createConvolver();
      convolver.buffer = buildOutdoorImpulseResponse(this.ctx);
      this.reverbSend = this.ctx.createGain();
      this.reverbSend.gain.value = 0.42;
      const reverbFilter = this.ctx.createBiquadFilter();
      reverbFilter.type = 'lowpass';
      reverbFilter.frequency.value = 2600;
      this.reverbSend.connect(convolver);
      convolver.connect(reverbFilter);
      reverbFilter.connect(this.sfxMaster);

      // Distant echo slapback send
      const echoDelay = this.ctx.createDelay(1.0);
      echoDelay.delayTime.value = 0.34;
      const echoFeedback = this.ctx.createGain();
      echoFeedback.gain.value = 0.28;
      const echoFilter = this.ctx.createBiquadFilter();
      echoFilter.type = 'lowpass';
      echoFilter.frequency.value = 1150;
      this.echoSend = this.ctx.createGain();
      this.echoSend.gain.value = 0.24;

      this.echoSend.connect(echoDelay);
      echoDelay.connect(echoFilter);
      echoFilter.connect(this.sfxMaster);
      echoFilter.connect(echoFeedback);
      echoFeedback.connect(echoDelay);

      this.preloadBuffers(this.ctx);
      this.unlockIOS(this.ctx);
    }

    if (
      this.ctx.state === 'suspended' ||
      (this.ctx.state as string) === 'interrupted'
    ) {
      void this.ctx.resume().catch(() => {});
    }

    return this.ctx;
  }

  /**
   * Silent 1-sample buffer ping required by older iOS Safari builds so
   * scheduled fireworks play reliably after user interaction.
   */
  private unlockIOS(ctx: AudioContext): void {
    try {
      const silent = ctx.createBuffer(1, 1, ctx.sampleRate);
      const src = ctx.createBufferSource();
      src.buffer = silent;
      src.connect(ctx.destination);
      src.start(0);
    } catch {
      // Safe no-op on browsers that do not require manual unlock
    }
  }

  private preloadBuffers(ctx: AudioContext): void {
    if (this.preloaded) return;
    this.preloaded = true;

    this.rumbleBuffers = [
      buildWarmNoiseBuffer(ctx, 2.2, 0.72),
      buildWarmNoiseBuffer(ctx, 2.4, 0.58),
      buildWarmNoiseBuffer(ctx, 2.0, 0.8),
    ];
    this.burstBuffers = [
      buildWarmNoiseBuffer(ctx, 1.8, 0.22),
      buildWarmNoiseBuffer(ctx, 2.0, 0.34),
      buildWarmNoiseBuffer(ctx, 1.7, 0.14),
    ];
    this.crackleBuffers = [
      buildCrackleClusterBuffer(ctx, 1.8, 34),
      buildCrackleClusterBuffer(ctx, 2.1, 46),
      buildCrackleClusterBuffer(ctx, 1.6, 26),
    ];
  }

  /**
   * Optional helper supporting external royalty-free MP3/WAV/OGG audio files
   * via browser decodeAudioData when URLs are explicitly provided.
   */
  public async preloadExternalSamples(
    category: 'launch' | 'explosion' | 'crackle',
    urls: string[]
  ): Promise<void> {
    const ctx = this.ensureContext();
    if (!ctx || urls.length === 0) return;

    const loaded: AudioBuffer[] = [];
    for (const url of urls) {
      try {
        const res = await fetch(url);
        if (!res.ok) continue;
        const raw = await res.arrayBuffer();
        const decoded = await ctx.decodeAudioData(raw);
        loaded.push(decoded);
      } catch {
        // Ignore individual decoding errors; procedural fallback always stays ready
      }
    }
    if (loaded.length > 0) {
      this.customSamples.set(category, loaded);
    }
  }

  private createSpatialNode(
    ctx: AudioContext,
    pan: number
  ): { input: AudioNode; output: AudioNode } {
    if (typeof ctx.createStereoPanner === 'function') {
      const panner = ctx.createStereoPanner();
      panner.pan.value = clamp(pan, -0.85, 0.85);
      return { input: panner, output: panner };
    }
    const passthrough = ctx.createGain();
    return { input: passthrough, output: passthrough };
  }

  private connectToBus(
    output: AudioNode,
    reverbLevel: number,
    echoLevel: number
  ): void {
    if (!this.sfxMaster || !this.ctx) return;
    output.connect(this.sfxMaster);

    if (this.reverbSend && reverbLevel > 0.01) {
      const wet = this.ctx.createGain();
      wet.gain.value = clamp(reverbLevel, 0, 0.9);
      output.connect(wet);
      wet.connect(this.reverbSend);
    }
    if (this.echoSend && echoLevel > 0.01) {
      const echo = this.ctx.createGain();
      echo.gain.value = clamp(echoLevel, 0, 0.65);
      output.connect(echo);
      echo.connect(this.echoSend);
    }
  }

  public isSfxEnabled(): boolean {
    return this.sfxEnabled;
  }

  public getVolume(): number {
    return this.volume;
  }

  public setIntensityMode(mode: AudioIntensityMode): void {
    this.intensityMode = mode;
    if (this.reverbSend && this.ctx) {
      const targetWet =
        mode === 'celebration' ? 0.56 : mode === 'final10' ? 0.48 : 0.42;
      this.reverbSend.gain.setTargetAtTime(targetWet, this.ctx.currentTime, 0.25);
    }
  }

  public setSfxEnabled(enabled: boolean): void {
    this.sfxEnabled = enabled;
    if (enabled) {
      const ctx = this.ensureContext();
      if (ctx && this.sfxMaster) {
        this.sfxMaster.gain.cancelScheduledValues(ctx.currentTime);
        this.sfxMaster.gain.setTargetAtTime(
          computePerceptualGain(this.volume),
          ctx.currentTime,
          0.08
        );
      }
    } else if (this.ctx && this.sfxMaster) {
      // Smooth fade-out instead of abrupt click when muting SFX
      this.sfxMaster.gain.cancelScheduledValues(this.ctx.currentTime);
      this.sfxMaster.gain.setTargetAtTime(0, this.ctx.currentTime, 0.06);
    }
  }

  public setVolume(value: number): void {
    this.volume = clamp(value, 0, 1);
    if (this.sfxMaster && this.ctx && this.sfxEnabled) {
      this.sfxMaster.gain.setTargetAtTime(
        computePerceptualGain(this.volume),
        this.ctx.currentTime,
        0.045
      );
    }
  }

  public playLaunch(event?: LaunchSoundEvent): void {
    if (!this.sfxEnabled || this.volume <= 0.005) return;
    const nowMs = performance.now();
    if (
      !canTriggerVoice(
        this.activeLaunches,
        MAX_LAUNCH_VOICES,
        nowMs,
        this.lastLaunchMs,
        LAUNCH_MIN_GAP_MS
      )
    ) {
      return;
    }

    const ctx = this.ensureContext();
    if (!ctx || !this.sfxMaster || this.burstBuffers.length === 0) return;

    this.activeLaunches += 1;
    this.lastLaunchMs = nowMs;

    const xNorm = event?.xNorm ?? Math.random();
    const pan = computeStereoPan(xNorm);
    const scale = clamp(event?.intensity ?? 1, 0.65, 1.35);
    const now = ctx.currentTime;
    const duration = 0.36 + Math.random() * 0.24;

    const spatial = this.createSpatialNode(ctx, pan);
    this.connectToBus(spatial.output, 0.28, 0.06);

    // Optional real MP3/WAV launch sample
    const custom = this.customSamples.get('launch');
    if (custom && custom.length > 0) {
      const buf = custom[Math.floor(Math.random() * custom.length)];
      const src = ctx.createBufferSource();
      src.buffer = buf;
      src.playbackRate.value = 0.92 + Math.random() * 0.16;
      const g = ctx.createGain();
      g.gain.value = 0.32 * scale;
      src.connect(g);
      g.connect(spatial.input);
      src.onended = () => {
        this.activeLaunches = Math.max(0, this.activeLaunches - 1);
      };
      src.start(now);
      return;
    }

    // 1. Rising Doppler air whoosh (tail propellant)
    const whoosh = ctx.createBufferSource();
    whoosh.buffer =
      this.burstBuffers[Math.floor(Math.random() * this.burstBuffers.length)];
    const band = ctx.createBiquadFilter();
    band.type = 'bandpass';
    band.Q.value = 4.2;
    const startFreq = 720 + Math.random() * 280;
    band.frequency.setValueAtTime(startFreq, now);
    band.frequency.exponentialRampToValueAtTime(
      startFreq * (2.6 + Math.random() * 0.7),
      now + duration
    );

    const whooshGain = ctx.createGain();
    whooshGain.gain.setValueAtTime(0.001, now);
    whooshGain.gain.linearRampToValueAtTime(0.085 * scale, now + 0.045);
    whooshGain.gain.exponentialRampToValueAtTime(0.001, now + duration);

    whoosh.connect(band);
    band.connect(whooshGain);
    whooshGain.connect(spatial.input);
    whoosh.start(now, Math.random() * 0.5, duration + 0.04);

    // 2. Classic whistling firework harmonic shimmer on ~75% of launches
    if (Math.random() < 0.75) {
      const whistle = ctx.createOscillator();
      whistle.type = 'sine';
      const wStart = 1280 + Math.random() * 620;
      whistle.frequency.setValueAtTime(wStart, now);
      whistle.frequency.exponentialRampToValueAtTime(
        wStart * (1.85 + Math.random() * 0.45),
        now + duration * 0.92
      );

      const wGain = ctx.createGain();
      wGain.gain.setValueAtTime(0.001, now);
      wGain.gain.linearRampToValueAtTime(0.022 * scale, now + 0.06);
      wGain.gain.exponentialRampToValueAtTime(0.001, now + duration * 0.95);

      whistle.connect(wGain);
      wGain.connect(spatial.input);
      whistle.start(now);
      whistle.stop(now + duration);
    }

    // Track voice release cleanly
    window.setTimeout(() => {
      this.activeLaunches = Math.max(0, this.activeLaunches - 1);
    }, Math.ceil((duration + 0.08) * 1000));
  }

  public playExplosion(eventOrIntensity: ExplosionSoundEvent | number = 1): void {
    if (!this.sfxEnabled || this.volume <= 0.005) return;
    const nowMs = performance.now();
    if (
      !canTriggerVoice(
        this.activeExplosions,
        MAX_EXPLOSION_VOICES,
        nowMs,
        this.lastExplosionMs,
        EXPLOSION_MIN_GAP_MS
      )
    ) {
      return;
    }

    const ctx = this.ensureContext();
    if (
      !ctx ||
      !this.sfxMaster ||
      this.rumbleBuffers.length === 0 ||
      this.burstBuffers.length === 0 ||
      this.crackleBuffers.length === 0
    ) {
      return;
    }

    const event: ExplosionSoundEvent =
      typeof eventOrIntensity === 'number'
        ? {
            xNorm: 0.2 + Math.random() * 0.6,
            hue: Math.random() > 0.5 ? 44 : 215,
            secondaryHue: 48,
            style: 'peony',
            intensity: eventOrIntensity,
          }
        : eventOrIntensity;

    const profile = getExplosionProfile(event, this.intensityMode);
    const now = ctx.currentTime;

    this.activeExplosions += 1;
    this.lastExplosionMs = nowMs;

    const spatial = this.createSpatialNode(ctx, profile.pan);
    this.connectToBus(
      spatial.output,
      profile.reverbWet,
      profile.distantEchoGain
    );

    // Optional external real MP3/WAV explosion sample
    const custom = this.customSamples.get('explosion');
    if (custom && custom.length > 0) {
      const buf = custom[Math.floor(Math.random() * custom.length)];
      const src = ctx.createBufferSource();
      src.buffer = buf;
      src.playbackRate.value = 0.88 + Math.random() * 0.24;
      const g = ctx.createGain();
      g.gain.value = 0.58 * profile.scale;
      src.connect(g);
      g.connect(spatial.input);
      src.onended = () => {
        this.activeExplosions = Math.max(0, this.activeExplosions - 1);
      };
      src.start(now);
      return;
    }

    // 1. Deep cinematic sub-bass BOOM body (dual-detuned sine punch)
    const subOsc = ctx.createOscillator();
    subOsc.type = 'sine';
    subOsc.frequency.setValueAtTime(profile.boomFreqHz, now);
    subOsc.frequency.exponentialRampToValueAtTime(
      Math.max(24, profile.boomFreqHz * 0.28),
      now + profile.boomDurationSec
    );

    const subGain = ctx.createGain();
    subGain.gain.setValueAtTime(0.001, now);
    subGain.gain.linearRampToValueAtTime(profile.boomGain, now + 0.012);
    subGain.gain.exponentialRampToValueAtTime(
      0.001,
      now + profile.boomDurationSec + 0.08
    );

    subOsc.connect(subGain);
    subGain.connect(spatial.input);
    subOsc.start(now);
    subOsc.stop(now + profile.boomDurationSec + 0.12);

    // 2. Crisp initial pressure crack / air shockwave
    const burst = ctx.createBufferSource();
    burst.buffer =
      this.burstBuffers[Math.floor(Math.random() * this.burstBuffers.length)];
    burst.playbackRate.value = 0.85 + Math.random() * 0.3;

    const burstLp = ctx.createBiquadFilter();
    burstLp.type = 'lowpass';
    burstLp.frequency.setValueAtTime(profile.burstCutoffHz, now);
    burstLp.frequency.exponentialRampToValueAtTime(
      145,
      now + profile.burstDurationSec
    );

    const burstGain = ctx.createGain();
    burstGain.gain.setValueAtTime(0.001, now);
    burstGain.gain.linearRampToValueAtTime(profile.burstGain, now + 0.008);
    burstGain.gain.exponentialRampToValueAtTime(
      0.001,
      now + profile.burstDurationSec
    );

    burst.connect(burstLp);
    burstLp.connect(burstGain);
    burstGain.connect(spatial.input);
    burst.start(now, Math.random() * 0.4, profile.burstDurationSec + 0.05);

    // 3. Distant rolling nighttime thunder rumble tail
    const rumble = ctx.createBufferSource();
    rumble.buffer =
      this.rumbleBuffers[Math.floor(Math.random() * this.rumbleBuffers.length)];
    const rumbleLp = ctx.createBiquadFilter();
    rumbleLp.type = 'lowpass';
    rumbleLp.frequency.setValueAtTime(290 + Math.random() * 140, now + 0.06);
    rumbleLp.frequency.exponentialRampToValueAtTime(75, now + 1.45);

    const rumbleGain = ctx.createGain();
    rumbleGain.gain.setValueAtTime(0.001, now + 0.04);
    rumbleGain.gain.linearRampToValueAtTime(
      profile.boomGain * 0.56,
      now + 0.14
    );
    rumbleGain.gain.exponentialRampToValueAtTime(0.001, now + 1.55);

    rumble.connect(rumbleLp);
    rumbleLp.connect(rumbleGain);
    rumbleGain.connect(spatial.input);
    rumble.start(now + 0.04, Math.random() * 0.4, 1.6);

    // 4. Sparkling crackling glitter tail (pre-rendered cluster buffer)
    const crackleStart = now + 0.09 + Math.random() * 0.12;
    const crackleSrc = ctx.createBufferSource();
    crackleSrc.buffer =
      this.crackleBuffers[
        Math.floor(Math.random() * this.crackleBuffers.length)
      ];
    crackleSrc.playbackRate.value = 0.88 + Math.random() * 0.28;

    const crackleHp = ctx.createBiquadFilter();
    crackleHp.type = 'highpass';
    crackleHp.frequency.value = profile.crackleBrightnessHz * 0.65;

    const crackleGain = ctx.createGain();
    crackleGain.gain.setValueAtTime(0.001, crackleStart);
    crackleGain.gain.linearRampToValueAtTime(
      profile.crackleGain * 1.45,
      crackleStart + 0.045
    );
    crackleGain.gain.exponentialRampToValueAtTime(
      0.001,
      crackleStart + profile.crackleDurationSec
    );

    crackleSrc.connect(crackleHp);
    crackleHp.connect(crackleGain);
    crackleGain.connect(spatial.input);
    crackleSrc.start(
      crackleStart,
      Math.random() * 0.35,
      Math.min(2.0, profile.crackleDurationSec)
    );

    // 5. Secondary mid-air detonation for 'double' shells
    if (profile.hasSecondaryBoom) {
      const secAt = now + profile.secondaryBoomDelaySec;
      const secOsc = ctx.createOscillator();
      secOsc.type = 'triangle';
      secOsc.frequency.setValueAtTime(profile.boomFreqHz * 1.25, secAt);
      secOsc.frequency.exponentialRampToValueAtTime(34, secAt + 0.38);

      const secGain = ctx.createGain();
      secGain.gain.setValueAtTime(0.001, secAt);
      secGain.gain.linearRampToValueAtTime(profile.boomGain * 0.62, secAt + 0.01);
      secGain.gain.exponentialRampToValueAtTime(0.001, secAt + 0.44);

      secOsc.connect(secGain);
      secGain.connect(spatial.input);
      secOsc.start(secAt);
      secOsc.stop(secAt + 0.46);
    }

    // Voice release aligned with primary tail decay
    const releaseMs = Math.ceil(
      Math.max(profile.burstDurationSec, profile.crackleDurationSec, 1.0) * 700
    );
    window.setTimeout(() => {
      this.activeExplosions = Math.max(0, this.activeExplosions - 1);
    }, releaseMs);
  }

  /**
   * Dramatic countdown tick / chime for the final 10 seconds (rising urgency on 3-2-1).
   */
  public playCountdownTick(secondsRemaining: number): void {
    if (!this.sfxEnabled || this.volume <= 0.005) return;
    const ctx = this.ensureContext();
    if (!ctx || !this.sfxMaster) return;

    const now = ctx.currentTime;
    const isUrgent = secondsRemaining <= 3;

    const osc = ctx.createOscillator();
    osc.type = isUrgent ? 'triangle' : 'sine';
    const freq = isUrgent
      ? 740 + (4 - secondsRemaining) * 110
      : 520 + (10 - secondsRemaining) * 18;
    osc.frequency.setValueAtTime(freq, now);
    osc.frequency.exponentialRampToValueAtTime(freq * 0.96, now + 0.24);

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(isUrgent ? 0.28 : 0.16, now + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.001, now + (isUrgent ? 0.46 : 0.28));

    osc.connect(gain);
    this.connectToBus(gain, 0.24, 0.04);
    osc.start(now);
    osc.stop(now + 0.5);
  }

  /**
   * Celebratory shimmering chord fanfare played at midnight alongside the
   * grand opening fireworks salvo.
   */
  public playCelebrationFanfare(): void {
    if (!this.sfxEnabled || this.volume <= 0.005) return;
    const ctx = this.ensureContext();
    if (!ctx || !this.sfxMaster) return;

    const now = ctx.currentTime;
    const notes = [261.63, 329.63, 392.0, 523.25, 659.25, 783.99];
    notes.forEach((freq, idx) => {
      const start = now + idx * 0.068;
      const osc = ctx.createOscillator();
      osc.type = idx % 2 === 0 ? 'triangle' : 'sine';
      osc.frequency.setValueAtTime(freq, start);

      const gain = ctx.createGain();
      gain.gain.setValueAtTime(0.001, start);
      gain.gain.linearRampToValueAtTime(0.14, start + 0.05);
      gain.gain.exponentialRampToValueAtTime(0.001, start + 2.1);

      osc.connect(gain);
      this.connectToBus(gain, 0.4, 0.12);
      osc.start(start);
      osc.stop(start + 2.15);
    });
  }

  public dispose(): void {
    if (this.ctx) {
      void this.ctx.close().catch(() => {});
      this.ctx = null;
    }
    this.sfxMaster = null;
    this.reverbSend = null;
    this.echoSend = null;
    this.rumbleBuffers = [];
    this.burstBuffers = [];
    this.crackleBuffers = [];
    this.customSamples.clear();
    this.preloaded = false;
    this.activeExplosions = 0;
    this.activeLaunches = 0;
  }
}

export const soundEngine = new SoundEngine();
