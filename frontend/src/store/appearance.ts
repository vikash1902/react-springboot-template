import { create } from 'zustand';
import { persist } from 'zustand/middleware';

export type ColorMode   = 'dark' | 'light';
export type FontSize    = 'sm' | 'md' | 'lg';
export type FontFamily  = 'syne_dm' | 'inter' | 'nunito' | 'jetbrains' | 'plus_jakarta' | 'geist';

export interface AccentPreset {
  name:  string;
  value: string;
  dark:  string;   // shade for dark mode
  light: string;   // shade for light mode
}

export const ACCENT_PRESETS: AccentPreset[] = [
  { name: 'Violet',  value: '#7c3aed', dark: '#a78bfa', light: '#6d28d9' },
  { name: 'Indigo',  value: '#4f46e5', dark: '#818cf8', light: '#4338ca' },
  { name: 'Blue',    value: '#2563eb', dark: '#60a5fa', light: '#1d4ed8' },
  { name: 'Cyan',    value: '#0891b2', dark: '#22d3ee', light: '#0e7490' },
  { name: 'Teal',    value: '#0d9488', dark: '#2dd4bf', light: '#0f766e' },
  { name: 'Green',   value: '#16a34a', dark: '#4ade80', light: '#15803d' },
  { name: 'Rose',    value: '#e11d48', dark: '#fb7185', light: '#be123c' },
  { name: 'Orange',  value: '#ea580c', dark: '#fb923c', light: '#c2410c' },
  { name: 'Amber',   value: '#d97706', dark: '#fbbf24', light: '#b45309' },
  { name: 'Pink',    value: '#db2777', dark: '#f472b6', light: '#be185d' },
];

export const FONT_OPTIONS: Record<FontFamily, { label: string; stack: string; google?: string }> = {
  syne_dm:      { label: 'Syne / DM Sans',    stack: '"Syne", "DM Sans", sans-serif',        google: 'Syne:wght@400;600;700;800&family=DM+Sans:wght@300;400;500;600;700' },
  inter:        { label: 'Inter',              stack: '"Inter", sans-serif',                  google: 'Inter:wght@300;400;500;600;700;800' },
  nunito:       { label: 'Nunito',             stack: '"Nunito", sans-serif',                  google: 'Nunito:wght@300;400;500;600;700;800' },
  plus_jakarta: { label: 'Plus Jakarta Sans',  stack: '"Plus Jakarta Sans", sans-serif',       google: 'Plus+Jakarta+Sans:wght@300;400;500;600;700;800' },
  jetbrains:    { label: 'JetBrains Mono',     stack: '"JetBrains Mono", monospace',           google: 'JetBrains+Mono:wght@400;500;600;700' },
  geist:        { label: 'Geist',              stack: '"Geist", "Inter", sans-serif',          google: 'Geist:wght@300;400;500;600;700;800' },
};

export const FONT_SIZE_SCALE: Record<FontSize, number> = { sm: 0.875, md: 1, lg: 1.125 };

export interface AppearanceState {
  mode:             ColorMode;
  accentPreset:     string;      // AccentPreset.name
  fontFamily:       FontFamily;
  fontSize:         FontSize;
  sidebarCollapsed: boolean;
  sidebarWidth:     number;      // px when expanded
  compactMode:      boolean;     // reduce padding/spacing
  borderRadius:     'sharp' | 'rounded' | 'pill';
  animations:       boolean;

  // Actions
  setMode:             (m: ColorMode)   => void;
  setAccent:           (name: string)   => void;
  setFontFamily:       (f: FontFamily)  => void;
  setFontSize:         (s: FontSize)    => void;
  setSidebarCollapsed: (c: boolean)     => void;
  setSidebarWidth:     (w: number)      => void;
  setCompactMode:      (c: boolean)     => void;
  setBorderRadius:     (r: 'sharp' | 'rounded' | 'pill') => void;
  setAnimations:       (a: boolean)     => void;
  toggleMode:          ()               => void;
  toggleSidebar:       ()               => void;
  resetAppearance:     ()               => void;
}

const DEFAULTS = {
  mode:             'light'   as ColorMode,
  accentPreset:     'Blue',
  fontFamily:       'nunito'  as FontFamily,
  fontSize:         'md'      as FontSize,
  sidebarCollapsed: false,
  sidebarWidth:     240,
  compactMode:      false,
  borderRadius:     'rounded' as const,
  animations:       true,
};

export const useAppearance = create<AppearanceState>()(
  persist(
    (set) => ({
      ...DEFAULTS,

      setMode:             (mode)    => set({ mode }),
      setAccent:           (name)    => set({ accentPreset: name }),
      setFontFamily:       (family)  => set({ fontFamily: family }),
      setFontSize:         (size)    => set({ fontSize: size }),
      setSidebarCollapsed: (c)       => set({ sidebarCollapsed: c }),
      setSidebarWidth:     (w)       => set({ sidebarWidth: w }),
      setCompactMode:      (c)       => set({ compactMode: c }),
      setBorderRadius:     (r)       => set({ borderRadius: r }),
      setAnimations:       (a)       => set({ animations: a }),
      toggleMode:          ()        => set(s => ({ mode: s.mode === 'dark' ? 'light' : 'dark' })),
      toggleSidebar:       ()        => set(s => ({ sidebarCollapsed: !s.sidebarCollapsed })),
      resetAppearance:     ()        => set(DEFAULTS),
    }),
    { name: 'suswagatam-appearance' }
  )
);

export function getAccentPreset(name: string): AccentPreset {
  return ACCENT_PRESETS.find(p => p.name === name) ?? ACCENT_PRESETS[0];
}
