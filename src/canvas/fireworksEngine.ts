/**
 * Ultra-premium Canvas 2D renderer for the New Year 2027 night sky.
 * Layers: cached galaxy/nebula/skyline backdrop, hundreds of multicolor twinkling stars,
 * realistic diagonal shooting stars, drifting golden depth particles,
 * multi-style fireworks with smoke puffs & river reflections, click sparkles,
 * midnight golden light burst, and tumbling celebration confetti.
 */

import {
  ExplosionSoundEvent,
  FireworkBurstStyle,
  LaunchSoundEvent,
} from '../audio/audioProfiles';
import {
  PerformanceBudget,
  collectRuntimeDeviceHints,
  detectPerformanceTier,
  getPerformanceBudget,
} from '../utils/performance';

export interface FireworksCallbacks {
  onLaunch?: (event: LaunchSoundEvent) => void;
  onExplode?: (event: ExplosionSoundEvent) => void;
}

type BurstStyle = FireworkBurstStyle;

interface Star {
  x: number;
  y: number;
  radius: number;
  baseAlpha: number;
  twinkleSpeed: number;
  phase: number;
  color: string;
}

interface ShootingStar {
  x: number;
  y: number;
  vx: number;
  vy: number;
  length: number;
  life: number;
  maxLife: number;
  hue: number;
}

interface DustMote {
  x: number;
  y: number;
  vx: number;
  vy: number;
  radius: number;
  alpha: number;
  depth: number;
}

interface Building {
  xNorm: number;
  wNorm: number;
  hNorm: number;
  hasSpire?: boolean;
  windows: Array<{ ox: number; oy: number; lit: number }>;
}

interface Rocket {
  x: number;
  y: number;
  vx: number;
  vy: number;
  targetY: number;
  hue: number;
  secondaryHue: number;
  style: BurstStyle;
  intensity: number;
  trail: Array<{ x: number; y: number }>;
}

interface Particle {
  x: number;
  y: number;
  prevX: number;
  prevY: number;
  vx: number;
  vy: number;
  hue: number;
  sat: number;
  light: number;
  alpha: number;
  decay: number;
  gravity: number;
  drag: number;
  size: number;
  strobe: boolean;
  sparklePhase: number;
  canCrackle: boolean;
}

interface SmokePuff {
  x: number;
  y: number;
  vx: number;
  vy: number;
  radius: number;
  alpha: number;
  growRate: number;
}

interface ConfettiPiece {
  x: number;
  y: number;
  vx: number;
  vy: number;
  w: number;
  h: number;
  angle: number;
  spin: number;
  tilt: number;
  tiltSpeed: number;
  color: string;
  alpha: number;
}

const STAR_COLORS = [
  '255, 252, 244', // Soft white
  '255, 234, 178', // Warm gold
  '196, 212, 255', // Pale sapphire
  '216, 188, 255', // Soft royal purple
];

const FIREWORK_PALETTES: Array<[number, number]> = [
  [44, 50], // Metallic & champagne gold
  [48, 352], // Gold & ruby red
  [212, 45], // Sapphire blue & gold
  [276, 46], // Royal violet & gold
  [350, 44], // Crimson & champagne
  [192, 282], // Ice blue & amethyst
  [38, 326], // Amber & rose magenta
  [162, 46], // Emerald & gold
];

const CONFETTI_COLORS = [
  '#f6d077',
  '#ffe9ae',
  '#d49a35',
  '#f45b69',
  '#7c9cff',
  '#c084fc',
  '#ffffff',
];

function createSkylineBuildings(): Building[] {
  const layout: Array<[number, number, number, boolean?]> = [
    [0.0, 0.044, 0.24],
    [0.042, 0.036, 0.44],
    [0.075, 0.052, 0.3],
    [0.125, 0.03, 0.58],
    [0.153, 0.046, 0.36],
    [0.197, 0.028, 0.7, true],
    [0.223, 0.048, 0.34],
    [0.27, 0.038, 0.5],
    [0.306, 0.044, 0.28],
    [0.348, 0.032, 0.64],
    [0.378, 0.05, 0.4],
    [0.426, 0.04, 0.8, true],
    [0.464, 0.034, 0.52],
    [0.496, 0.042, 0.34],
    [0.536, 0.032, 0.92, true],
    [0.567, 0.046, 0.48],
    [0.611, 0.038, 0.66],
    [0.647, 0.048, 0.32],
    [0.693, 0.034, 0.56],
    [0.725, 0.044, 0.74, true],
    [0.768, 0.038, 0.42],
    [0.804, 0.046, 0.28],
    [0.848, 0.035, 0.6],
    [0.881, 0.048, 0.38],
    [0.927, 0.038, 0.46],
    [0.962, 0.045, 0.26],
  ];

  let seed = 2027;
  const rand = () => {
    seed = (seed * 1664525 + 1013904223) % 4294967296;
    return seed / 4294967296;
  };

  return layout.map(([xNorm, wNorm, hNorm, hasSpire]) => {
    const windows: Building['windows'] = [];
    const cols = Math.max(2, Math.floor(wNorm * 110));
    const rows = Math.max(3, Math.floor(hNorm * 16));
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        if (rand() > 0.55) {
          windows.push({
            ox: (c + 0.5) / cols,
            oy: (r + 0.6) / (rows + 0.5),
            lit: 0.3 + rand() * 0.55,
          });
        }
      }
    }
    return { xNorm, wNorm, hNorm, hasSpire, windows };
  });
}

