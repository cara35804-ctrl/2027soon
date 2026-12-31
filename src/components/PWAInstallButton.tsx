import { useEffect, useState } from 'react';
import { Download, PlusSquare, Share, X } from 'lucide-react';
import { usePWAInstall } from '../hooks/usePWAInstall';
import { LocaleStrings } from '../utils/i18n';

interface PWAInstallButtonProps {
  strings: LocaleStrings;
}

export function PWAInstallButton({ strings }: PWAInstallButtonProps) {
  const { isInstallable, canPromptNative, showIOSGuideOption, promptInstall } =
    usePWAInstall();
  const [iosGuideOpen, setIosGuideOpen] = useState(false);

  useEffect(() => {
    if (!iosGuideOpen) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setIosGuideOpen(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [iosGuideOpen]);

  if (!isInstallable) {
    return null;
  }

  const handleClick = async () => {
    if (canPromptNative) {
      await promptInstall();
      return;
    }
    if (showIOSGuideOption) {
      setIosGuideOpen(true);
    }
  };

  return (
    <>
      <button
        type="button"
        onClick={handleClick}
        aria-label={strings.installApp}
        title={strings.installApp}
        data-testid="pwa-install-btn"
        className="inline-flex min-h-[44px] min-w-[44px] cursor-pointer items-center justify-center gap-2 rounded-full border border-[#f5c76b]/45 bg-[#1b1734]/88 px-3.5 py-2.5 text-sm font-semibold text-[#fae3a4] transition-colors duration-150 hover:border-[#f5c76b]/85 hover:bg-[#27204a] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#f5c76b] whitespace-nowrap shrink-0"
      >
        <Download className="h-4 w-4 shrink-0" aria-hidden="true" />
        <span className="hidden md:inline">{strings.installApp}</span>
      </button>

      {iosGuideOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/72 p-4"
          onClick={() => setIosGuideOpen(false)}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="ios-install-title"
            data-testid="ios-install-modal"
            onClick={(e) => e.stopPropagation()}
            className="luxury-panel w-full max-w-sm rounded-3xl p-6 text-left"
          >
            <div className="flex items-start justify-between gap-3">
              <div>
                <h2
                  id="ios-install-title"
                  className="font-display text-lg font-bold text-[#fff3d1]"
                >
                  {strings.installIosTitle}
                </h2>
                <p className="mt-1 text-xs leading-relaxed text-[#d7d2c6]">
                  {strings.installIosSubtitle}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setIosGuideOpen(false)}
                aria-label={strings.close}
                className="flex h-8 w-8 shrink-0 cursor-pointer items-center justify-center rounded-full text-[#cfc9de] transition-colors hover:bg-white/10 hover:text-white"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>

            <ol className="mt-5 space-y-3 text-sm text-[#ece8df]">
              <li className="flex items-center gap-3 rounded-2xl border border-white/10 bg-white/[0.04] px-3.5 py-2.5">
                <Share className="h-4 w-4 shrink-0 text-[#f6d077]" aria-hidden="true" />
                <span>{strings.installIosStep1}</span>
              </li>
              <li className="flex items-center gap-3 rounded-2xl border border-white/10 bg-white/[0.04] px-3.5 py-2.5">
                <PlusSquare className="h-4 w-4 shrink-0 text-[#f6d077]" aria-hidden="true" />
                <span>{strings.installIosStep2}</span>
              </li>
              <li className="flex items-center gap-3 rounded-2xl border border-white/10 bg-white/[0.04] px-3.5 py-2.5">
                <Download className="h-4 w-4 shrink-0 text-[#f6d077]" aria-hidden="true" />
                <span>{strings.installIosStep3}</span>
              </li>
            </ol>

            <button
              type="button"
              onClick={() => setIosGuideOpen(false)}
              className="mt-5 inline-flex min-h-[44px] w-full cursor-pointer items-center justify-center rounded-full bg-gradient-to-b from-[#fae09b] to-[#cf932a] px-5 py-2.5 text-sm font-semibold text-[#110d05] transition-transform active:scale-[0.98]"
            >
              {strings.installDone}
            </button>
          </div>
        </div>
      )}
    </>
  );
}
