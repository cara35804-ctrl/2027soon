import { LocaleStrings } from '../utils/i18n';

interface FinalCountdownOverlayProps {
  secondsRemaining: number;
  strings: LocaleStrings;
}

export function FinalCountdownOverlay({
  secondsRemaining,
  strings,
}: FinalCountdownOverlayProps) {
  const displayNumber = Math.max(1, Math.min(10, secondsRemaining));

  return (
    <section
      aria-live="assertive"
      aria-label={strings.finalCountdownLabel}
      data-testid="final-ten-overlay"
      className="relative flex flex-col items-center justify-center py-6 text-center"
    >
      {/* Radiant golden halo behind the giant numeral */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute h-[280px] w-[280px] rounded-full sm:h-[420px] sm:w-[420px]"
        style={{
          background:
            'radial-gradient(circle, rgba(246, 208, 119, 0.34) 0%, rgba(168, 85, 247, 0.16) 44%, rgba(0,0,0,0) 72%)',
        }}
      />

      <p className="goodbye-glow relative text-sm font-semibold tracking-[0.3em] text-[#f6d077] uppercase sm:text-lg">
        {strings.goodbye}
      </p>

      <div
        key={displayNumber}
        className="final-ten-zoom gold-3d-wrap relative my-2 flex items-center justify-center"
      >
        <span
          data-testid="final-ten-digit"
          className="gold-text font-display text-[clamp(7.5rem,28vw,17rem)] font-bold leading-none tabular-nums select-none"
        >
          {displayNumber}
        </span>
      </div>

      <p className="relative text-xs font-medium tracking-[0.2em] text-[#e5dfc9] uppercase sm:text-sm">
        {strings.finalCountdownLabel}
      </p>
    </section>
  );
}
