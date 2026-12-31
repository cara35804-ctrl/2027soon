import {
  Maximize2,
  Minimize2,
  RotateCcw,
  Share2,
  SlidersHorizontal,
  Sparkles,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { LocaleStrings } from '../utils/i18n';
import { PWAInstallButton } from './PWAInstallButton';

interface ControlBarProps {
  strings: LocaleStrings;
  isNewYear: boolean;
  sfxEnabled: boolean;
  isFullscreen: boolean;
  onLaunchFireworks: () => void;
  onReplayCelebration: () => void;
  onToggleSfx: () => void;
  onToggleFullscreen: () => void;
  onShare: () => void;
  onOpenSettings: () => void;
}

export function ControlBar({
  strings,
  isNewYear,
  sfxEnabled,
  isFullscreen,
  onLaunchFireworks,
  onReplayCelebration,
  onToggleSfx,
  onToggleFullscreen,
  onShare,
  onOpenSettings,
}: ControlBarProps) {
  return (
    <div
      role="group"
      aria-label="Celebration controls"
      className="landscape-controls flex w-full max-w-4xl flex-wrap items-center justify-center gap-2 sm:gap-3"
    >
      <button
        type="button"
        onClick={onLaunchFireworks}
        className="inline-flex min-h-[44px] cursor-pointer items-center justify-center gap-2 rounded-full bg-gradient-to-b from-[#fae09b] to-[#cf932a] px-5 py-2.5 text-sm font-semibold text-[#110d05] shadow-[0_8px_28px_-6px_rgba(245,199,107,0.55)] transition-transform duration-150 hover:scale-[1.02] hover:brightness-105 active:scale-[0.98] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#fae09b] whitespace-nowrap shrink-0 sm:px-6"
      >
        <Sparkles className="h-4 w-4 shrink-0" aria-hidden="true" />
        {strings.launchFireworks}
      </button>

      {isNewYear && (
        <button
          type="button"
          onClick={onReplayCelebration}
          className="inline-flex min-h-[44px] cursor-pointer items-center justify-center gap-2 rounded-full border border-[#f5c76b]/55 bg-[#1b1734]/90 px-5 py-2.5 text-sm font-semibold text-[#fff3d1] transition-colors duration-150 hover:border-[#f5c76b]/90 hover:bg-[#27204a] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#f5c76b] whitespace-nowrap shrink-0"
        >
          <RotateCcw className="h-4 w-4 shrink-0" aria-hidden="true" />
          {strings.replayCelebration}
        </button>
      )}

      <button
        type="button"
        onClick={onToggleSfx}
        aria-pressed={sfxEnabled}
        className={`inline-flex min-h-[44px] cursor-pointer items-center justify-center gap-2 rounded-full border px-4 py-2.5 text-sm font-semibold transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#f5c76b] whitespace-nowrap shrink-0 sm:px-5 ${
          sfxEnabled
            ? 'border-[#f5c76b]/65 bg-[#2a2240]/92 text-[#fff3d1]'
            : 'border-white/20 bg-[#0d1024]/82 text-[#e0dde6] hover:border-white/38 hover:text-white'
        }`}
      >
        {sfxEnabled ? (
          <Volume2 className="h-4 w-4 shrink-0 text-[#f6d077]" aria-hidden="true" />
        ) : (
          <VolumeX className="h-4 w-4 shrink-0" aria-hidden="true" />
        )}
        {sfxEnabled ? strings.soundOn : strings.soundOff}
      </button>

      <button
        type="button"
        onClick={onToggleFullscreen}
        aria-label={isFullscreen ? strings.fullscreenExit : strings.fullscreenEnter}
        title={isFullscreen ? strings.fullscreenExit : strings.fullscreenEnter}
        className="inline-flex min-h-[44px] min-w-[44px] cursor-pointer items-center justify-center gap-2 rounded-full border border-white/20 bg-[#0d1024]/82 px-3.5 py-2.5 text-sm font-semibold text-[#e0dde6] transition-colors duration-150 hover:border-[#f5c76b]/45 hover:text-[#fff3d1] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#f5c76b] whitespace-nowrap shrink-0"
      >
        {isFullscreen ? (
          <Minimize2 className="h-4 w-4 shrink-0" aria-hidden="true" />
        ) : (
          <Maximize2 className="h-4 w-4 shrink-0" aria-hidden="true" />
        )}
        <span className="hidden md:inline">
          {isFullscreen ? strings.fullscreenExit : strings.fullscreenEnter}
        </span>
      </button>

      <button
        type="button"
        onClick={onShare}
        aria-label={strings.share}
        title={strings.share}
        className="inline-flex min-h-[44px] min-w-[44px] cursor-pointer items-center justify-center gap-2 rounded-full border border-white/20 bg-[#0d1024]/82 px-3.5 py-2.5 text-sm font-semibold text-[#e0dde6] transition-colors duration-150 hover:border-[#f5c76b]/45 hover:text-[#fff3d1] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#f5c76b] whitespace-nowrap shrink-0"
      >
        <Share2 className="h-4 w-4 shrink-0" aria-hidden="true" />
        <span className="hidden md:inline">{strings.share}</span>
      </button>

      <PWAInstallButton strings={strings} />

      <button
        type="button"
        onClick={onOpenSettings}
        aria-label={strings.settingsTitle}
        title={strings.settingsTitle}
        className="inline-flex min-h-[44px] min-w-[44px] cursor-pointer items-center justify-center rounded-full border border-white/20 bg-[#0d1024]/82 px-3 py-2.5 text-[#e0dde6] transition-colors duration-150 hover:border-[#f5c76b]/45 hover:text-[#fff3d1] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#f5c76b] shrink-0"
      >
        <SlidersHorizontal className="h-4 w-4 shrink-0" aria-hidden="true" />
      </button>
    </div>
  );
}
