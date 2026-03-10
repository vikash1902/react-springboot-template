import Grid from '@mui/material/Grid'
import {
  Box, Typography, Switch, Button, Alert,
  alpha,
} from '@mui/material'
import {
  PaletteOutlined, SecurityOutlined, InfoOutlined,
  OpenInNewOutlined,
} from '@mui/icons-material'
import { motion } from 'framer-motion'
import { useTheme } from '@mui/material/styles'
import { useRbac } from '@/store/rbac'
import { useAppearance } from '@/store/appearance'
import { AppearancePanel } from '@/components/settings/AppearancePanel'
import { useState } from 'react'

function SettingCard({ title, icon, children, delay = 0 }: {
  title: string; icon: React.ReactNode; children: React.ReactNode; delay?: number
}) {
  const theme  = useTheme()
  const isDark = theme.palette.mode === 'dark'
  return (
    <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.3, delay }}>
      <Box sx={{
        p: 2.5,
        background: isDark ? 'rgba(13,15,28,0.8)' : theme.palette.background.paper,
        border: `1px solid ${isDark ? 'rgba(255,255,255,0.07)' : 'rgba(0,0,0,0.08)'}`,
        borderRadius: '14px',
        backdropFilter: isDark ? 'blur(12px)' : 'none',
      }}>
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 2 }}>
          <Box sx={{ color: theme.palette.primary.light }}>{icon}</Box>
          <Typography sx={{ fontWeight: 700, fontSize: '0.9375rem', color: 'text.primary' }}>{title}</Typography>
        </Box>
        {children}
      </Box>
    </motion.div>
  )
}

function SettingRow({ label, description, control }: {
  label: string; description?: string; control: React.ReactNode
}) {
  return (
    <Box sx={{
      display: 'flex', alignItems: 'center', justifyContent: 'space-between',
      py: 1.5,
      borderBottom: '1px solid',
      borderColor: 'divider',
      '&:last-child': { borderBottom: 'none', pb: 0 },
    }}>
      <Box>
        <Typography sx={{ fontSize: '0.875rem', color: 'text.primary', fontWeight: 500 }}>{label}</Typography>
        {description && (
          <Typography sx={{ fontSize: '0.75rem', color: 'text.disabled', mt: 0.25 }}>{description}</Typography>
        )}
      </Box>
      {control}
    </Box>
  )
}

export default function SettingsPage() {
  const theme   = useTheme()
  const isDark  = theme.palette.mode === 'dark'
  const accent  = theme.palette.primary.main
  const { isAdmin } = useRbac()
  const { animations, setAnimations, compactMode, setCompactMode } = useAppearance()
  // const { enqueueSnackbar } = useSnackbar()
  const [panelOpen, setPanelOpen] = useState(false)

  const appVersion = '2.0.0'
  const apiVersion = 'v2.0.0'

  return (
    <Box>
      <Grid container spacing={2.5}>
        {/* Appearance */}
        <Grid size={{ xs: 12, md: 6 }}>
          <SettingCard title="Appearance" icon={<PaletteOutlined />} delay={0}>
            <SettingRow
              label="Animations"
              description="Page transitions and motion effects"
              control={
                <Switch
                  checked={animations}
                  onChange={e => setAnimations(e.target.checked)}
                  size="small"
                />
              }
            />
            <SettingRow
              label="Compact Mode"
              description="Reduced padding for denser layouts"
              control={
                <Switch
                  checked={compactMode}
                  onChange={e => setCompactMode(e.target.checked)}
                  size="small"
                />
              }
            />
            <Box sx={{ pt: 2 }}>
              <Button
                variant="outlined"
                startIcon={<PaletteOutlined />}
                onClick={() => setPanelOpen(true)}
                fullWidth
              >
                Open Appearance Settings
              </Button>
            </Box>
          </SettingCard>
        </Grid>

        {/* Security */}
        <Grid size={{ xs: 12, md: 6 }}>
          <SettingCard title="Security" icon={<SecurityOutlined />} delay={0.05}>
            {isAdmin() ? (
              <>
                <SettingRow
                  label="Session Timeout"
                  description="Auto-logout after 7 days of inactivity"
                  control={
                    <Typography sx={{ fontSize: '0.8125rem', color: 'text.secondary', fontWeight: 600 }}>7 days</Typography>
                  }
                />
                <SettingRow
                  label="Max Failed Attempts"
                  description="Account locks after 5 failed logins"
                  control={
                    <Typography sx={{ fontSize: '0.8125rem', color: 'text.secondary', fontWeight: 600 }}>5</Typography>
                  }
                />
                <SettingRow
                  label="Lockout Duration"
                  description="Account locked for 30 minutes after max attempts"
                  control={
                    <Typography sx={{ fontSize: '0.8125rem', color: 'text.secondary', fontWeight: 600 }}>30 min</Typography>
                  }
                />
                <SettingRow
                  label="Password Reset Expiry"
                  description="Password reset links expire after"
                  control={
                    <Typography sx={{ fontSize: '0.8125rem', color: 'text.secondary', fontWeight: 600 }}>15 min</Typography>
                  }
                />
                <Alert severity="info" sx={{ mt: 2, fontSize: '0.8125rem' }}>
                  Security settings are configured via environment variables and application config.
                </Alert>
              </>
            ) : (
              <Alert severity="info">Security configuration requires Admin role.</Alert>
            )}
          </SettingCard>
        </Grid>

        {/* About */}
        <Grid size={{ xs: 12 }}>
          <SettingCard title="About" icon={<InfoOutlined />} delay={0.1}>
            <Grid container spacing={2}>
              {[
                { label: 'Application', value: `SuSwagatam v${appVersion}` },
                { label: 'API Version', value: apiVersion },
                { label: 'Frontend Stack', value: 'React 19 · MUI 7 · Vite 6' },
                { label: 'Backend Stack', value: 'Spring Boot 3.2 · Java 21 · PostgreSQL 16' },
              ].map(item => (
                <Grid key={item.label} size={{ xs: 12, sm: 6, md: 3 }}>
                  <Box sx={{
                    p: 2, borderRadius: '10px',
                    background: isDark ? alpha(accent, 0.05) : alpha(accent, 0.03),
                    border: `1px solid ${alpha(accent, 0.1)}`,
                  }}>
                    <Typography sx={{ fontSize: '0.6875rem', fontWeight: 700, color: 'text.disabled', textTransform: 'uppercase', letterSpacing: '0.08em', mb: 0.5 }}>
                      {item.label}
                    </Typography>
                    <Typography sx={{ fontSize: '0.875rem', fontWeight: 600, color: 'text.primary' }}>
                      {item.value}
                    </Typography>
                  </Box>
                </Grid>
              ))}
            </Grid>

            <Box sx={{ display: 'flex', gap: 1.5, mt: 2.5, flexWrap: 'wrap' }}>
              <Button
                variant="outlined"
                size="small"
                startIcon={<OpenInNewOutlined sx={{ fontSize: 14 }} />}
                href="/api/swagger-ui.html"
                target="_blank"
              >
                API Docs
              </Button>
              <Button
                variant="outlined"
                size="small"
                startIcon={<OpenInNewOutlined sx={{ fontSize: 14 }} />}
                href="/api/actuator/health"
                target="_blank"
              >
                Health Check
              </Button>
            </Box>
          </SettingCard>
        </Grid>
      </Grid>

      <AppearancePanel open={panelOpen} onClose={() => setPanelOpen(false)} />
    </Box>
  )
}
