import React, { createContext, useContext, useEffect, useState } from 'react';

type ThemeMode = 'light' | 'dark';
type PaletteId = 'blue' | 'green' | 'violet' | 'coral' | 'teal' | 'amber';

export interface PaletteMeta {
  id: PaletteId;
  label: string;
  preview: {
    primary: string;
    secondary: string;
    tertiary: string;
  };
}

interface ChartColorTokens {
  primary: string;
  secondary: string;
  tertiary: string;
  commit: string;
  error: string;
  surfaceLowest: string;
  surfaceHigh: string;
  onSurface: string;
  onSurfaceVariant: string;
  outlineVariant: string;
}

export const PIXEL_PALETTES: PaletteMeta[] = [
  {
    id: 'blue',
    label: 'Pixel Blue',
    preview: { primary: '#1a65d8', secondary: '#c2e0ff', tertiary: '#c25e00' },
  },
  {
    id: 'green',
    label: 'Sage Mint',
    preview: { primary: '#146c43', secondary: '#b9f0d0', tertiary: '#b86600' },
  },
  {
    id: 'violet',
    label: 'Iris Violet',
    preview: { primary: '#6750a4', secondary: '#e9ddff', tertiary: '#a84569' },
  },
  {
    id: 'coral',
    label: 'Coral Rose',
    preview: { primary: '#b43b4e', secondary: '#ffd9dd', tertiary: '#2b6cb0' },
  },
  {
    id: 'teal',
    label: 'Ocean Teal',
    preview: { primary: '#006a6a', secondary: '#a4f1f0', tertiary: '#b05a00' },
  },
  {
    id: 'amber',
    label: 'Honey Gold',
    preview: { primary: '#8c5300', secondary: '#ffddb3', tertiary: '#25638f' },
  },
];

export const PALETTE_CHART_TOKENS: Record<PaletteId, Record<ThemeMode, ChartColorTokens>> = {
  blue: {
    light: {
      primary: '#1a65d8',
      secondary: '#006b5f',
      tertiary: '#b85800',
      commit: '#6b7689',
      error: '#ba1a1a',
      surfaceLowest: '#ffffff',
      surfaceHigh: '#dfe6f2',
      onSurface: '#181c22',
      onSurfaceVariant: '#444b57',
      outlineVariant: '#c4cbda',
    },
    dark: {
      primary: '#a3c9ff',
      secondary: '#76dacb',
      tertiary: '#ffb780',
      commit: '#7d889c',
      error: '#ffb4ab',
      surfaceLowest: '#0b0e13',
      surfaceHigh: '#272d38',
      onSurface: '#e3e7f0',
      onSurfaceVariant: '#b7c0d0',
      outlineVariant: '#3b4250',
    },
  },
  green: {
    light: {
      primary: '#146c43',
      secondary: '#1e6091',
      tertiary: '#b05c00',
      commit: '#67776c',
      error: '#ba1a1a',
      surfaceLowest: '#ffffff',
      surfaceHigh: '#dae6dd',
      onSurface: '#171d19',
      onSurfaceVariant: '#414b44',
      outlineVariant: '#bfc9c1',
    },
    dark: {
      primary: '#7edba8',
      secondary: '#8cc9f7',
      tertiary: '#ffc080',
      commit: '#7c8d81',
      error: '#ffb4ab',
      surfaceLowest: '#0a0f0c',
      surfaceHigh: '#26312a',
      onSurface: '#e0e8e2',
      onSurfaceVariant: '#b3c1b7',
      outlineVariant: '#3a473e',
    },
  },
  violet: {
    light: {
      primary: '#6750a4',
      secondary: '#156d67',
      tertiary: '#a63d63',
      commit: '#746c82',
      error: '#ba1a1a',
      surfaceLowest: '#ffffff',
      surfaceHigh: '#e5ddef',
      onSurface: '#1c1922',
      onSurfaceVariant: '#494454',
      outlineVariant: '#cbc4d6',
    },
    dark: {
      primary: '#d0bcff',
      secondary: '#76d8d0',
      tertiary: '#ffb0cb',
      commit: '#898196',
      error: '#ffb4ab',
      surfaceLowest: '#0e0c12',
      surfaceHigh: '#2d2736',
      onSurface: '#e8e1f0',
      onSurfaceVariant: '#c4bad0',
      outlineVariant: '#484152',
    },
  },
  coral: {
    light: {
      primary: '#b43b4e',
      secondary: '#1e6091',
      tertiary: '#8f5b00',
      commit: '#806e70',
      error: '#ba1a1a',
      surfaceLowest: '#ffffff',
      surfaceHigh: '#eedbdd',
      onSurface: '#22191a',
      onSurfaceVariant: '#524345',
      outlineVariant: '#d6c2c4',
    },
    dark: {
      primary: '#ffb2b8',
      secondary: '#8fc8f5',
      tertiary: '#f7c06f',
      commit: '#968184',
      error: '#ffb4ab',
      surfaceLowest: '#120c0d',
      surfaceHigh: '#33282a',
      onSurface: '#f0e1e3',
      onSurfaceVariant: '#ccb8bb',
      outlineVariant: '#514144',
    },
  },
  teal: {
    light: {
      primary: '#006a6a',
      secondary: '#395ca8',
      tertiary: '#b05a00',
      commit: '#657676',
      error: '#ba1a1a',
      surfaceLowest: '#ffffff',
      surfaceHigh: '#d6e6e6',
      onSurface: '#161d1d',
      onSurfaceVariant: '#3f4c4c',
      outlineVariant: '#bccbcb',
    },
    dark: {
      primary: '#6fd7d6',
      secondary: '#adc6ff',
      tertiary: '#ffb879',
      commit: '#7a8d8d',
      error: '#ffb4ab',
      surfaceLowest: '#090e0e',
      surfaceHigh: '#253131',
      onSurface: '#dee8e8',
      onSurfaceVariant: '#b0c2c2',
      outlineVariant: '#384848',
    },
  },
  amber: {
    light: {
      primary: '#8c5300',
      secondary: '#1e6091',
      tertiary: '#2e6b4f',
      commit: '#7e7262',
      error: '#ba1a1a',
      surfaceLowest: '#ffffff',
      surfaceHigh: '#e8ded0',
      onSurface: '#201b13',
      onSurfaceVariant: '#504637',
      outlineVariant: '#d5c5b0',
    },
    dark: {
      primary: '#ffc070',
      secondary: '#8fc8f5',
      tertiary: '#84d6ae',
      commit: '#968773',
      error: '#ffb4ab',
      surfaceLowest: '#110e09',
      surfaceHigh: '#322a20',
      onSurface: '#efe3d2',
      onSurfaceVariant: '#c9baa6',
      outlineVariant: '#4f4435',
    },
  },
};

