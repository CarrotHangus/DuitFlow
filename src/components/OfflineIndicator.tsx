import { WifiOff } from 'lucide-react';
import { useOnlineStatus } from '../hooks/usePWAInstall';

export function OfflineIndicator() {
  const isOnline = useOnlineStatus();

  if (isOnline) return null;

  return (
    <div
      role="status"
      aria-live="polite"
      data-testid="offline-indicator"
      className="fixed bottom-[calc(4.75rem+env(safe-area-inset-bottom))] lg:bottom-6 left-4 z-50 inline-flex items-center gap-2 rounded-full bg-[var(--md-tertiary)] px-4 py-2 text-xs font-semibold text-[var(--md-on-tertiary)] shadow-lg"
    >
      <WifiOff className="h-3.5 w-3.5 shrink-0" />
      Offline — viewing cached data
    </div>
  );
}
