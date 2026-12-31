import { CustomGreeting, LocaleStrings } from '../utils/i18n';

interface CelebrationOverlayProps {
  replayKey: number;
  strings: LocaleStrings;
  customGreeting: CustomGreeting | null;
}

export function CelebrationOverlay({
  replayKey,
  strings,
  customGreeting,
}: CelebrationOverlayProps) {
  const headline = customGreeting?.title || strings.celebrationTitle;
  const subtitle = customGreeting?.subtitle || strings.celebrationSubtitle;

  return (
    <section
      key={replayKey}
      aria-live="polite"
      aria-label="New Year 2027 Celebration"
      className="flex flex-col items-center text-center"
    >
      <p className="celebration-enter text-sm font-semibold tracking-[0.28em] text-[#f5d07a] uppercase sm:text-base">
        {strings.celebrationKicker}
      </p>

      <div className="gold-3d-wrap mt-4">
        <h1 className="celebration-enter-delay gold-text max-w-4xl font-display text-[clamp(2.5rem,7.2vw,5.75rem)] font-bold leading-[1.08] tracking-[0.04em] [text-wrap:balance]">
          {headline}
        </h1>
      </div>

      <p className="celebration-enter-late mt-5 max-w-2xl text-base font-normal leading-relaxed text-[#f0ece3] [text-wrap:balance] sm:text-xl">
        {subtitle}
      </p>
    </section>
  );
}
