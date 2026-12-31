import { Fragment } from 'react';
import { LocaleStrings } from '../utils/i18n';
import { CountdownSnapshot, padTwo } from '../utils/time';

interface CountdownCardsProps {
  countdown: CountdownSnapshot;
  strings: LocaleStrings;
}

export function CountdownCards({ countdown, strings }: CountdownCardsProps) {
  const units = [
    { key: 'days', label: strings.days, value: countdown.days, aria: strings.daysAria },
    { key: 'hours', label: strings.hours, value: countdown.hours, aria: strings.hoursAria },
    { key: 'minutes', label: strings.minutes, value: countdown.minutes, aria: strings.minutesAria },
    { key: 'seconds', label: strings.seconds, value: countdown.seconds, aria: strings.secondsAria },
  ];

  const isUrgent = countdown.isFinalMinute;

  return (
    <section
      aria-label="Countdown to 2027"
      className="landscape-countdown grid w-full max-w-5xl grid-cols-2 items-center justify-items-center gap-x-6 gap-y-7 sm:flex sm:flex-nowrap sm:items-baseline sm:justify-center sm:gap-x-3 md:gap-x-5 lg:gap-x-7"
    >
      {units.map((unit, index) => {
        const formatted = padTwo(unit.value);
        return (
          <Fragment key={unit.key}>
            <div className="landscape-unit flex min-w-[6.25rem] flex-col items-center justify-center text-center sm:min-w-[6.5rem] md:min-w-[8rem] lg:min-w-[9.5rem]">
              <span
                key={`${unit.key}-${formatted}`}
                aria-label={`${formatted} ${unit.aria}`}
                data-testid={`countdown-${unit.key}`}
                className={`digit-tick landscape-digit font-mono text-[clamp(3.5rem,14.5vw,4.5rem)] font-semibold leading-none tracking-[-0.02em] tabular-nums sm:text-[clamp(3.5rem,8.4vw,6.75rem)] ${
                  isUrgent
                    ? 'countdown-digit-urgent text-[#fff7db]'
                    : 'countdown-digit-glow text-[#fffdf7]'
                }`}
              >
                {formatted}
              </span>
              <span
                className={`landscape-label mt-2.5 text-[11px] font-semibold tracking-[0.28em] uppercase sm:mt-3.5 sm:text-xs md:text-sm ${
                  isUrgent ? 'text-[#f8d77d]' : 'text-[#e3c786]'
                }`}
              >
                {unit.label}
              </span>
            </div>

            {index < units.length - 1 && (
              <span
                aria-hidden="true"
                className="countdown-separator hidden select-none font-mono text-[clamp(2.5rem,5.5vw,4.5rem)] font-light leading-none text-[#f4cb6e]/55 sm:inline-block sm:-translate-y-4 md:-translate-y-5"
              >
                :
              </span>
            )}
          </Fragment>
        );
      })}
    </section>
  );
}
