import { useEffect, useRef, useState } from 'react';
import {
  ChevronDown,
  Cloud,
  Loader2,
  LogOut,
  Moon,
  Settings,
  SlidersHorizontal,
  Sun,
} from 'lucide-react';
import type { User } from 'firebase/auth';
import { PIXEL_PALETTES, useTheme } from '../lib/theme';
import { SplitSwatch } from './ThemeToggle';

export function getUserInitials(user: Pick<User, 'displayName' | 'email'>): string {
  const source = (user.displayName || user.email || 'U').trim();
  const parts = source.split(/[\s.@_-]+/).filter(Boolean);
  if (parts.length >= 2) {
    return (parts[0][0] + parts[1][0]).toUpperCase();
  }
  return source.slice(0, 2).toUpperCase();
}

interface UserAvatarProps {
  user: Pick<User, 'displayName' | 'email' | 'photoURL'>;
  sizeClass?: string;
  textClass?: string;
}

export function UserAvatar({
  user,
  sizeClass = 'h-9 w-9',
  textClass = 'text-xs',
}: UserAvatarProps) {
  const [imgFailed, setImgFailed] = useState(false);

  useEffect(() => {
    setImgFailed(false);
  }, [user.photoURL]);

  const showImage = Boolean(user.photoURL && !imgFailed);

  return showImage ? (
    <img
      src={user.photoURL!}
      alt={user.displayName || user.email || 'User avatar'}
      referrerPolicy="no-referrer"
      onError={() => setImgFailed(true)}
      className={`${sizeClass} rounded-full object-cover shrink-0 bg-[var(--md-surface-high)]`}
    />
  ) : (
    <span
      aria-hidden="true"
      className={`${sizeClass} rounded-full shrink-0 inline-flex items-center justify-center font-bold ${textClass} bg-[var(--md-primary-container)] text-[var(--md-on-primary-container)]`}
    >
      {getUserInitials(user)}
    </span>
  );
}

interface UserMenuProps {
  user: User;
  syncBusy: boolean;
  onOpenSettings: () => void;
  onOpenSetup: () => void;
  onSignOut: () => void;
}