export class FireworksEngine {
  private canvas: HTMLCanvasElement;
  private ctx: CanvasRenderingContext2D;
  private trailCanvas: HTMLCanvasElement;
  private trailCtx: CanvasRenderingContext2D;
  private bgCanvas: HTMLCanvasElement;
  private bgCtx: CanvasRenderingContext2D;

  private width = 0;
  private height = 0;
  private dpr = 1;
  private rafId: number | null = null;
  private lastTime = 0;
  private elapsed = 0;

  private stars: Star[] = [];
  private shootingStars: ShootingStar[] = [];
  private dust: DustMote[] = [];
  private buildings: Building[] = createSkylineBuildings();
  private rockets: Rocket[] = [];
  private particles: Particle[] = [];
  private smoke: SmokePuff[] = [];
  private confetti: ConfettiPiece[] = [];

  private celebrating = false;
  private autoFireworks = true;
  private reducedMotion = false;
  private paused = false;
  private autoLaunchCooldown = 0;
  private shootingStarCooldown = 2.4;
  private flashAlpha = 0;
  private flashHue = 44;
  private midnightBurstAlpha = 0;
  private callbacks: FireworksCallbacks = {};
  private budget: PerformanceBudget = getPerformanceBudget('medium', false);

  constructor(canvas: HTMLCanvasElement, callbacks?: FireworksCallbacks) {
    this.canvas = canvas;
    const ctx = canvas.getContext('2d', { alpha: false });
    if (!ctx) throw new Error('Unable to acquire 2D canvas context');
    this.ctx = ctx;

    this.trailCanvas = document.createElement('canvas');
    const trailCtx = this.trailCanvas.getContext('2d');
    if (!trailCtx) throw new Error('Unable to acquire trail canvas context');
    this.trailCtx = trailCtx;

    this.bgCanvas = document.createElement('canvas');
    const bgCtx = this.bgCanvas.getContext('2d');
    if (!bgCtx) throw new Error('Unable to acquire background canvas context');
    this.bgCtx = bgCtx;

    if (callbacks) this.callbacks = callbacks;

    this.reducedMotion =
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

    this.resize();
  }

  public setCallbacks(callbacks: FireworksCallbacks): void {
    this.callbacks = callbacks;
  }

  public setAutoFireworks(enabled: boolean): void {
    this.autoFireworks = enabled;
  }

  public resize(): void {
    const parent = this.canvas.parentElement;
    const rectW = parent ? parent.clientWidth : window.innerWidth;
    const rectH = parent ? parent.clientHeight : window.innerHeight;
    this.width = Math.max(320, rectW);
    this.height = Math.max(320, rectH);

    const isCompact = this.width < 640 || this.height < 520;
    const hints = collectRuntimeDeviceHints();
    hints.viewportWidth = this.width;
    hints.viewportHeight = this.height;
    this.budget = getPerformanceBudget(detectPerformanceTier(hints), isCompact);

    this.dpr = Math.min(this.budget.maxDpr, window.devicePixelRatio || 1);

    this.canvas.width = Math.floor(this.width * this.dpr);
    this.canvas.height = Math.floor(this.height * this.dpr);
    this.ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);

    this.trailCanvas.width = this.width;
    this.trailCanvas.height = this.height;

    this.bgCanvas.width = this.width;
    this.bgCanvas.height = this.height;
    this.buildStaticBackdrop();

