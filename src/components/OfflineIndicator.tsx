import { WifiOff } from 'lucide-react';
import { useOnlineStatus } from '../hooks/useOnlineStatus';
import { LocaleStrings } from '../utils/i18n';

interface OfflineIndicatorProps {
  strings: LocaleStrings;
}

export function OfflineIndicator({ strings }: OfflineIndicatorProps) {
  const isOnline = useOnlineStatus();

  if (isOnline) {
    return null;
  }

  return (
    <div
      role="status"
      aria-live="polite"
      data-testid="offline-indicator"
      className="luxury-panel fixed left-1/2 top-16 z-40 flex -translate-x-1/2 items-center gap-2 rounded-full border-[#f5c76b]/45 px-4 py-2 text-xs font-semibold text-[#fff3d1] whitespace-nowrap sm:top-20"
    >
      <WifiOff className="h-3.5 w-3.5 shrink-0 text-[#f6d077]" aria-hidden="true" />
      <span>{strings.offlineNotice}</span>
    </div>
  );
}
