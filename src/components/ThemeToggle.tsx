import { Check } from 'lucide-react';
import { type PaletteMeta } from '../lib/theme';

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
