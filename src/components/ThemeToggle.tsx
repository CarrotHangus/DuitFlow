import { useEffect, useRef, useState } from 'react';
import { Check, Moon, Sun } from 'lucide-react';
import { PIXEL_PALETTES, useTheme, type PaletteMeta } from '../lib/theme';

export function SplitSwatch({
  palette,
  size = 20,
  selected = false,
}: {
  palette: PaletteMeta;
  size?: number;
  selected?: boolean;
}) {
  return (
    <span
      className="relative inline-flex items-center justify-center rounded-full overflow-hidden shrink-0"
      style={{ width: size, height: size }}
      aria-hidden="true"
    >
      <svg viewBox="0 0 36 36" width={size} height={size} className="block">
        {/* Top half: Primary */}
        <path d="M 0 18 A 18 18 0 0 1 36 18 Z" fill={palette.preview.primary} />
        {/* Bottom-left quarter: Secondary */}
        <path d="M 18 18 L 0 18 A 18 18 0 0 0 18 36 Z" fill={palette.preview.secondary} />
        {/* Bottom-right quarter: Tertiary */}
        <path d="M 18 18 L 18 36 A 18 18 0 0 0 36 18 Z" fill={palette.preview.tertiary} />
      </svg>
      {selected && (
        <span className="absolute inset-0 flex items-center justify-center bg-black/25">
          <Check className="h-4 w-4 text-white drop-shadow" strokeWidth={3} />
        </span>
      )}
    </span>
  );
}

export function ThemeToggle({ compact = false }: { compact?: boolean }) {
  const { theme, palette, toggleTheme, setTheme, setPalette } = useTheme();
  const [open, setOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  const isDark = theme === 'dark';
  const activePalette =
    PIXEL_PALETTES.find((p) => p.id === palette) ?? PIXEL_PALETTES[0];

  useEffect(() => {
    if (!open) return;
    function onPointerDown(e: MouseEvent) {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    }
    function onKeyDown(e: KeyboardEvent) {
      if (e.key === 'Escape') setOpen(false);
    }
    document.addEventListener('mousedown', onPointerDown);
    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('mousedown', onPointerDown);
      document.removeEventListener('keydown', onKeyDown);
    };
  }, [open]);

  return (
    <div ref={containerRef} className="relative flex items-center gap-1.5 shrink-0">
      {/* Pixel-style dynamic theme color picker trigger */}
      <button
        type="button"
        data-testid="palette-picker-btn"
        aria-haspopup="dialog"
        aria-expanded={open}
        aria-label={`Change theme color (current: ${activePalette.label})`}
        title={`Theme color: ${activePalette.label}`}
        onClick={() => setOpen((prev) => !prev)}
        className="m3-icon-btn h-[36px] w-[36px] inline-flex items-center justify-center cursor-pointer border border-[var(--md-outline-variant)]/60"
      >
        <SplitSwatch palette={activePalette} size={20} />
      </button>

      {/* Quick Light / Dark mode toggle */}
      <button
        type="button"
        data-testid="theme-toggle"
        aria-label={isDark ? 'Switch to light mode' : 'Switch to dark mode'}
        title={isDark ? 'Light mode' : 'Dark mode'}
        onClick={toggleTheme}
        className={`m3-icon-btn inline-flex items-center justify-center border border-[var(--md-outline-variant)]/60 whitespace-nowrap cursor-pointer ${
          compact ? 'h-[36px] w-[36px]' : 'h-[36px] w-[36px] xl:w-auto xl:px-3 xl:gap-1.5'
        }`}
      >
        {isDark ? (
          <Sun className="h-[17px] w-[17px] text-[var(--md-tertiary)] shrink-0" strokeWidth={2.2} />
        ) : (
          <Moon className="h-[17px] w-[17px] text-[var(--md-primary)] shrink-0" strokeWidth={2.2} />
        )}
        {!compact && (
          <span className="hidden xl:inline text-xs font-semibold text-[var(--md-on-surface)]">
            {isDark ? 'Light' : 'Dark'}
          </span>
        )}
      </button>

      {/* Pixel-style Wallpaper & Style color picker popover */}
      {open && (
        <div
          role="dialog"
          aria-label="Theme color picker"
          data-testid="palette-picker-dialog"
          className="m3-menu absolute right-0 top-[calc(100%+10px)] z-50 w-[264px] p-4"
        >
          <div className="flex items-center justify-between mb-3">
            <span className="text-sm font-bold text-[var(--md-on-surface)]">Theme & Color</span>
            <span className="text-[11px] font-medium text-[var(--md-on-surface-variant)]">
              {activePalette.label}
            </span>
          </div>

          {/* Connected Light / Dark segmented switch */}
          <div className="flex items-center gap-1 p-1 rounded-full bg-[var(--md-surface-high)] mb-4">
            <button
              type="button"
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

          {/* 3x2 grid of Pixel-style split-tone swatches */}
          <p className="text-[11px] font-semibold text-[var(--md-on-surface-variant)] mb-2.5">
            Accent palette
          </p>
          <div className="grid grid-cols-3 gap-2.5">
            {PIXEL_PALETTES.map((p) => {
              const selected = p.id === palette;
              return (
                <button
                  key={p.id}
                  type="button"
                  data-testid={`palette-swatch-${p.id}`}
                  aria-label={p.label}
                  aria-pressed={selected}
                  onClick={() => setPalette(p.id)}
                  className={`flex flex-col items-center gap-1.5 rounded-[18px] py-2.5 px-1 transition-all cursor-pointer ${
                    selected
                      ? 'bg-[var(--md-primary-container)] ring-2 ring-[var(--md-primary)]'
                      : 'bg-[var(--md-surface-low)] hover:bg-[var(--md-surface-high)]'
                  }`}
                >
                  <SplitSwatch palette={p} size={36} selected={selected} />
                  <span
                    className={`text-[10px] font-semibold whitespace-nowrap ${
                      selected
                        ? 'text-[var(--md-on-primary-container)]'
                        : 'text-[var(--md-on-surface-variant)]'
                    }`}
                  >
                    {p.label.split(' ')[1] || p.label}
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