const THEME_STORAGE_KEY = 'clearledger_theme';
const PALETTE_STORAGE_KEY = 'clearledger_palette';

interface ThemeContextValue {
  theme: ThemeMode;
  palette: PaletteId;
  toggleTheme: () => void;
  setTheme: (mode: ThemeMode) => void;
  setPalette: (id: PaletteId) => void;
}

const ThemeContext = createContext<ThemeContextValue>({
  theme: 'light',
  palette: 'blue',
  toggleTheme: () => {},
  setTheme: () => {},
  setPalette: () => {},
});

function readInitialTheme(): ThemeMode {
  if (typeof window === 'undefined') return 'light';
  try {
    const saved = window.localStorage.getItem(THEME_STORAGE_KEY);
    if (saved === 'dark' || saved === 'light') return saved;
  } catch {
    // ignore storage access issues
  }
  return document.documentElement.classList.contains('dark') ? 'dark' : 'light';
}

function readInitialPalette(): PaletteId {
  if (typeof window === 'undefined') return 'blue';
  try {
    const saved = window.localStorage.getItem(PALETTE_STORAGE_KEY) as PaletteId | null;
    if (saved && PIXEL_PALETTES.some((p) => p.id === saved)) return saved;
  } catch {
    // ignore storage access issues
  }
  const attr = document.documentElement.getAttribute('data-palette') as PaletteId | null;
  if (attr && PIXEL_PALETTES.some((p) => p.id === attr)) return attr;
  return 'blue';
}

const PALETTE_BG_COLORS: Record<PaletteId, Record<ThemeMode, string>> = {
  blue: { light: '#f3f6fc', dark: '#101319' },
  green: { light: '#f2f7f3', dark: '#0f1511' },
  violet: { light: '#f8f5fc', dark: '#141118' },
  coral: { light: '#fcf5f5', dark: '#181112' },
  teal: { light: '#f1f8f8', dark: '#0e1515' },
  amber: { light: '#fbf7f0', dark: '#17130d' },
};

function syncThemeColorMeta(mode: ThemeMode, id: PaletteId) {
  if (typeof document === 'undefined') return;
  const meta = document.querySelector('meta[name="theme-color"]');
  if (meta) {
    meta.setAttribute('content', PALETTE_BG_COLORS[id][mode]);
  }
}

function applyThemeToDom(mode: ThemeMode) {
  const root = document.documentElement;
  if (mode === 'dark') {
    root.classList.add('dark');
  } else {
    root.classList.remove('dark');
  }
  try {
    window.localStorage.setItem(THEME_STORAGE_KEY, mode);
  } catch {
    // ignore storage access issues
  }
}

function applyPaletteToDom(id: PaletteId) {
  document.documentElement.setAttribute('data-palette', id);
  try {
    window.localStorage.setItem(PALETTE_STORAGE_KEY, id);
  } catch {
    // ignore storage access issues
  }
}

export function ThemeProvider({ children }: { children: React.ReactNode }) {
  const [theme, setThemeState] = useState<ThemeMode>(readInitialTheme);
  const [palette, setPaletteState] = useState<PaletteId>(readInitialPalette);

  useEffect(() => {
    applyThemeToDom(theme);
    syncThemeColorMeta(theme, palette);
  }, [theme, palette]);

  useEffect(() => {
    applyPaletteToDom(palette);
  }, [palette]);

  const setTheme = (mode: ThemeMode) => {
    applyThemeToDom(mode);
    setThemeState(mode);
  };
  const toggleTheme = () => {
    setThemeState((prev) => {
      const next = prev === 'dark' ? 'light' : 'dark';
      applyThemeToDom(next);
      return next;
    });
  };
  const setPalette = (id: PaletteId) => {
    applyPaletteToDom(id);
    setPaletteState(id);
  };

  return (
    <ThemeContext.Provider value={{ theme, palette, toggleTheme, setTheme, setPalette }}>
      {children}
    </ThemeContext.Provider>
  );
}

export function useTheme() {
  return useContext(ThemeContext);
}
