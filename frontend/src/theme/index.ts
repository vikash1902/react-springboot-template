import { createTheme, alpha, type Theme } from '@mui/material/styles'
import type { AppearanceState } from '@/store/appearance'
import { FONT_OPTIONS, FONT_SIZE_SCALE, getAccentPreset } from '@/store/appearance'

export function buildTheme(
  settings: Pick<AppearanceState,
    'mode' | 'accentPreset' | 'fontFamily' | 'fontSize' | 'borderRadius' | 'compactMode'>
): Theme {
  const { mode, accentPreset, fontFamily, fontSize, borderRadius, compactMode } = settings
  const isDark    = mode === 'dark'
  const preset    = getAccentPreset(accentPreset)
  // const accent    = isDark ? preset.dark  : preset.light
  const accentBg  = preset.value
  const scale     = FONT_SIZE_SCALE[fontSize]
  const fontStack = FONT_OPTIONS[fontFamily].stack
  const radMul    = borderRadius === 'sharp' ? 0.4 : borderRadius === 'pill' ? 1.8 : 1
  const rad       = (n: number) => Math.round(n * radMul)
  const density   = compactMode ? 0.75 : 1

  const bg = {
    default:  isDark ? '#07080f' : '#f1f3f7',
    paper:    isDark ? '#0d0f1c' : '#ffffff',
  }
  const text = {
    primary:   isDark ? '#e2e8f0' : '#0f172a',
    secondary: isDark ? '#94a3b8' : '#475569',
    disabled:  isDark ? '#334155' : '#94a3b8',
  }
  const borderColor  = isDark ? 'rgba(255,255,255,0.07)' : 'rgba(0,0,0,0.09)'

  return createTheme({
    palette: {
      mode,
      primary:    { main: accentBg, light: preset.dark, dark: preset.light, contrastText: '#ffffff' },
      secondary:  { main: isDark ? '#22d3ee' : '#0891b2', contrastText: '#ffffff' },
      error:      { main: isDark ? '#f87171' : '#dc2626' },
      warning:    { main: isDark ? '#fbbf24' : '#d97706' },
      info:       { main: isDark ? '#60a5fa' : '#2563eb' },
      success:    { main: isDark ? '#34d399' : '#059669' },
      background: { default: bg.default, paper: bg.paper },
      text:       { primary: text.primary, secondary: text.secondary, disabled: text.disabled },
      divider:    borderColor,
      action: {
        hover:    alpha(accentBg, isDark ? 0.08 : 0.06),
        selected: alpha(accentBg, isDark ? 0.16 : 0.1),
        focus:    alpha(accentBg, isDark ? 0.12 : 0.08),
      },
    },

    typography: {
      fontFamily: fontStack,
      fontSize:   14 * scale,
      h1: { fontFamily: fontStack, fontWeight: 800, fontSize: `${2.25 * scale}rem`, letterSpacing: '-0.04em', lineHeight: 1.15 },
      h2: { fontFamily: fontStack, fontWeight: 700, fontSize: `${1.875 * scale}rem`, letterSpacing: '-0.03em' },
      h3: { fontFamily: fontStack, fontWeight: 700, fontSize: `${1.5 * scale}rem`, letterSpacing: '-0.025em' },
      h4: { fontFamily: fontStack, fontWeight: 700, fontSize: `${1.25 * scale}rem`, letterSpacing: '-0.02em' },
      h5: { fontFamily: fontStack, fontWeight: 600, fontSize: `${1.125 * scale}rem` },
      h6: { fontFamily: fontStack, fontWeight: 600, fontSize: `${1 * scale}rem` },
      body1:   { fontSize: `${0.9375 * scale}rem`, lineHeight: 1.65 },
      body2:   { fontSize: `${0.875 * scale}rem`, lineHeight: 1.65 },
      caption: { fontSize: `${0.75 * scale}rem`, letterSpacing: '0.01em' },
      overline:{ fontSize: `${0.6875 * scale}rem`, fontWeight: 700, letterSpacing: '0.1em', textTransform: 'uppercase' },
      button:  { fontWeight: 600, letterSpacing: '0.01em', textTransform: 'none', fontSize: `${0.875 * scale}rem` },
    },

    shape: { borderRadius: rad(12) },

    components: {
      MuiCssBaseline: {
        styleOverrides: {
          '*,*::before,*::after': { boxSizing: 'border-box' },
          '::selection': { background: alpha(accentBg, isDark ? 0.35 : 0.2) },
          '::-webkit-scrollbar': { width: '5px', height: '5px' },
          '::-webkit-scrollbar-track': { background: 'transparent' },
          '::-webkit-scrollbar-thumb': { background: alpha(accentBg, 0.3), borderRadius: '3px' },
          '::-webkit-scrollbar-thumb:hover': { background: alpha(accentBg, 0.5) },
        },
      },

      MuiButton: {
        defaultProps: { disableElevation: true },
        styleOverrides: {
          root: {
            borderRadius: rad(10),
            padding: `${7 * density}px ${18 * density}px`,
            transition: 'all 0.18s ease',
            '&:active': { transform: 'scale(0.97)' },
          },
          contained: {
            background: `linear-gradient(135deg, ${alpha(accentBg, 0.9)} 0%, ${accentBg} 100%)`,
            boxShadow: `0 2px 12px ${alpha(accentBg, 0.35)}`,
            '&:hover': { boxShadow: `0 4px 20px ${alpha(accentBg, 0.45)}` },
          },
          outlined: {
            borderColor,
            '&:hover': { borderColor: alpha(accentBg, 0.6), background: alpha(accentBg, 0.05) },
          },
        },
      },

      MuiPaper: {
        defaultProps: { elevation: 0 },
        styleOverrides: {
          root: {
            backgroundImage: 'none',
            border: `1px solid ${borderColor}`,
            borderRadius: rad(14),
          },
        },
      },

      MuiCard: {
        defaultProps: { elevation: 0 },
        styleOverrides: {
          root: {
            border: `1px solid ${borderColor}`,
            borderRadius: rad(14),
          },
        },
      },

      MuiTextField: {
        defaultProps: { variant: 'outlined', size: 'small' },
        styleOverrides: {
          root: {
            '& .MuiOutlinedInput-root': {
              borderRadius: rad(10),
              '& fieldset': { borderColor },
              '&:hover fieldset': { borderColor: alpha(accentBg, 0.4) },
              '&.Mui-focused fieldset': { borderColor: accentBg, borderWidth: 1.5 },
            },
          },
        },
      },

      MuiSelect: {
        styleOverrides: {
          outlined: { borderRadius: rad(10) },
        },
      },

      MuiChip: {
        styleOverrides: {
          root: {
            borderRadius: rad(8),
            fontWeight: 600,
            fontSize: '0.75rem',
          },
        },
      },

      MuiTooltip: {
        defaultProps: { arrow: true },
        styleOverrides: {
          tooltip: {
            fontSize: '0.75rem',
            borderRadius: rad(8),
            background: isDark ? '#1e2235' : '#1e293b',
          },
          arrow: { color: isDark ? '#1e2235' : '#1e293b' },
        },
      },

      MuiDialog: {
        styleOverrides: {
          paper: {
            borderRadius: rad(18),
            border: `1px solid ${borderColor}`,
            background: bg.paper,
            backgroundImage: 'none',
          },
        },
      },

      MuiMenu: {
        styleOverrides: {
          paper: {
            borderRadius: rad(12),
            border: `1px solid ${borderColor}`,
            background: isDark ? '#0d0f1c' : '#fff',
            backgroundImage: 'none',
            boxShadow: isDark
              ? '0 8px 32px rgba(0,0,0,0.6)'
              : '0 8px 32px rgba(0,0,0,0.12)',
            minWidth: 180,
          },
        },
      },

      MuiMenuItem: {
        styleOverrides: {
          root: {
            borderRadius: rad(8),
            mx: 0.5,
            fontSize: '0.875rem',
            gap: 10,
            '&:hover': { background: alpha(accentBg, 0.06) },
            '&.Mui-selected': {
              background: alpha(accentBg, 0.12),
              '&:hover': { background: alpha(accentBg, 0.16) },
            },
          },
        },
      },

      MuiDivider: {
        styleOverrides: {
          root: { borderColor },
        },
      },

      MuiTabs: {
        styleOverrides: {
          indicator: {
            height: 2,
            borderRadius: 2,
            background: `linear-gradient(90deg, ${accentBg}, ${alpha(accentBg, 0.6)})`,
          },
        },
      },

      MuiTab: {
        styleOverrides: {
          root: {
            fontWeight: 600,
            fontSize: '0.875rem',
            textTransform: 'none',
            letterSpacing: 0,
            minHeight: 42,
            '&.Mui-selected': { color: accentBg },
          },
        },
      },

      MuiListItemButton: {
        styleOverrides: {
          root: {
            borderRadius: rad(10),
            transition: 'all 0.15s ease',
          },
        },
      },

      MuiSwitch: {
        styleOverrides: {
          switchBase: {
            '&.Mui-checked': {
              color: accentBg,
              '& + .MuiSwitch-track': { backgroundColor: accentBg },
            },
          },
        },
      },

      MuiLinearProgress: {
        styleOverrides: {
          bar: { background: `linear-gradient(90deg, ${accentBg}, ${alpha(accentBg, 0.7)})` },
        },
      },

      MuiAlert: {
        styleOverrides: {
          root: { borderRadius: rad(10) },
        },
      },

      MuiBadge: {
        styleOverrides: {
          badge: { fontSize: '0.625rem', height: 16, minWidth: 16 },
        },
      },
    },
  })
}