export function UserMenu({
  user,
  syncBusy,
  onOpenSettings,
  onOpenSetup,
  onSignOut,
}: UserMenuProps) {
  const { theme, palette, setTheme, setPalette } = useTheme();
  const [open, setOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  const isDark = theme === 'dark';
  const activePalette =
    PIXEL_PALETTES.find((p) => p.id === palette) ?? PIXEL_PALETTES[0];

  useEffect(() => {
    if (!open) return;
    function handleOutside(e: MouseEvent) {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    }
    function handleKey(e: KeyboardEvent) {
      if (e.key === 'Escape') setOpen(false);
    }
    document.addEventListener('mousedown', handleOutside);
    document.addEventListener('keydown', handleKey);
    return () => {
      document.removeEventListener('mousedown', handleOutside);
      document.removeEventListener('keydown', handleKey);
    };
  }, [open]);

  const displayName = user.displayName || 'DuitFlow User';
  const email = user.email || '';

  return (
    <div ref={containerRef} className="relative shrink-0">
      <button
        type="button"
        data-testid="user-menu-trigger"
        aria-label={`Account menu for ${displayName}`}
        aria-haspopup="menu"
        aria-expanded={open}
        onClick={() => setOpen((prev) => !prev)}
        className={`relative inline-flex items-center gap-1 rounded-full p-0.5 pr-1 sm:pr-2 transition-all cursor-pointer border ${
          open
            ? 'border-[var(--md-primary)] bg-[var(--md-primary-container)]/40'
            : 'border-[var(--md-outline-variant)]/60 bg-[var(--md-surface-low)] hover:bg-[var(--md-surface-high)]'
        }`}
      >
        <span className="relative inline-flex">
          <UserAvatar user={user} sizeClass="h-[30px] w-[30px]" textClass="text-[11px]" />
          {syncBusy && (
            <span
              aria-hidden="true"
              className="absolute -bottom-0.5 -right-0.5 h-3 w-3 rounded-full bg-[var(--md-surface-lowest)] inline-flex items-center justify-center"
            >
              <Loader2 className="h-2.5 w-2.5 animate-spin text-[var(--md-primary)]" />
            </span>
          )}
        </span>
        <ChevronDown
          className={`h-3.5 w-3.5 text-[var(--md-on-surface-variant)] transition-transform duration-200 hidden sm:block ${
            open ? 'rotate-180 text-[var(--md-primary)]' : ''
          }`}
        />
      </button>

      {open && (
        <div
          role="menu"
          data-testid="user-menu-dropdown"
          aria-label="Account menu"
          className="m3-menu absolute right-0 top-[calc(100%+10px)] z-50 w-[292px] max-w-[calc(100vw-24px)] p-2.5"
        >
          {/* User Identity Header */}
          <div className="flex items-center gap-3 p-3 rounded-[18px] bg-[var(--md-surface-low)] mb-1.5">
            <UserAvatar user={user} sizeClass="h-11 w-11" textClass="text-sm" />
            <div className="min-w-0 flex-1">
              <p className="text-sm font-bold text-[var(--md-on-surface)] truncate">
                {displayName}
              </p>
              {email && (
                <p className="text-[11px] text-[var(--md-on-surface-variant)] truncate">
                  {email}
                </p>
              )}
              <p className="mt-1 inline-flex items-center gap-1 text-[10px] font-semibold text-[var(--md-primary)]">
                {syncBusy ? (
                  <>
                    <Loader2 className="h-2.5 w-2.5 animate-spin" />
                    Syncing cloud...
                  </>
                ) : (
                  <>
                    <Cloud className="h-2.5 w-2.5" />
                    Cloud sync active
                  </>
                )}
              </p>
            </div>
          </div>

          <div className="space-y-0.5 py-1">
            <button
              type="button"
              role="menuitem"
              onClick={() => {
                setOpen(false);
                onOpenSettings();
              }}
              className="w-full min-h-[42px] px-3.5 rounded-[14px] flex items-center gap-3 text-left text-[13px] font-semibold text-[var(--md-on-surface)] hover:bg-[var(--md-surface-high)] transition-colors cursor-pointer"
            >
              <Settings className="h-4 w-4 text-[var(--md-on-surface-variant)]" />
              Account Settings
            </button>

            <button
              type="button"
              role="menuitem"
              onClick={() => {
                setOpen(false);
                onOpenSetup();
              }}
              className="w-full min-h-[42px] px-3.5 rounded-[14px] flex items-center gap-3 text-left text-[13px] font-semibold text-[var(--md-on-surface)] hover:bg-[var(--md-surface-high)] transition-colors cursor-pointer"
            >
              <SlidersHorizontal className="h-4 w-4 text-[var(--md-on-surface-variant)]" />
              Edit Income &amp; Setup
            </button>
          </div>

          <div className="my-1.5 border-t m3-divider" />

          {/* Appearance Controls: Light/Dark & Color Palette */}
          <div className="px-2 py-2 space-y-2.5" data-testid="menu-appearance-section">
            <div className="flex items-center justify-between px-1">
              <span className="text-[11px] font-semibold text-[var(--md-on-surface-variant)]">
                Appearance
              </span>
              <span className="text-[11px] font-medium text-[var(--md-on-surface-variant)]">
                {activePalette.label}
              </span>
            </div>

            <div className="flex items-center gap-1 p-1 rounded-full bg-[var(--md-surface-low)]">
              <button
                type="button"
                data-testid="menu-theme-light"
                aria-pressed={!isDark}
                onClick={() => setTheme('light')}
                className={`flex-1 min-h-[34px] inline-flex items-center justify-center gap-1.5 rounded-full text-xs font-semibold transition-all cursor-pointer ${
                  !isDark
                    ? 'bg-[var(--md-primary)] text-[var(--md-on-primary)]'
                    : 'text-[var(--md-on-surface-variant)] hover:text-[var(--md-on-surface)]'
                }`}
              >
                <Sun className="h-3.5 w-3.5" />
                Light
              </button>
              <button
                type="button"
                data-testid="menu-theme-dark"
                aria-pressed={isDark}
                onClick={() => setTheme('dark')}
                className={`flex-1 min-h-[34px] inline-flex items-center justify-center gap-1.5 rounded-full text-xs font-semibold transition-all cursor-pointer ${
                  isDark
                    ? 'bg-[var(--md-primary)] text-[var(--md-on-primary)]'
                    : 'text-[var(--md-on-surface-variant)] hover:text-[var(--md-on-surface)]'
                }`}
              >
                <Moon className="h-3.5 w-3.5" />
                Dark
              </button>
            </div>

            <div className="grid grid-cols-6 gap-1.5 px-0.5 pt-0.5">
              {PIXEL_PALETTES.map((p) => {
                const selected = p.id === palette;
                return (
                  <button
                    key={p.id}
                    type="button"
                    data-testid={`menu-palette-${p.id}`}
                    aria-label={p.label}
                    title={p.label}
                    aria-pressed={selected}
                    onClick={() => setPalette(p.id)}
                    className={`h-9 w-9 mx-auto rounded-full inline-flex items-center justify-center transition-all cursor-pointer ${
                      selected
                        ? 'ring-2 ring-[var(--md-primary)] ring-offset-2 ring-offset-[var(--md-surface-lowest)] scale-105'
                        : 'hover:scale-105'
                    }`}
                  >
                    <SplitSwatch palette={p} size={30} selected={selected} />
                  </button>
                );
              })}
            </div>
          </div>

          <div className="my-1.5 border-t m3-divider" />

          <button
            type="button"
            role="menuitem"
            onClick={() => {
              setOpen(false);
              onSignOut();
            }}
            className="w-full min-h-[42px] px-3.5 rounded-[14px] flex items-center gap-3 text-left text-[13px] font-semibold text-[var(--md-error)] hover:bg-[var(--md-error-container)]/70 hover:text-[var(--md-on-error-container)] transition-colors cursor-pointer"
          >
            <LogOut className="h-4 w-4" />
            Sign Out
          </button>
        </div>
      )}
    </div>
  );
}
