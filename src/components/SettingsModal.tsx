import { FormEvent, useEffect, useState } from 'react';
import { RotateCcw, X } from 'lucide-react';
import { CustomGreeting, LocaleStrings } from '../utils/i18n';

interface SettingsModalProps {
  open: boolean;
  strings: LocaleStrings;
  autoFireworks: boolean;
  sfxVolume: number;
  customGreeting: CustomGreeting | null;
  onClose: () => void;
  onToggleAutoFireworks: () => void;
  onChangeSfxVolume: (value: number) => void;
  onSaveGreeting: (greeting: CustomGreeting | null) => void;
}

export function SettingsModal({
  open,
  strings,
  autoFireworks,
  sfxVolume,
  customGreeting,
  onClose,
  onToggleAutoFireworks,
  onChangeSfxVolume,
  onSaveGreeting,
}: SettingsModalProps) {
  const [titleInput, setTitleInput] = useState(customGreeting?.title ?? '');
  const [subtitleInput, setSubtitleInput] = useState(customGreeting?.subtitle ?? '');

  useEffect(() => {
    if (open) {
      setTitleInput(customGreeting?.title ?? '');
      setSubtitleInput(customGreeting?.subtitle ?? '');
    }
  }, [open, customGreeting]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  if (!open) return null;

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    const cleanedTitle = titleInput.trim();
    const cleanedSubtitle = subtitleInput.trim();
    if (!cleanedTitle && !cleanedSubtitle) {
      onSaveGreeting(null);
    } else {
      onSaveGreeting({ title: cleanedTitle, subtitle: cleanedSubtitle });
    }
    onClose();
  };

  const handleReset = () => {
    setTitleInput('');
    setSubtitleInput('');
    onSaveGreeting(null);
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="settings-modal-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 px-4 py-6"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="luxury-panel w-full max-w-md rounded-3xl p-6 text-left">
        <div className="flex items-center justify-between gap-4 border-b border-white/10 pb-4">
          <h2
            id="settings-modal-title"
            className="font-display text-lg font-bold tracking-wide text-[#fae09b]"
          >
            {strings.settingsTitle}
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label={strings.close}
            className="flex h-9 w-9 cursor-pointer items-center justify-center rounded-full text-[#cfc9de] transition-colors hover:bg-white/10 hover:text-white focus-visible:outline-2 focus-visible:outline-[#f5c76b]"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        {/* Auto Fireworks & Fireworks Volume */}
        <div className="mt-5 space-y-5">
          <div className="flex items-center justify-between gap-4">
            <label
              htmlFor="auto-fireworks-toggle"
              className="text-sm font-medium text-[#eeeae0]"
            >
              {strings.autoFireworks}
            </label>
            <button
              id="auto-fireworks-toggle"
              type="button"
              role="switch"
              aria-checked={autoFireworks}
              onClick={onToggleAutoFireworks}
              className={`relative inline-flex h-7 w-12 shrink-0 cursor-pointer items-center rounded-full border transition-colors duration-200 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#f5c76b] ${
                autoFireworks
                  ? 'border-[#f5c76b]/80 bg-gradient-to-r from-[#8b5cf6] to-[#d99f32]'
                  : 'border-white/20 bg-white/10'
              }`}
            >
              <span
                className={`inline-block h-5 w-5 rounded-full bg-white shadow transition-transform duration-200 ${
                  autoFireworks ? 'translate-x-6' : 'translate-x-1'
                }`}
              />
            </button>
          </div>

          <div>
            <div className="mb-2 flex items-center justify-between text-sm">
              <label htmlFor="sfx-volume-slider" className="font-medium text-[#eeeae0]">
                {strings.fireworksVolume}
              </label>
              <span className="font-mono text-xs font-semibold text-[#f6d077] tabular-nums">
                {Math.round(sfxVolume * 100)}%
              </span>
            </div>
            <input
              id="sfx-volume-slider"
              type="range"
              min={0}
              max={100}
              step={1}
              value={Math.round(sfxVolume * 100)}
              onChange={(e) => onChangeSfxVolume(Number(e.target.value) / 100)}
              className="gold-slider w-full"
            />
          </div>
        </div>

        {/* Custom Midnight Greeting form */}
        <form onSubmit={handleSubmit} className="mt-6 border-t border-white/10 pt-5">
          <h3 className="text-sm font-semibold text-[#f6d077]">
            {strings.customGreetingTitle}
          </h3>

          <div className="mt-3 space-y-3">
            <div>
              <label
                htmlFor="custom-greeting-title"
                className="mb-1 block text-xs text-[#cfc9d8]"
              >
                {strings.customGreetingTitleLabel}
              </label>
              <input
                id="custom-greeting-title"
                type="text"
                maxLength={64}
                value={titleInput}
                onChange={(e) => setTitleInput(e.target.value)}
                placeholder={strings.celebrationTitle}
                className="w-full rounded-xl border border-white/15 bg-black/35 px-3.5 py-2.5 text-sm text-white placeholder:text-white/35 focus:border-[#f5c76b]/70 focus:outline-none"
              />
            </div>

            <div>
              <label
                htmlFor="custom-greeting-subtitle"
                className="mb-1 block text-xs text-[#cfc9d8]"
              >
                {strings.customGreetingSubtitleLabel}
              </label>
              <textarea
                id="custom-greeting-subtitle"
                rows={2}
                maxLength={140}
                value={subtitleInput}
                onChange={(e) => setSubtitleInput(e.target.value)}
                placeholder={strings.celebrationSubtitle}
                className="w-full resize-none rounded-xl border border-white/15 bg-black/35 px-3.5 py-2.5 text-sm text-white placeholder:text-white/35 focus:border-[#f5c76b]/70 focus:outline-none"
              />
            </div>
          </div>

          <div className="mt-5 flex flex-wrap items-center justify-between gap-2.5">
            <button
              type="button"
              onClick={handleReset}
              className="inline-flex cursor-pointer items-center gap-1.5 rounded-full border border-white/15 px-3.5 py-2 text-xs font-semibold text-[#d9d4e3] transition-colors hover:border-white/35 hover:text-white"
            >
              <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
              {strings.resetGreeting}
            </button>

            <button
              type="submit"
              className="inline-flex cursor-pointer items-center justify-center rounded-full bg-gradient-to-b from-[#fae09b] to-[#cf932a] px-5 py-2 text-xs font-semibold text-[#120d04] shadow-[0_6px_20px_-6px_rgba(245,199,107,0.5)] transition-transform hover:scale-[1.02] active:scale-[0.98]"
            >
              {strings.saveGreeting}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
