import {
  Box, Drawer, Typography, IconButton, Divider,
  Switch, ToggleButtonGroup, ToggleButton, alpha,
  Button, Select, MenuItem, FormControl,
  OutlinedInput,
} from '@mui/material'
import {
  Close, DarkMode, LightMode, ReplayOutlined,
  RoundedCornerOutlined, SquareOutlined,
} from '@mui/icons-material'

import {
  useAppearance, ACCENT_PRESETS, FONT_OPTIONS,
  type FontFamily, type FontSize,
} from '@/store/appearance'
import { useTheme } from '@mui/material/styles'

interface AppearancePanelProps {
  open:    boolean
  onClose: () => void
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <Box sx={{ mb: 3 }}>
      <Typography sx={{
        fontSize: '0.6875rem', fontWeight: 700, letterSpacing: '0.1em',
        textTransform: 'uppercase', color: 'text.disabled', mb: 1.5,
      }}>
        {title}
      </Typography>
      {children}
    </Box>
  )
}

export function AppearancePanel({ open, onClose }: AppearancePanelProps) {
  const theme   = useTheme()
  const isDark  = theme.palette.mode === 'dark'
  const {
    mode, toggleMode,
    accentPreset, setAccent,
    fontFamily, setFontFamily,
    fontSize, setFontSize,
    borderRadius, setBorderRadius,
    animations, setAnimations,
    compactMode, setCompactMode,
    resetAppearance,
  } = useAppearance()

  return (
    <Drawer
      anchor="right"
      open={open}
      onClose={onClose}
      slotProps={{
        paper: {
          sx: {
            width: 320,
            background: isDark ? '#0d0f1c' : '#fff',
            border: 'none',
            borderLeft: `1px solid ${isDark ? 'rgba(255,255,255,0.07)' : 'rgba(0,0,0,0.09)'}`,
          },
        },
      }}
    >
      <Box sx={{ p: 2.5 }}>
        {/* Header */}
        <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', mb: 3 }}>
          <Typography sx={{ fontWeight: 800, fontSize: '1rem', color: 'text.primary' }}>
            Appearance
          </Typography>
          <Box sx={{ display: 'flex', gap: 0.75 }}>
            <Button
              size="small"
              variant="text"
              startIcon={<ReplayOutlined sx={{ fontSize: 14 }} />}
              onClick={resetAppearance}
              sx={{ color: 'text.disabled', fontSize: '0.75rem' }}
            >
              Reset
            </Button>
            <IconButton size="small" onClick={onClose} sx={{ color: 'text.secondary' }}>
              <Close sx={{ fontSize: 18 }} />
            </IconButton>
          </Box>
        </Box>

        {/* Theme mode */}
        <Section title="Color Mode">
          <Box sx={{ display: 'flex', gap: 1 }}>
            {(['light', 'dark'] as const).map(m => (
              <Box
                key={m}
                onClick={() => mode !== m && toggleMode()}
                sx={{
                  flex: 1, p: 1.5, borderRadius: '10px', cursor: 'pointer', textAlign: 'center',
                  border: `1.5px solid ${mode === m ? theme.palette.primary.main : isDark ? 'rgba(255,255,255,0.08)' : 'rgba(0,0,0,0.1)'}`,
                  background: mode === m ? alpha(theme.palette.primary.main, 0.1) : 'transparent',
                  transition: 'all 0.15s',
                  '&:hover': { border: `1.5px solid ${alpha(theme.palette.primary.main, 0.5)}` },
                }}
              >
                <Box sx={{ display: 'flex', justifyContent: 'center', mb: 0.5 }}>
                  {m === 'dark' ? <DarkMode sx={{ fontSize: 20, color: mode === m ? theme.palette.primary.main : 'text.secondary' }} /> : <LightMode sx={{ fontSize: 20, color: mode === m ? theme.palette.primary.main : 'text.secondary' }} />}
                </Box>
                <Typography sx={{ fontSize: '0.75rem', fontWeight: 600, color: mode === m ? theme.palette.primary.main : 'text.secondary', textTransform: 'capitalize' }}>
                  {m}
                </Typography>
              </Box>
            ))}
          </Box>
        </Section>

        <Divider sx={{ mb: 3 }} />

        {/* Accent colors */}
        <Section title="Accent Color">
          <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 1 }}>
            {ACCENT_PRESETS.map(preset => {
              const isSelected = accentPreset === preset.name
              return (
                <Box
                  key={preset.name}
                  onClick={() => setAccent(preset.name)}
                  title={preset.name}
                  sx={{
                    width: 28, height: 28, borderRadius: '50%', cursor: 'pointer',
                    background: preset.value,
                    border: `2.5px solid ${isSelected ? '#fff' : 'transparent'}`,
                    outline: isSelected ? `2.5px solid ${preset.value}` : 'none',
                    outlineOffset: 2,
                    transition: 'all 0.15s',
                    boxShadow: `0 2px 8px ${alpha(preset.value, 0.4)}`,
                    '&:hover': { transform: 'scale(1.15)' },
                  }}
                />
              )
            })}
          </Box>
        </Section>

        <Divider sx={{ mb: 3 }} />

        {/* Font */}
        <Section title="Font Family">
          <FormControl size="small" fullWidth>
            <Select
              value={fontFamily}
              onChange={e => setFontFamily(e.target.value as FontFamily)}
              input={<OutlinedInput />}
            >
              {(Object.entries(FONT_OPTIONS) as [FontFamily, { label: string }][]).map(([key, opt]) => (
                <MenuItem key={key} value={key}>{opt.label}</MenuItem>
              ))}
            </Select>
          </FormControl>
        </Section>

        {/* Font size */}
        <Section title="Font Size">
          <ToggleButtonGroup
            value={fontSize}
            exclusive
            onChange={(_, v) => v && setFontSize(v as FontSize)}
            fullWidth
            size="small"
          >
            {([['sm', 'Small'], ['md', 'Default'], ['lg', 'Large']] as const).map(([v, label]) => (
              <ToggleButton key={v} value={v} sx={{ fontWeight: 600, fontSize: '0.8125rem', textTransform: 'none' }}>
                {label}
              </ToggleButton>
            ))}
          </ToggleButtonGroup>
        </Section>

        <Divider sx={{ mb: 3 }} />

        {/* Border radius */}
        <Section title="Corner Style">
          <ToggleButtonGroup
            value={borderRadius}
            exclusive
            onChange={(_, v) => v && setBorderRadius(v)}
            fullWidth
            size="small"
          >
            <ToggleButton value="sharp" sx={{ gap: 0.75, fontWeight: 600, fontSize: '0.75rem', textTransform: 'none' }}>
              <SquareOutlined sx={{ fontSize: 16 }} /> Sharp
            </ToggleButton>
            <ToggleButton value="rounded" sx={{ gap: 0.75, fontWeight: 600, fontSize: '0.75rem', textTransform: 'none' }}>
              <RoundedCornerOutlined sx={{ fontSize: 16 }} /> Rounded
            </ToggleButton>
            <ToggleButton value="pill" sx={{ gap: 0.75, fontWeight: 600, fontSize: '0.75rem', textTransform: 'none' }}>
              Pill
            </ToggleButton>
          </ToggleButtonGroup>
        </Section>

        <Divider sx={{ mb: 3 }} />

        {/* Toggles */}
        <Section title="Preferences">
          {[
            { label: 'Animations', description: 'Page transitions & motion', value: animations, onChange: setAnimations },
            { label: 'Compact Mode', description: 'Denser layout & spacing', value: compactMode, onChange: setCompactMode },
          ].map(item => (
            <Box key={item.label} sx={{
              display: 'flex', justifyContent: 'space-between', alignItems: 'center',
              py: 1.25,
              borderBottom: `1px solid ${isDark ? 'rgba(255,255,255,0.05)' : 'rgba(0,0,0,0.05)'}`,
              '&:last-child': { borderBottom: 'none' },
            }}>
              <Box>
                <Typography sx={{ fontSize: '0.875rem', fontWeight: 500, color: 'text.primary' }}>{item.label}</Typography>
                <Typography sx={{ fontSize: '0.6875rem', color: 'text.disabled' }}>{item.description}</Typography>
              </Box>
              <Switch checked={item.value} onChange={e => item.onChange(e.target.checked)} size="small" />
            </Box>
          ))}
        </Section>
      </Box>
    </Drawer>
  )
}
