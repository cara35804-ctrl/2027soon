import { MouseEvent, useCallback, useEffect, useRef, useState } from 'react';
import { soundEngine } from './audio/soundEngine';
import { FireworksEngine } from './canvas/fireworksEngine';
import { CelebrationOverlay } from './components/CelebrationOverlay';
import { ControlBar } from './components/ControlBar';
import { CountdownCards } from './components/CountdownCards';
import { FinalCountdownOverlay } from './components/FinalCountdownOverlay';
import { OfflineIndicator } from './components/OfflineIndicator';
import { SettingsModal } from './components/SettingsModal';
import { YouTubeMusicPlayer } from './components/YouTubeMusicPlayer';
import {
  CustomGreeting,
  Language,
  STRINGS,
  loadCustomGreeting,
  loadSavedLanguage,
  saveCustomGreeting,
  saveLanguage,
} from './utils/i18n';
import {
  CountdownSnapshot,
  TARGET_2027_MS,
  formatCambodiaClock,
  formatProgress,
  getCountdownSnapshot,
  hasCelebrateQueryFlag,
  hasFinalTenQueryFlag,
} from './utils/time';

export default function App() {
  const [forceCelebrate] = useState<boolean>(() =>
    typeof window !== 'undefined' ? hasCelebrateQueryFlag(window.location.search) : false
  );
  const [finalTenOffsetMs] = useState<number | null>(() => {
    if (typeof window !== 'undefined' && hasFinalTenQueryFlag(window.location.search)) {
      // Shift virtual clock so opening ?final10=1 immediately plays 10 → 1 → Midnight!
      return TARGET_2027_MS - 10_200 - Date.now();
    }
    return null;
  });

  const [nowMs, setNowMs] = useState<number>(() => Date.now());
  const [language, setLanguage] = useState<Language>(() => loadSavedLanguage());
  const [customGreeting, setCustomGreeting] = useState<CustomGreeting | null>(() =>
    loadCustomGreeting()
  );
  const [sfxEnabled, setSfxEnabled] = useState(false);
  const [sfxVolume, setSfxVolume] = useState(0.72);
  const [autoFireworks, setAutoFireworks] = useState(true);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const [replayKey, setReplayKey] = useState(0);
  const [burstCount, setBurstCount] = useState(0);

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const engineRef = useRef<FireworksEngine | null>(null);
  const hasCelebratedRef = useRef(false);
  const lastTickSecRef = useRef<number | null>(null);
  const toastTimerRef = useRef<number | null>(null);

  const strings = STRINGS[language];
  const effectiveNowMs = finalTenOffsetMs !== null ? nowMs + finalTenOffsetMs : nowMs;
  const countdown: CountdownSnapshot = getCountdownSnapshot(effectiveNowMs, forceCelebrate);
  const cambodiaClock = formatCambodiaClock(nowMs, language);
  const progressLabel = formatProgress(countdown.progressPercent);

  const showToast = useCallback((message: string) => {
    setToast(message);
    if (toastTimerRef.current !== null) {
      window.clearTimeout(toastTimerRef.current);
    }
    toastTimerRef.current = window.setTimeout(() => {
      setToast(null);
      toastTimerRef.current = null;
    }, 3200);
  }, []);

  // Align live 1-second updates cleanly to second boundaries & resync on tab wake
  useEffect(() => {
    let timeoutId: number | null = null;
    const tick = () => {
      const current = Date.now();
      setNowMs(current);
      const delay = 1000 - (current % 1000) + 12;
      timeoutId = window.setTimeout(tick, delay);
    };
    const resyncNow = () => {
      setNowMs(Date.now());
      if (timeoutId !== null) window.clearTimeout(timeoutId);
      const current = Date.now();
      timeoutId = window.setTimeout(tick, 1000 - (current % 1000) + 12);
    };
    const onVisibility = () => {
      if (document.visibilityState === 'visible') {
        resyncNow();
      }
    };

    const initialDelay = 1000 - (Date.now() % 1000) + 12;
    timeoutId = window.setTimeout(tick, initialDelay);
    document.addEventListener('visibilitychange', onVisibility);
    window.addEventListener('focus', resyncNow);

    return () => {
      if (timeoutId !== null) window.clearTimeout(timeoutId);
      if (toastTimerRef.current !== null) window.clearTimeout(toastTimerRef.current);
      document.removeEventListener('visibilitychange', onVisibility);
      window.removeEventListener('focus', resyncNow);
    };
  }, []);

  // Track fullscreen status changes (including WebKit prefix for Safari)
  useEffect(() => {
    const doc = document as Document & { webkitFullscreenElement?: Element | null };
    const onFsChange = () => {
      setIsFullscreen(Boolean(document.fullscreenElement || doc.webkitFullscreenElement));
    };
    document.addEventListener('fullscreenchange', onFsChange);
    document.addEventListener('webkitfullscreenchange', onFsChange as EventListener);
    return () => {
      document.removeEventListener('fullscreenchange', onFsChange);
      document.removeEventListener('webkitfullscreenchange', onFsChange as EventListener);
    };
  }, []);

  // Mount Canvas 2D fireworks engine with battery-saving visibility pause & rotation resize
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const engine = new FireworksEngine(canvas, {
      onLaunch: (event) => soundEngine.playLaunch(event),
      onExplode: (event) => soundEngine.playExplosion(event),
    });
    engineRef.current = engine;
    engine.start();

    let orientTimer: number | null = null;
    const handleResize = () => engine.resize();
    const handleOrientation = () => {
      if (orientTimer !== null) window.clearTimeout(orientTimer);
      orientTimer = window.setTimeout(() => engine.resize(), 120);
    };
    const handleVisibility = () => {
      if (document.visibilityState === 'hidden') {
        engine.pause();
      } else {
        engine.resume();
      }
    };

    window.addEventListener('resize', handleResize);
    window.addEventListener('orientationchange', handleOrientation);
    document.addEventListener('visibilitychange', handleVisibility);

    return () => {
      if (orientTimer !== null) window.clearTimeout(orientTimer);
      window.removeEventListener('resize', handleResize);
      window.removeEventListener('orientationchange', handleOrientation);
      document.removeEventListener('visibilitychange', handleVisibility);
      engine.stop();
      engineRef.current = null;
      soundEngine.dispose();
    };
  }, []);

  // Keep auto-fireworks preference synced to engine
  useEffect(() => {
    engineRef.current?.setAutoFireworks(autoFireworks);
  }, [autoFireworks]);

  // Scale fireworks audio intensity & echo depth for Final 10s and Midnight
  useEffect(() => {
    const mode = countdown.isNewYear
      ? 'celebration'
      : countdown.isFinalTenSeconds
        ? 'final10'
        : 'normal';
    soundEngine.setIntensityMode(mode);
  }, [countdown.isNewYear, countdown.isFinalTenSeconds]);

  // Play crisp countdown ticks during final 10 seconds
  useEffect(() => {
    if (countdown.isFinalTenSeconds && lastTickSecRef.current !== countdown.totalSeconds) {
      lastTickSecRef.current = countdown.totalSeconds;
      soundEngine.playCountdownTick(countdown.totalSeconds);
    }
  }, [countdown.isFinalTenSeconds, countdown.totalSeconds]);

  // Auto-trigger grand midnight celebration when countdown hits 00:00:00
  useEffect(() => {
    const engine = engineRef.current;
    if (!engine) return;
    if (countdown.isNewYear && !hasCelebratedRef.current) {
      hasCelebratedRef.current = true;
      engine.setCelebrating(true);
      soundEngine.playCelebrationFanfare();
    }
  }, [countdown.isNewYear]);

  const handleToggleLanguage = useCallback(() => {
    setLanguage((prev) => {
      const next: Language = prev === 'en' ? 'km' : 'en';
      saveLanguage(next);
      return next;
    });
  }, []);

  const handleLaunchFireworks = useCallback(() => {
    engineRef.current?.launchSalvo(6);
    setBurstCount((c) => c + 1);
  }, []);

  const handleReplayCelebration = useCallback(() => {
    engineRef.current?.replayCelebration();
    soundEngine.playCelebrationFanfare();
    setReplayKey((k) => k + 1);
    setBurstCount((c) => c + 1);
  }, []);

  const handleToggleSfx = useCallback(() => {
    setSfxEnabled((prev) => {
      const next = !prev;
      soundEngine.setSfxEnabled(next);
      return next;
    });
  }, []);

  const handleChangeSfxVolume = useCallback((value: number) => {
    setSfxVolume(value);
    soundEngine.setVolume(value);
  }, []);

  const handleToggleAutoFireworks = useCallback(() => {
    setAutoFireworks((prev) => !prev);
  }, []);

  const handleSaveGreeting = useCallback((greeting: CustomGreeting | null) => {
    setCustomGreeting(greeting);
    saveCustomGreeting(greeting);
  }, []);

  const handleToggleFullscreen = useCallback(async () => {
    const doc = document as Document & {
      webkitFullscreenElement?: Element | null;
      webkitExitFullscreen?: () => Promise<void> | void;
    };
    const el = document.documentElement as HTMLElement & {
      webkitRequestFullscreen?: () => Promise<void> | void;
    };

    try {
      if (!document.fullscreenElement && !doc.webkitFullscreenElement) {
        if (el.requestFullscreen) {
          await el.requestFullscreen();
        } else if (el.webkitRequestFullscreen) {
          await el.webkitRequestFullscreen();
        } else {
          showToast(strings.fullscreenUnsupported);
        }
      } else if (document.exitFullscreen) {
        await document.exitFullscreen();
      } else if (doc.webkitExitFullscreen) {
        await doc.webkitExitFullscreen();
      }
    } catch {
      showToast(strings.fullscreenUnsupported);
    }
  }, [showToast, strings.fullscreenUnsupported]);

  // Desktop keyboard shortcuts (Space/F launch fireworks, M toggles SFX, Shift+R replays midnight)
  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (settingsOpen || event.ctrlKey || event.metaKey || event.altKey) return;
      const target = event.target as HTMLElement | null;
      if (
        target &&
        (target.isContentEditable ||
          target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.tagName === 'SELECT' ||
          target.tagName === 'BUTTON' ||
          target.tagName === 'A')
      ) {
        return;
      }

      if (event.code === 'Space' || event.key === 'f' || event.key === 'F') {
        event.preventDefault();
        handleLaunchFireworks();
      } else if (event.key === 'm' || event.key === 'M') {
        event.preventDefault();
        handleToggleSfx();
      } else if ((event.key === 'r' || event.key === 'R') && event.shiftKey && countdown.isNewYear) {
        event.preventDefault();
        handleReplayCelebration();
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [
    settingsOpen,
    countdown.isNewYear,
    handleLaunchFireworks,
    handleToggleSfx,
    handleReplayCelebration,
  ]);

  const handleShare = useCallback(async () => {
    const shareUrl = `${window.location.origin}${window.location.pathname}`;
    const shareData = {
      title: 'NEW YEAR 2027 Countdown',
      text: strings.celebrationSubtitle,
      url: shareUrl,
    };

    try {
      if (navigator.share) {
        await navigator.share(shareData);
        showToast(strings.sharedToast);
        return;
      }
    } catch {
      // User dismissed share sheet or share unavailable; fall back silently
    }

    try {
      await navigator.clipboard.writeText(shareUrl);
      showToast(strings.copiedToast);
    } catch {
      showToast(shareUrl);
    }
  }, [showToast, strings.celebrationSubtitle, strings.copiedToast, strings.sharedToast]);

  // Clicking or tapping open sky creates golden sparkles & launches a rocket
  const handleSkyClick = useCallback((event: MouseEvent<HTMLDivElement>) => {
    const target = event.target as HTMLElement;
    if (target.closest('button, a, header, aside, input, textarea, [role="dialog"], [role="group"]')) {
      return;
    }
    engineRef.current?.launchAt(event.clientX, event.clientY);
    setBurstCount((c) => c + 1);
  }, []);

  const stageState = countdown.isNewYear
    ? 'celebrating'
    : countdown.isFinalTenSeconds
      ? 'final-countdown'
      : 'countdown';

  return (
    <div
      data-state={stageState}
      data-lang={language}
      data-bursts={burstCount}
      onClick={handleSkyClick}
      className={`sky-backdrop relative flex min-h-[100dvh] w-full flex-col justify-between overflow-x-hidden ${
        language === 'km' ? 'lang-km' : ''
      }`}
    >
      {/* Full-screen Canvas: galaxy sky, multicolor stars, shooting stars, fireworks & river reflection */}
      <canvas
        ref={canvasRef}
        data-testid="fireworks-canvas"
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 h-full w-full"
      />

      {/* Moving galaxy nebula orbs */}
      <div
        aria-hidden="true"
        className="aurora-layer aurora-orb-purple pointer-events-none fixed -top-24 left-[8%] h-[58vh] w-[62vw]"
      />
      <div
        aria-hidden="true"
        className="aurora-layer-alt aurora-orb-blue pointer-events-none fixed right-[4%] top-[14%] h-[48vh] w-[54vw]"
      />

      {/* Top Hero Bar */}
      <header className="safe-header relative z-20 flex w-full items-center justify-between gap-3 py-3.5 sm:py-5">
        <span className="gold-text font-display text-base font-bold tracking-[0.22em] whitespace-nowrap shrink-0 sm:text-lg">
          2027
        </span>

        <div className="flex items-center gap-2.5 sm:gap-4">
          <div className="flex items-center gap-2 text-right text-xs text-[#dfdacf] sm:gap-2.5 sm:text-sm">
            <span
              data-testid="cambodia-clock"
              className="font-mono font-semibold text-[#fff7e2] tabular-nums whitespace-nowrap shrink-0"
            >
              {cambodiaClock.time}
            </span>
            <span aria-hidden="true" className="hidden text-[#f5c76b]/55 sm:inline">
              ·
            </span>
            <span className="hidden whitespace-nowrap shrink-0 sm:inline">
              {cambodiaClock.date}
            </span>
            <span aria-hidden="true" className="text-[#f5c76b]/55">
              ·
            </span>
            <span className="whitespace-nowrap shrink-0 text-[#d8d0c2]">
              {strings.timezoneLabel}
            </span>
          </div>

          <button
            type="button"
            onClick={handleToggleLanguage}
            aria-label={strings.langToggleLabel}
            data-testid="lang-toggle"
            className="inline-flex h-8 cursor-pointer items-center rounded-full border border-[#f5c76b]/40 bg-[#14132b]/85 px-2.5 text-[11px] font-semibold text-[#fae3a4] transition-colors hover:border-[#f5c76b]/80 hover:bg-[#231d46] whitespace-nowrap shrink-0"
          >
            {language === 'en' ? 'ខ្មែរ' : 'EN'}
          </button>
        </div>
      </header>

      {/* Main focal stage */}
      <main className="safe-main relative z-10 mx-auto flex w-full max-w-5xl flex-1 flex-col items-center justify-center pt-4 sm:pt-6">
        {countdown.isNewYear ? (
          <CelebrationOverlay
            replayKey={replayKey}
            strings={strings}
            customGreeting={customGreeting}
          />
        ) : countdown.isFinalTenSeconds ? (
          <FinalCountdownOverlay
            secondsRemaining={countdown.totalSeconds}
            strings={strings}
          />
        ) : (
          <div className="flex w-full flex-col items-center text-center">
            <p className="goodbye-glow text-sm font-semibold tracking-[0.34em] text-[#f6d077] uppercase sm:text-lg md:text-xl">
              {strings.goodbye}
            </p>

            <div className="gold-3d-wrap mt-3 sm:mt-4">
              <h1 className="gold-text landscape-title max-w-4xl font-display text-[clamp(2.5rem,7.8vw,5.75rem)] font-bold leading-[1.08] tracking-[0.06em] [text-wrap:balance]">
                {strings.welcome}
              </h1>
            </div>

            <p className="landscape-subtitle mt-3 max-w-lg text-sm text-[#dcd8cf] [text-wrap:balance] sm:mt-4 sm:text-base">
              {strings.countdownSubtitle}
            </p>

            <div className="landscape-tight-mt mt-7 flex w-full justify-center sm:mt-10">
              <CountdownCards countdown={countdown} strings={strings} />
            </div>
          </div>
        )}

        {/* Journey to 2027 progress bar */}
        <div className="landscape-tight-mt mt-7 w-full max-w-2xl sm:mt-9">
          <div className="mb-2.5 flex items-center justify-between text-xs text-[#dfdacf] sm:text-sm">
            <span>{countdown.isNewYear ? strings.completeTitle : strings.journeyTitle}</span>
            <span
              data-testid="year-progress-label"
              className="font-mono font-semibold text-[#f6d077] tabular-nums"
            >
              {progressLabel}
            </span>
          </div>
          <div
            role="progressbar"
            aria-label={strings.journeyTitle}
            aria-valuemin={0}
            aria-valuemax={100}
            aria-valuenow={Number(countdown.progressPercent.toFixed(2))}
            className="relative h-2.5 w-full rounded-full bg-white/10 ring-1 ring-white/15"
          >
            <div
              className="relative h-full rounded-full bg-gradient-to-r from-[#7c5cff] via-[#d4a03a] to-[#fff0b5] transition-[width] duration-700 ease-out"
              style={{ width: `${Math.min(100, Math.max(0.6, countdown.progressPercent))}%` }}
            >
              <span
                aria-hidden="true"
                className="absolute right-0 top-1/2 h-3.5 w-3.5 -translate-y-1/2 translate-x-1/2 rounded-full bg-[#fff8dc] shadow-[0_0_12px_3px_rgba(246,208,119,0.85)]"
              />
            </div>
          </div>
        </div>

        {/* Interactive control buttons */}
        <div className="landscape-tight-mt mt-7 flex w-full justify-center sm:mt-8">
          <ControlBar
            strings={strings}
            isNewYear={countdown.isNewYear}
            sfxEnabled={sfxEnabled}
            isFullscreen={isFullscreen}
            onLaunchFireworks={handleLaunchFireworks}
            onReplayCelebration={handleReplayCelebration}
            onToggleSfx={handleToggleSfx}
            onToggleFullscreen={handleToggleFullscreen}
            onShare={handleShare}
            onOpenSettings={() => setSettingsOpen(true)}
          />
        </div>
      </main>

      {/* Subtle footer hint (hidden on small mobile & short landscape viewports) */}
      <footer className="safe-footer landscape-hide-footer relative z-10 hidden w-full items-center justify-center py-4 text-center text-xs text-[#b8b4aa] sm:flex">
        <span>{strings.footerHint}</span>
      </footer>

      {/* Floating Official YouTube Music Player (exact song: nCmDzOaArkc) */}
      <YouTubeMusicPlayer
        strings={strings}
        boostIntensity={countdown.isFinalTenSeconds}
      />

      {/* Settings & Custom Midnight Greeting modal */}
      <SettingsModal
        open={settingsOpen}
        strings={strings}
        autoFireworks={autoFireworks}
        sfxVolume={sfxVolume}
        customGreeting={customGreeting}
        onClose={() => setSettingsOpen(false)}
        onToggleAutoFireworks={handleToggleAutoFireworks}
        onChangeSfxVolume={handleChangeSfxVolume}
        onSaveGreeting={handleSaveGreeting}
      />

      {/* Offline connectivity indicator */}
      <OfflineIndicator strings={strings} />

      {/* Clean non-blocking toast message for Share / Fullscreen */}
      {toast && (
        <div
          role="status"
          aria-live="polite"
          data-testid="toast-message"
          className="luxury-panel fixed left-1/2 top-20 z-40 -translate-x-1/2 rounded-full px-5 py-2.5 text-xs font-semibold text-[#fff3d1] sm:text-sm whitespace-nowrap"
        >
          {toast}
        </div>
      )}
    </div>
  );
}
