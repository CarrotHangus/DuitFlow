import { useState } from 'react';
import { Download, PlusSquare, Share, Smartphone, X } from 'lucide-react';
import { usePWAInstall } from '../hooks/usePWAInstall';

interface PWAInstallButtonProps {
  variant?: 'menu' | 'button' | 'card' | 'subtle';
  onAfterAction?: () => void;
}

export function PWAInstallButton({
  variant = 'button',
  onAfterAction,
}: PWAInstallButtonProps) {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showIOSGuide, setShowIOSGuide] = useState(false);

  if (isInstalled) {
    return null;
  }

  const canPrompt = isInstallable || isIOS;
  if (!canPrompt && variant !== 'card') {
    return null;
  }

  const handleClick = async () => {
    if (isInstallable) {
      await install();
      onAfterAction?.();
    } else if (isIOS) {
      setShowIOSGuide(true);
    }
  };

  const iosModal = showIOSGuide ? (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="ios-install-title"
      className="fixed inset-0 z-[70] flex items-center justify-center bg-black/50 p-4 backdrop-blur-[2px]"
      onClick={() => {
        setShowIOSGuide(false);
        onAfterAction?.();
      }}
    >
      <div
        className="m3-card w-full max-w-sm p-6 space-y-4 shadow-xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-3">
            <span className="inline-flex h-10 w-10 items-center justify-center rounded-[14px] bg-[var(--md-primary-container)] text-[var(--md-on-primary-container)] shrink-0">
              <Smartphone className="h-5 w-5" />
            </span>
            <div>
              <h3
                id="ios-install-title"
                className="text-[17px] font-bold tracking-[-0.02em] text-[var(--md-on-surface)]"
              >
                Install DuitFlow on iOS
              </h3>
              <p className="text-xs text-[var(--md-on-surface-variant)]">
                Add it to your Home Screen
              </p>
            </div>
          </div>
          <button
            type="button"
            aria-label="Close install instructions"
            onClick={() => {
              setShowIOSGuide(false);
              onAfterAction?.();
            }}
            className="m3-icon-btn h-8 w-8 inline-flex items-center justify-center cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <ol className="space-y-3 text-sm text-[var(--md-on-surface)]">
          <li className="flex items-start gap-3 rounded-[16px] bg-[var(--md-surface-low)] p-3">
            <span className="inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-[var(--md-primary)] text-[var(--md-on-primary)] text-xs font-bold">
              1
            </span>
            <p className="leading-snug">
              Tap the{' '}
              <span className="inline-flex items-center gap-1 font-semibold">
                <Share className="h-3.5 w-3.5 text-[var(--md-primary)]" />
                Share
              </span>{' '}
              button in your Safari toolbar.
            </p>
          </li>
          <li className="flex items-start gap-3 rounded-[16px] bg-[var(--md-surface-low)] p-3">
            <span className="inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-[var(--md-primary)] text-[var(--md-on-primary)] text-xs font-bold">
              2
            </span>
            <p className="leading-snug">
              Scroll down and tap{' '}
              <span className="inline-flex items-center gap-1 font-semibold">
                <PlusSquare className="h-3.5 w-3.5 text-[var(--md-primary)]" />
                Add to Home Screen
              </span>
              .
            </p>
          </li>
          <li className="flex items-start gap-3 rounded-[16px] bg-[var(--md-surface-low)] p-3">
            <span className="inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-[var(--md-primary)] text-[var(--md-on-primary)] text-xs font-bold">
              3
            </span>
            <p className="leading-snug">
              Tap <strong>Add</strong> in the top-right corner to launch DuitFlow like an app.
            </p>
          </li>
        </ol>

        <button
          type="button"
          onClick={() => {
            setShowIOSGuide(false);
            onAfterAction?.();
          }}
          className="m3-btn-filled min-h-[44px] w-full text-sm font-semibold cursor-pointer"
        >
          Got it
        </button>
      </div>
    </div>
  ) : null;

  if (variant === 'menu') {
    return (
      <>
        <button
          type="button"
          role="menuitem"
          data-testid="menu-install-app"
          onClick={() => void handleClick()}
          className="w-full min-h-[42px] px-3.5 rounded-[14px] flex items-center gap-3 text-left text-[13px] font-semibold text-[var(--md-primary)] hover:bg-[var(--md-primary-container)]/55 transition-colors cursor-pointer"
        >
          <Download className="h-4 w-4 shrink-0" />
          Install DuitFlow App
        </button>
        {iosModal}
      </>
    );
  }

  if (variant === 'subtle') {
    return (
      <>
        <button
          type="button"
          data-testid="signin-install-app"
          onClick={() => void handleClick()}
          className="m3-btn-tonal min-h-[42px] w-full px-5 inline-flex items-center justify-center gap-2 text-[13px] font-semibold cursor-pointer"
        >
          <Download className="h-4 w-4 shrink-0" />
          Install on this device
        </button>
        {iosModal}
      </>
    );
  }

  if (variant === 'card') {
    return (
      <>
        <section
          data-testid="settings-install-card"
          className="m3-card p-6 sm:p-7 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
        >
          <div className="flex items-start gap-3.5 min-w-0">
            <span className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-[16px] bg-[var(--md-primary-container)] text-[var(--md-on-primary-container)]">
              <Smartphone className="h-5 w-5" />
            </span>
            <div className="min-w-0">
              <h2 className="text-[18px] font-bold text-[var(--md-on-surface)]">
                Install App
              </h2>
              <p className="text-xs text-[var(--md-on-surface-variant)] mt-0.5 leading-relaxed">
                {canPrompt
                  ? 'Add DuitFlow to your home screen for quick full-screen access and offline viewing.'
                  : 'Open DuitFlow in Chrome (Android) or Safari (iOS) and choose “Add to Home Screen” from your browser menu.'}
              </p>
            </div>
          </div>

          {canPrompt && (
            <button
              type="button"
              data-testid="settings-install-btn"
              onClick={() => void handleClick()}
              className="m3-btn-filled min-h-[42px] inline-flex items-center justify-center gap-2 px-5 text-xs font-semibold whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Download className="h-4 w-4" />
              {isIOS ? 'How to Install' : 'Install App'}
            </button>
          )}
        </section>
        {iosModal}
      </>
    );
  }

  return (
    <>
      <button
        type="button"
        data-testid="install-app-btn"
        onClick={() => void handleClick()}
        className="m3-btn-tonal min-h-[38px] inline-flex items-center gap-1.5 px-4 text-xs font-semibold whitespace-nowrap shrink-0 cursor-pointer"
      >
        <Download className="h-4 w-4 shrink-0" />
        Install App
      </button>
      {iosModal}
    </>
  );
}