    this.populateSky();
  }

  private buildStaticBackdrop(): void {
    const bctx = this.bgCtx;
    const w = this.width;
    const h = this.height;
    const horizonY = h * 0.87;
    const waterH = h - horizonY;
    const maxTowerH = Math.min(112, h * 0.145);

    // Rich midnight black → deep navy → royal purple → horizon warmth
    const sky = bctx.createLinearGradient(0, 0, 0, h);
    sky.addColorStop(0, '#020309');
    sky.addColorStop(0.28, '#060c24');
    sky.addColorStop(0.6, '#170f33');
    sky.addColorStop(0.84, '#24142d');
    sky.addColorStop(1, '#03040b');
    bctx.fillStyle = sky;
    bctx.fillRect(0, 0, w, h);

    // Deep purple galaxy nebula clouds
    const neb1 = bctx.createRadialGradient(w * 0.24, h * 0.26, 0, w * 0.24, h * 0.26, Math.max(w, h) * 0.46);
    neb1.addColorStop(0, 'rgba(104, 58, 178, 0.28)');
    neb1.addColorStop(0.5, 'rgba(66, 36, 128, 0.1)');
    neb1.addColorStop(1, 'rgba(0, 0, 0, 0)');
    bctx.fillStyle = neb1;
    bctx.fillRect(0, 0, w, h);

    // Deep navy/blue cosmic cloud
    const neb2 = bctx.createRadialGradient(w * 0.78, h * 0.3, 0, w * 0.78, h * 0.3, Math.max(w, h) * 0.42);
    neb2.addColorStop(0, 'rgba(30, 74, 168, 0.26)');
    neb2.addColorStop(0.55, 'rgba(18, 42, 108, 0.08)');
    neb2.addColorStop(1, 'rgba(0, 0, 0, 0)');
    bctx.fillStyle = neb2;
    bctx.fillRect(0, 0, w, h);

    // Soft central violet-gold atmospheric haze
    const neb3 = bctx.createRadialGradient(w * 0.5, horizonY - 12, 0, w * 0.5, horizonY - 12, Math.max(w, h) * 0.46);
    neb3.addColorStop(0, 'rgba(218, 158, 52, 0.18)');
    neb3.addColorStop(0.5, 'rgba(124, 72, 184, 0.08)');
    neb3.addColorStop(1, 'rgba(0, 0, 0, 0)');
    bctx.fillStyle = neb3;
    bctx.fillRect(0, 0, w, h);

    // Warm mist behind skyline
    const mist = bctx.createLinearGradient(0, horizonY - 46, 0, horizonY);
    mist.addColorStop(0, 'rgba(245, 199, 107, 0)');
    mist.addColorStop(1, 'rgba(245, 199, 107, 0.1)');
    bctx.fillStyle = mist;
    bctx.fillRect(0, horizonY - 46, w, 46);

    // Dark city skyline silhouette with glowing windows
    for (let i = 0; i < this.buildings.length; i++) {
      const b = this.buildings[i];
      const bx = b.xNorm * w;
      const bw = b.wNorm * w + 1;
      const bh = b.hNorm * maxTowerH;
      const by = horizonY - bh;

      bctx.fillStyle = '#060715';
      bctx.fillRect(bx, by, bw, bh);

      if (b.hasSpire) {
        bctx.fillRect(bx + bw * 0.46, by - bh * 0.18, Math.max(1.5, bw * 0.08), bh * 0.18);
        // Subtle gold beacon on tower spire tip
        bctx.fillStyle = 'rgba(246, 208, 119, 0.55)';
        bctx.fillRect(bx + bw * 0.46 - 0.5, by - bh * 0.18 - 1, 2.5, 2.5);
      }

      for (let j = 0; j < b.windows.length; j++) {
        const win = b.windows[j];
        bctx.fillStyle = `rgba(246, 208, 119, ${win.lit * 0.3})`;
        bctx.fillRect(bx + win.ox * bw - 1, by + win.oy * bh - 1, 1.8, 1.8);
      }
    }

    // Water band base gradient
    const waterGrad = bctx.createLinearGradient(0, horizonY, 0, h);
    waterGrad.addColorStop(0, '#0a0d22');
    waterGrad.addColorStop(1, '#020308');
    bctx.fillStyle = waterGrad;
    bctx.fillRect(0, horizonY, w, waterH);

    // Subtle waterline highlight
    bctx.strokeStyle = 'rgba(245, 199, 107, 0.26)';
    bctx.lineWidth = 1;
    bctx.beginPath();
    bctx.moveTo(0, horizonY);
    bctx.lineTo(w, horizonY);
    bctx.stroke();
  }

  private populateSky(): void {
    const starCount = Math.min(
      this.budget.maxStars,
      Math.floor((this.width * this.height) / 6200)
    );
    this.stars = [];
    for (let i = 0; i < starCount; i++) {
      this.stars.push({
        x: Math.random() * this.width,
        y: Math.random() * this.height * 0.85,
        radius: 0.45 + Math.random() * 1.45,
        baseAlpha: 0.25 + Math.random() * 0.72,
        twinkleSpeed: 0.7 + Math.random() * 2.5,
        phase: Math.random() * Math.PI * 2,
        color: STAR_COLORS[Math.floor(Math.random() * STAR_COLORS.length)],
      });
    }

    const dustCount = Math.min(this.budget.maxDust, Math.floor(this.width / 32));
    this.dust = [];
    for (let i = 0; i < dustCount; i++) {
      const depth = 0.4 + Math.random() * 0.8;
      this.dust.push({
        x: Math.random() * this.width,
        y: Math.random() * this.height * 0.86,
        vx: (Math.random() - 0.5) * 14 * depth,
        vy: (-5 - Math.random() * 12) * depth,
        radius: 0.9 + depth * 1.9,
        alpha: 0.14 + Math.random() * 0.36,
        depth,
      });
    }
  }

  public start(): void {
    if (this.rafId !== null) return;
    this.lastTime = performance.now();
    if (this.celebrating) {
      this.triggerMidnightBurst();
    } else if (!this.reducedMotion) {
      this.autoLaunchCooldown = 1.4;
    }
    this.loop(this.lastTime);
  }

  public pause(): void {
    this.paused = true;
    if (this.rafId !== null) {
      cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }
  }

  public resume(): void {
    if (!this.paused) return;
    this.paused = false;
    this.lastTime = performance.now();
    if (this.rafId === null) {
      this.rafId = requestAnimationFrame(this.loop);
    }
  }

  public stop(): void {
    this.paused = true;
    if (this.rafId !== null) {
      cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }
  }

  public setCelebrating(active: boolean): void {
    if (this.celebrating === active) return;
    this.celebrating = active;
    if (active) {
      this.triggerMidnightBurst();
    } else {
      this.confetti = [];
    }
  }

  public triggerMidnightBurst(): void {
    this.midnightBurstAlpha = 0.72;
    this.launchSalvo(this.budget.tier === 'low' ? 4 : 7);
    this.spawnConfettiBurst(Math.floor(this.budget.confettiCap * 0.92));
    this.autoLaunchCooldown = 0.5;
  }

  public replayCelebration(): void {
    this.celebrating = true;
    this.confetti = [];
    this.smoke = [];
    this.midnightBurstAlpha = 0.78;
    this.launchSalvo(this.budget.tier === 'low' ? 5 : 9);
    this.spawnConfettiBurst(this.budget.confettiCap);
    this.autoLaunchCooldown = 0.45;
  }

  public launchSalvo(count = 5): void {
    const safeCount = Math.max(1, Math.min(12, count));
    for (let i = 0; i < safeCount; i++) {
      const spread = safeCount === 1 ? 0.5 : (i + 0.5) / safeCount;
      const startX =
        this.width * (0.1 + spread * 0.8 + (Math.random() - 0.5) * 0.08);
      const targetY = this.height * (0.13 + Math.random() * 0.34);
      this.spawnRocket(startX, targetY, 0.96 + Math.random() * 0.34);
    }
  }

  public launchAt(x: number, y: number): void {
    const clampedX = Math.max(24, Math.min(this.width - 24, x));
    const clampedY = Math.max(48, Math.min(this.height * 0.68, y));
    this.spawnClickSparkles(x, y);
    this.spawnRocket(clampedX, clampedY, 1.05 + Math.random() * 0.25);
  }

  /** Interactive golden sparkle burst directly under cursor/tap */
  public spawnClickSparkles(x: number, y: number): void {
    const count = 18;
    for (let i = 0; i < count; i++) {
      const angle = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.3;
      const speed = 36 + Math.random() * 98;
      this.particles.push(
        this.createParticle(
          x,
          y,
          Math.cos(angle) * speed,
          Math.sin(angle) * speed - 12,
          44 + Math.random() * 10,
          1.35 + Math.random() * 0.55,
          90,
          0.93,
          2.0,
          true,
          false
        )
      );
    }
  }

  private spawnShootingStar(): void {
    const startX = this.width * (0.1 + Math.random() * 0.65);
    const startY = this.height * (0.04 + Math.random() * 0.28);
    const speed = 460 + Math.random() * 240;
    const angle = Math.PI * (0.16 + Math.random() * 0.14); // Diagonal down-right
    this.shootingStars.push({
      x: startX,
      y: startY,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed,
      length: 95 + Math.random() * 90,
      life: 0,
      maxLife: 0.72 + Math.random() * 0.45,
      hue: Math.random() > 0.45 ? 46 : 215,
    });
  }

  private spawnRocket(targetX: number, targetY: number, intensity = 1): void {
    const horizonY = this.height * 0.87;
    const startX = targetX + (Math.random() - 0.5) * 70;
    const dy = Math.max(80, horizonY - targetY);
    const gravity = 260;
    const vy = -Math.sqrt(2 * gravity * dy);
    const flightTime = Math.abs(vy) / gravity;
    const vx = (targetX - startX) / Math.max(0.2, flightTime);

    const palette =
      FIREWORK_PALETTES[Math.floor(Math.random() * FIREWORK_PALETTES.length)];
    const styles: BurstStyle[] = [
      'chrysanthemum',
      'peony',
      'willow',
      'ring',
      'double',
    ];
    const style = styles[Math.floor(Math.random() * styles.length)];

    this.rockets.push({
      x: startX,
      y: horizonY,
      vx,
      vy,
      targetY,
      hue: palette[0],
      secondaryHue: palette[1],
      style,
      intensity,
      trail: [],
    });

    this.callbacks.onLaunch?.({
      xNorm: Math.max(0, Math.min(1, startX / Math.max(1, this.width))),
      hue: palette[0],
      intensity,
    });
  }

  private explodeRocket(rocket: Rocket): void {
    const { x, y, hue, secondaryHue, style, intensity } = rocket;

    this.flashAlpha = Math.max(this.flashAlpha, 0.14 * intensity);
    this.flashHue = hue;
    this.callbacks.onExplode?.({
      xNorm: Math.max(0, Math.min(1, x / Math.max(1, this.width))),
      hue,
      secondaryHue,
      style,
      intensity,
    });

    // Subtle atmospheric smoke puffs at explosion origin
    if (this.smoke.length < this.budget.maxSmoke) {
      for (let i = 0; i < 3; i++) {
        this.smoke.push({
          x: x + (Math.random() - 0.5) * 28,
          y: y + (Math.random() - 0.5) * 24,
          vx: (Math.random() - 0.5) * 18,
          vy: -8 - Math.random() * 14,
          radius: 14 + Math.random() * 16,
          alpha: 0.11,
          growRate: 28 + Math.random() * 16,
        });
      }
    }

    const baseCount = Math.floor(this.budget.burstBaseCount * intensity);

    if (style === 'ring') {
      const ringCount = Math.floor(baseCount * 0.85);
      for (let i = 0; i < ringCount; i++) {
        const angle = (Math.PI * 2 * i) / ringCount;
        const speed = 175 * intensity + (Math.random() - 0.5) * 18;
        this.particles.push(this.createParticle(x, y, Math.cos(angle) * speed, Math.sin(angle) * speed, hue, 0.85, 115, 0.962, 2.3, false, false));
      }
      const coreCount = Math.floor(ringCount * 0.35);
      for (let i = 0; i < coreCount; i++) {
        const angle = Math.random() * Math.PI * 2;
        const speed = (28 + Math.random() * 68) * intensity;
        this.particles.push(this.createParticle(x, y, Math.cos(angle) * speed, Math.sin(angle) * speed, secondaryHue, 1.0, 90, 0.955, 1.8, true, false));
      }
      return;
    }

    if (style === 'willow') {
      const count = Math.floor(baseCount * 0.92);
      for (let i = 0; i < count; i++) {
        const angle = Math.random() * Math.PI * 2;
        const speed = (55 + Math.random() * 145) * intensity;
        this.particles.push(
          this.createParticle(
            x,
            y,
            Math.cos(angle) * speed,
            Math.sin(angle) * speed - 18,
            42 + Math.random() * 10,
            0.46 + Math.random() * 0.16,
            135,
            0.948,
            2.1,
            true,
            false
          )
        );
      }
      return;
    }

    if (style === 'double') {
      for (let i = 0; i < baseCount; i++) {
        const angle = Math.random() * Math.PI * 2;
        const speed = (105 + Math.random() * 115) * intensity;
        this.particles.push(this.createParticle(x, y, Math.cos(angle) * speed, Math.sin(angle) * speed, hue, 0.72 + Math.random() * 0.25, 120, 0.958, 2.2, false, Math.random() > 0.76));
      }
      const innerCount = Math.floor(baseCount * 0.5);
      for (let i = 0; i < innerCount; i++) {
        const angle = Math.random() * Math.PI * 2;
        const speed = (36 + Math.random() * 72) * intensity;
        this.particles.push(this.createParticle(x, y, Math.cos(angle) * speed, Math.sin(angle) * speed, secondaryHue, 0.92, 105, 0.955, 2.0, true, false));
      }
      return;
    }

    const isChrys = style === 'chrysanthemum';
    for (let i = 0; i < baseCount; i++) {
      const angle = (Math.PI * 2 * i) / baseCount + (Math.random() - 0.5) * 0.12;
      const radialFactor = isChrys ? 0.55 + Math.random() * 0.55 : 0.25 + Math.random() * 0.85;
      const speed = 195 * radialFactor * intensity;
      const useSecondary = Math.random() > 0.68;
      this.particles.push(
        this.createParticle(
          x,
          y,
          Math.cos(angle) * speed,
          Math.sin(angle) * speed,
          useSecondary ? secondaryHue : hue,
          0.66 + Math.random() * 0.34,
          isChrys ? 105 : 128,
          isChrys ? 0.962 : 0.954,
          isChrys ? 2.3 : 2.0,
          Math.random() > 0.62,
          Math.random() > 0.86
        )
      );
    }
  }

  private createParticle(
    x: number,
    y: number,
    vx: number,
    vy: number,
    hue: number,
    decay: number,
    gravity: number,
    drag: number,
    size: number,
    strobe: boolean,
    canCrackle: boolean
  ): Particle {
    return {
      x,
      y,
      prevX: x,
      prevY: y,
      vx,
      vy,
      hue: (hue + (Math.random() - 0.5) * 14 + 360) % 360,
      sat: 88 + Math.random() * 12,
      light: 62 + Math.random() * 20,
      alpha: 1,
      decay: decay * (0.8 + Math.random() * 0.4),
      gravity,
      drag,
      size,
      strobe,
      sparklePhase: Math.random() * Math.PI * 2,
      canCrackle,
    };
  }

  private spawnConfettiBurst(count: number): void {
    const cap = this.budget.confettiCap;
    const toAdd = Math.max(0, Math.min(count, cap - this.confetti.length));
    for (let i = 0; i < toAdd; i++) {
      this.confetti.push({
        x: Math.random() * this.width,
        y: -Math.random() * this.height * 0.6,
        vx: (Math.random() - 0.5) * 48,
        vy: 60 + Math.random() * 88,
        w: 6 + Math.random() * 6,
        h: 4 + Math.random() * 5,
        angle: Math.random() * Math.PI * 2,
        spin: (Math.random() - 0.5) * 6,
        tilt: Math.random() * Math.PI * 2,
        tiltSpeed: 2.5 + Math.random() * 4.5,
        color: CONFETTI_COLORS[Math.floor(Math.random() * CONFETTI_COLORS.length)],
        alpha: 0.86 + Math.random() * 0.14,
      });
    }
  }

  private loop = (now: number): void => {
    if (this.paused) {
      this.rafId = null;
      return;
    }

    const elapsedMs = now - this.lastTime;
    if (this.budget.minFrameMs > 0 && elapsedMs < this.budget.minFrameMs) {
      this.rafId = requestAnimationFrame(this.loop);
      return;
    }

    const dt = Math.min(0.05, Math.max(0.001, elapsedMs / 1000));
    this.lastTime = now;
    this.elapsed += dt;

    this.update(dt);
    this.render();

    this.rafId = requestAnimationFrame(this.loop);
  };

  private update(dt: number): void {
    // Shooting stars
    if (!this.reducedMotion) {
      this.shootingStarCooldown -= dt;
      if (this.shootingStarCooldown <= 0) {
        this.spawnShootingStar();
        this.shootingStarCooldown = 3.6 + Math.random() * 5.2;
      }
    }

    for (let i = this.shootingStars.length - 1; i >= 0; i--) {
      const ss = this.shootingStars[i];
      ss.x += ss.vx * dt;
      ss.y += ss.vy * dt;
      ss.life += dt;
      if (ss.life >= ss.maxLife || ss.x > this.width + 200 || ss.y > this.height) {
        this.shootingStars.splice(i, 1);
      }
    }

    // Automatic fireworks
    if (this.autoFireworks) {
      if (this.celebrating) {
        this.autoLaunchCooldown -= dt;
        if (this.autoLaunchCooldown <= 0) {
          const count = Math.random() > 0.65 ? 2 : 1;
          for (let i = 0; i < count; i++) {
            this.spawnRocket(
              this.width * (0.09 + Math.random() * 0.82),
              this.height * (0.12 + Math.random() * 0.36),
              0.92 + Math.random() * 0.42
            );
          }
          this.autoLaunchCooldown = 0.65 + Math.random() * 0.7;
        }
        if (this.confetti.length < Math.floor(this.budget.confettiCap * 0.65)) {
          this.spawnConfettiBurst(10);
        }
      } else if (!this.reducedMotion) {
        this.autoLaunchCooldown -= dt;
        if (this.autoLaunchCooldown <= 0) {
          this.spawnRocket(
            this.width * (0.14 + Math.random() * 0.72),
            this.height * (0.14 + Math.random() * 0.28),
            0.8 + Math.random() * 0.22
          );
          this.autoLaunchCooldown = 5.0 + Math.random() * 4.2;
        }
      }
    }

    // Drifting golden depth particles
    for (let i = 0; i < this.dust.length; i++) {
      const m = this.dust[i];
      m.x += m.vx * dt;
      m.y += m.vy * dt;
      if (m.y < -12) {
        m.y = this.height * 0.86;
        m.x = Math.random() * this.width;
      }
      if (m.x < -12) m.x = this.width + 12;
      if (m.x > this.width + 12) m.x = -12;
    }

    // Sky flash & midnight golden light burst decay
    this.flashAlpha = Math.max(0, this.flashAlpha - dt * 0.52);
    this.midnightBurstAlpha = Math.max(0, this.midnightBurstAlpha - dt * 0.65);

    // Smoke puffs
    for (let i = this.smoke.length - 1; i >= 0; i--) {
      const s = this.smoke[i];
      s.x += s.vx * dt;
      s.y += s.vy * dt;
      s.radius += s.growRate * dt;
      s.alpha -= dt * 0.065;
      if (s.alpha <= 0.006) {
        this.smoke.splice(i, 1);
      }
    }

    // Rockets
    for (let i = this.rockets.length - 1; i >= 0; i--) {
      const r = this.rockets[i];
      r.trail.push({ x: r.x, y: r.y });
      if (r.trail.length > 8) r.trail.shift();

      r.x += r.vx * dt;
      r.vy += 260 * dt;
      r.y += r.vy * dt;

      if (r.vy >= 0 || r.y <= r.targetY) {
        this.explodeRocket(r);
        this.rockets.splice(i, 1);
      }
    }

    // Particles (capped adaptively per device tier)
    if (this.particles.length > this.budget.maxParticles) {
      this.particles.splice(0, this.particles.length - this.budget.maxParticles);
    }
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      p.prevX = p.x;
      p.prevY = p.y;
      const frameDrag = Math.pow(p.drag, dt * 60);
      p.vx *= frameDrag;
      p.vy *= frameDrag;
      p.vy += p.gravity * dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.alpha -= p.decay * dt;

      if (p.canCrackle && p.alpha < 0.36 && p.alpha > 0.24) {
        p.canCrackle = false;
        for (let s = 0; s < 3; s++) {
          const ang = Math.random() * Math.PI * 2;
          const spd = 28 + Math.random() * 44;
          this.particles.push(
            this.createParticle(p.x, p.y, Math.cos(ang) * spd, Math.sin(ang) * spd, 46, 1.85, 95, 0.92, 1.25, true, false)
          );
        }
      }

      if (p.alpha <= 0.02 || p.y > this.height * 0.92) {
        this.particles.splice(i, 1);
      }
    }

    // Confetti
    for (let i = this.confetti.length - 1; i >= 0; i--) {
      const c = this.confetti[i];
      c.x += (c.vx + Math.sin(this.elapsed * 2 + c.tilt) * 28) * dt;
      c.y += c.vy * dt;
      c.angle += c.spin * dt;
      c.tilt += c.tiltSpeed * dt;

      if (c.y > this.height + 24) {
        if (this.celebrating) {
          c.y = -18;
          c.x = Math.random() * this.width;
        } else {
          this.confetti.splice(i, 1);
        }
      }
    }
  }

  private render(): void {
    const ctx = this.ctx;
    const w = this.width;
    const h = this.height;
    const horizonY = h * 0.87;

    // 1. Cached deep navy / purple / midnight / skyline backdrop
    ctx.drawImage(this.bgCanvas, 0, 0, w, h);

    // 2. Ambient flash from bursts & radial golden midnight light burst (preserves deep velvet sky)
    if (this.flashAlpha > 0.004) {
      ctx.fillStyle = `hsla(${this.flashHue}, 82%, 58%, ${this.flashAlpha * 0.34})`;
      ctx.fillRect(0, 0, w, horizonY);
    }
    if (this.midnightBurstAlpha > 0.008) {
      const burst = ctx.createRadialGradient(
        w * 0.5,
        h * 0.42,
        16,
        w * 0.5,
        h * 0.42,
        Math.max(w, h) * 0.58
      );
      burst.addColorStop(0, `rgba(255, 224, 130, ${this.midnightBurstAlpha * 0.38})`);
      burst.addColorStop(0.45, `rgba(186, 128, 255, ${this.midnightBurstAlpha * 0.14})`);
      burst.addColorStop(1, 'rgba(0, 0, 0, 0)');
      ctx.fillStyle = burst;
      ctx.fillRect(0, 0, w, h);
    }

    // 3. Subtle celestial orbital rings
    this.renderCelestialRings(ctx, w, h);

    // 4. Multicolor twinkling stars & golden depth dust
    this.renderStars(ctx);

    // 5. Realistic diagonal shooting stars
    this.renderShootingStars(ctx);

    // 6. Soft atmospheric smoke puffs behind fresh firework bursts
    for (let i = 0; i < this.smoke.length; i++) {
      const s = this.smoke[i];
      ctx.fillStyle = `rgba(190, 180, 215, ${s.alpha})`;
      ctx.beginPath();
      ctx.arc(s.x, s.y, s.radius, 0, Math.PI * 2);
      ctx.fill();
    }

    // 7. Offscreen firework trail canvas fade & additive draw
    const tctx = this.trailCtx;
    tctx.globalCompositeOperation = 'destination-out';
    tctx.fillStyle = 'rgba(0, 0, 0, 0.2)';
    tctx.fillRect(0, 0, w, h);
    tctx.globalCompositeOperation = 'lighter';

    for (let i = 0; i < this.rockets.length; i++) {
      const r = this.rockets[i];
      if (r.trail.length > 1) {
        tctx.beginPath();
        tctx.moveTo(r.trail[0].x, r.trail[0].y);
        for (let j = 1; j < r.trail.length; j++) {
          tctx.lineTo(r.trail[j].x, r.trail[j].y);
        }
        tctx.strokeStyle = `hsla(${r.hue}, 90%, 78%, 0.72)`;
        tctx.lineWidth = 2;
        tctx.stroke();
      }
      tctx.fillStyle = 'hsla(46, 100%, 92%, 0.96)';
      tctx.fillRect(r.x - 1.8, r.y - 1.8, 3.6, 3.6);
    }

    tctx.lineCap = 'round';
    for (let i = 0; i < this.particles.length; i++) {
      const p = this.particles[i];
      const strobeMul = p.strobe
        ? 0.62 + 0.38 * Math.sin(this.elapsed * 26 + p.sparklePhase)
        : 1;
      const a = Math.max(0, Math.min(1, p.alpha * strobeMul));
      tctx.strokeStyle = `hsla(${p.hue}, ${p.sat}%, ${p.light}%, ${a})`;
      tctx.lineWidth = p.size;
      tctx.beginPath();
      tctx.moveTo(p.prevX, p.prevY);
      tctx.lineTo(p.x, p.y);
      tctx.stroke();

      if (a > 0.4) {
        tctx.fillStyle = `hsla(${p.hue}, 100%, 92%, ${a * 0.85})`;
        tctx.fillRect(p.x - p.size * 0.5, p.y - p.size * 0.5, p.size, p.size);
      }
    }

    // Composite fireworks & optional river reflection
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    ctx.drawImage(this.trailCanvas, 0, 0, w, h);

    const waterH = h - horizonY;
    if (this.budget.enableReflections) {
      ctx.beginPath();
      ctx.rect(0, horizonY, w, waterH);
      ctx.clip();
      ctx.save();
      ctx.translate(0, horizonY * 2);
      ctx.scale(1, -0.22);
      ctx.globalAlpha = 0.28;
      ctx.drawImage(this.trailCanvas, 0, 0, w, h);
      ctx.restore();
    }
    ctx.restore();

    for (let i = 0; i < 12; i++) {
      const rx = ((i * 0.091 + Math.sin(this.elapsed * 0.6 + i) * 0.015) % 1) * w;
      const ry = horizonY + 8 + ((i * 19) % Math.max(12, waterH - 12));
      const rw = 24 + (i % 4) * 18;
      ctx.fillStyle = `rgba(246, 208, 119, ${0.05 + 0.03 * Math.sin(this.elapsed * 2 + i)})`;
      ctx.fillRect(rx, ry, rw, 1);
    }

    // 8. Confetti foreground
    if (this.confetti.length > 0) {
      this.renderConfetti(ctx);
    }
  }

  private renderCelestialRings(ctx: CanvasRenderingContext2D, w: number, h: number): void {
    const cx = w * 0.5;
    const cy = h * 0.45;
    const rOuter = Math.min(w, h) * 0.46;
    const rInner = rOuter * 0.78;
    const rot = this.elapsed * 0.025;

    ctx.save();
    ctx.translate(cx, cy);
    ctx.strokeStyle = 'rgba(245, 199, 107, 0.09)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.arc(0, 0, rOuter, rot, rot + Math.PI * 1.45);
    ctx.stroke();

    ctx.strokeStyle = 'rgba(167, 139, 250, 0.08)';
    ctx.beginPath();
    ctx.arc(0, 0, rInner, -rot * 1.2, -rot * 1.2 + Math.PI * 1.25);
    ctx.stroke();

    for (let i = 0; i < 12; i++) {
      const angle = rot * 0.25 + (i * Math.PI * 2) / 12;
      const innerTick = rOuter - (i % 3 === 0 ? 10 : 5);
      ctx.strokeStyle =
        i % 3 === 0 ? 'rgba(245, 199, 107, 0.16)' : 'rgba(245, 199, 107, 0.07)';
      ctx.beginPath();
      ctx.moveTo(Math.cos(angle) * innerTick, Math.sin(angle) * innerTick);
      ctx.lineTo(Math.cos(angle) * rOuter, Math.sin(angle) * rOuter);
      ctx.stroke();
    }
    ctx.restore();
  }

  private renderStars(ctx: CanvasRenderingContext2D): void {
    for (let i = 0; i < this.stars.length; i++) {
      const s = this.stars[i];
      const twinkle = 0.54 + 0.46 * Math.sin(this.elapsed * s.twinkleSpeed + s.phase);
      const alpha = s.baseAlpha * twinkle;
      ctx.fillStyle = `rgba(${s.color}, ${alpha})`;
      ctx.fillRect(s.x - s.radius * 0.5, s.y - s.radius * 0.5, s.radius, s.radius);
    }

    for (let i = 0; i < this.dust.length; i++) {
      const m = this.dust[i];
      ctx.fillStyle = `rgba(246, 208, 119, ${m.alpha})`;
      ctx.beginPath();
      ctx.arc(m.x, m.y, m.radius, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  private renderShootingStars(ctx: CanvasRenderingContext2D): void {
    for (let i = 0; i < this.shootingStars.length; i++) {
      const ss = this.shootingStars[i];
      const progress = ss.life / ss.maxLife;
      const fade = Math.sin(progress * Math.PI);
      const speed = Math.hypot(ss.vx, ss.vy);
      const tailX = ss.x - (ss.vx / speed) * ss.length;
      const tailY = ss.y - (ss.vy / speed) * ss.length;

      const grad = ctx.createLinearGradient(ss.x, ss.y, tailX, tailY);
      grad.addColorStop(0, `hsla(${ss.hue}, 100%, 95%, ${fade * 0.92})`);
      grad.addColorStop(0.35, `hsla(${ss.hue}, 90%, 72%, ${fade * 0.45})`);
      grad.addColorStop(1, 'rgba(255, 255, 255, 0)');

      ctx.strokeStyle = grad;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(ss.x, ss.y);
      ctx.lineTo(tailX, tailY);
      ctx.stroke();

      ctx.fillStyle = `rgba(255, 252, 240, ${fade})`;
      ctx.beginPath();
      ctx.arc(ss.x, ss.y, 1.8, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  private renderConfetti(ctx: CanvasRenderingContext2D): void {
    for (let i = 0; i < this.confetti.length; i++) {
      const c = this.confetti[i];
      ctx.save();
      ctx.translate(c.x, c.y);
      ctx.rotate(c.angle);
      ctx.scale(1, Math.cos(c.tilt));
      ctx.globalAlpha = c.alpha;
      ctx.fillStyle = c.color;
      ctx.fillRect(-c.w / 2, -c.h / 2, c.w, c.h);
      ctx.restore();
    }
  }
}
