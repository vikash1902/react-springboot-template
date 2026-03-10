import { useState } from 'react'
import { useNavigate } from 'react-router'
import {
  Box, Typography, IconButton, Avatar, Menu, MenuItem,
  Divider, Tooltip, alpha, Chip,
} from '@mui/material'
import {
  Logout, PersonOutlined, SettingsOutlined,
  DarkModeOutlined, LightModeOutlined,
  PaletteOutlined, MenuOutlined,
  FullscreenOutlined, FullscreenExitOutlined,
} from '@mui/icons-material'
import { useTheme } from '@mui/material/styles'
import { useAuthStore } from '@/store/auth'
import { useRbac } from '@/store/rbac'
import { useAppearance } from '@/store/appearance'
import { authApi } from '@/api'
import { useSnackbar } from 'notistack'
import { AppearancePanel } from '@/components/settings/AppearancePanel'

interface TopBarProps {
  title:     string
  subtitle?: string
}

const ROLE_META: Record<string, { color: string; gradient: string; label: string }> = {
  admin:   { color: '#a78bfa', gradient: 'linear-gradient(135deg,#7c3aed,#4f46e5)', label: 'Admin' },
  manager: { color: '#60a5fa', gradient: 'linear-gradient(135deg,#2563eb,#0891b2)', label: 'Manager' },
  user:    { color: '#34d399', gradient: 'linear-gradient(135deg,#059669,#0d9488)', label: 'User' },
}

export function TopBar({ title, subtitle }: TopBarProps) {
  const navigate  = useNavigate()
  const theme     = useTheme()
  const isDark    = theme.palette.mode === 'dark'
  const { user, logout }    = useAuthStore()
  const { isAdmin }         = useRbac()
  const { toggleMode, toggleSidebar } = useAppearance()
  const { } = useSnackbar()

  const [anchorEl,  setAnchorEl]  = useState<null | HTMLElement>(null)
  const [panelOpen, setPanelOpen] = useState(false)
  const [isFullscreen, setIsFullscreen] = useState(false)

  const accent      = theme.palette.primary.main
  const border      = isDark ? 'rgba(255,255,255,0.06)' : 'rgba(0,0,0,0.08)'
  const primaryRole = user?.roles?.[0] ?? 'user'
  const roleMeta    = ROLE_META[primaryRole] ?? ROLE_META['user']!
  const initials    = user ? `${user.firstName?.[0] ?? ''}${user.lastName?.[0] ?? ''}` : 'U'

  const handleLogout = async () => {
    setAnchorEl(null)
    try {
      const refreshToken = useAuthStore.getState().refreshToken
      await authApi.logout(refreshToken ?? undefined)
    } catch {
      // ignore
    } finally {
      logout()
      navigate('/login')
    }
  }

  const handleFullscreenToggle = async () => {
    if (!document.fullscreenElement) {
      try {
        await document.documentElement.requestFullscreen()
        setIsFullscreen(true)
      } catch (err) {
        console.error('Failed to enter fullscreen:', err)
      }
    } else {
      try {
        await document.exitFullscreen()
        setIsFullscreen(false)
      } catch (err) {
        console.error('Failed to exit fullscreen:', err)
      }
    }
  }

  return (
    <>
      <Box sx={{
        display: 'flex', alignItems: 'center',
        px: { xs: 2, md: 3 }, py: 1.5,
        borderBottom: `1px solid ${border}`,
        background: isDark ? 'rgba(7,8,15,0.8)' : 'rgba(255,255,255,0.9)',
        backdropFilter: 'blur(12px)',
        position: 'sticky', top: 0, zIndex: 50,
        gap: 2,
        minHeight: 60,
      }}>
        {/* Mobile sidebar toggle */}
        <IconButton
          onClick={toggleSidebar}
          size="small"
          sx={{ display: { md: 'none' }, color: 'text.secondary' }}
        >
          <MenuOutlined />
        </IconButton>

        {/* Page title */}
        <Box sx={{ flex: 1, minWidth: 0 }}>
          <Typography
            variant="h6"
            sx={{ fontWeight: 800, letterSpacing: '-0.02em', lineHeight: 1.2 }}
          >
            {title}
          </Typography>
          {subtitle && (
            <Typography sx={{ fontSize: '0.75rem', color: 'text.disabled', lineHeight: 1 }}>
              {subtitle}
            </Typography>
          )}
        </Box>

        {/* Actions */}
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.75 }}>
          <Tooltip title={isDark ? 'Switch to light mode' : 'Switch to dark mode'}>
            <IconButton
              onClick={toggleMode}
              size="small"
              sx={{
                color: 'text.secondary',
                border: `1px solid ${border}`,
                borderRadius: '10px',
                '&:hover': { color: accent, borderColor: alpha(accent, 0.4) },
              }}
            >
              {isDark
                ? <LightModeOutlined sx={{ fontSize: 18 }} />
                : <DarkModeOutlined sx={{ fontSize: 18 }} />}
            </IconButton>
          </Tooltip>

          <Tooltip title={isFullscreen ? 'Exit fullscreen' : 'Enter fullscreen'}>
            <IconButton
              onClick={handleFullscreenToggle}
              size="small"
              sx={{
                color: 'text.secondary',
                border: `1px solid ${border}`,
                borderRadius: '10px',
                '&:hover': { color: accent, borderColor: alpha(accent, 0.4) },
              }}
            >
              {isFullscreen
                ? <FullscreenExitOutlined sx={{ fontSize: 18 }} />
                : <FullscreenOutlined sx={{ fontSize: 18 }} />}
            </IconButton>
          </Tooltip>

          <Tooltip title="Appearance">
            <IconButton
              onClick={() => setPanelOpen(true)}
              size="small"
              sx={{
                color: 'text.secondary',
                border: `1px solid ${border}`,
                borderRadius: '10px',
                '&:hover': { color: accent, borderColor: alpha(accent, 0.4) },
              }}
            >
              <PaletteOutlined sx={{ fontSize: 18 }} />
            </IconButton>
          </Tooltip>

          {/* User menu */}
          <Box
            onClick={e => setAnchorEl(e.currentTarget)}
            sx={{
              display: 'flex', alignItems: 'center', gap: 1,
              px: 1.25, py: 0.75, borderRadius: '10px',
              border: `1px solid ${border}`,
              cursor: 'pointer',
              transition: 'all 0.15s',
              '&:hover': { borderColor: alpha(accent, 0.4), background: alpha(accent, 0.04) },
            }}
          >
            <Avatar sx={{
              width: 26, height: 26, fontSize: '0.6875rem', fontWeight: 700,
              background: roleMeta.gradient,
            }}>
              {initials}
            </Avatar>
            <Box sx={{ display: { xs: 'none', sm: 'block' } }}>
              <Typography sx={{ fontSize: '0.8125rem', fontWeight: 600, color: 'text.primary', lineHeight: 1.2 }}>
                {user?.firstName}
              </Typography>
              <Typography sx={{ fontSize: '0.625rem', color: 'text.disabled', lineHeight: 1 }}>
                {roleMeta.label}
              </Typography>
            </Box>
          </Box>
        </Box>
      </Box>

      {/* User dropdown */}
      <Menu
        anchorEl={anchorEl}
        open={Boolean(anchorEl)}
        onClose={() => setAnchorEl(null)}
        transformOrigin={{ horizontal: 'right', vertical: 'top' }}
        anchorOrigin={{ horizontal: 'right', vertical: 'bottom' }}
        slotProps={{ paper: { sx: { mt: 1, minWidth: 200 } } }}
      >
        <Box sx={{ px: 2, py: 1.5, mb: 0.5 }}>
          <Typography sx={{ fontWeight: 700, fontSize: '0.9375rem', color: 'text.primary' }}>
            {user?.firstName} {user?.lastName}
          </Typography>
          <Typography sx={{ fontSize: '0.8125rem', color: 'text.secondary' }}>
            {user?.email}
          </Typography>
          <Chip
            label={roleMeta.label}
            size="small"
            sx={{
              mt: 0.75, height: 20, fontSize: '0.6875rem',
              background: alpha(roleMeta.color, 0.12),
              color: roleMeta.color, fontWeight: 700,
              border: `1px solid ${alpha(roleMeta.color, 0.25)}`,
            }}
          />
        </Box>
        <Divider />
        <MenuItem onClick={() => { navigate('/profile'); setAnchorEl(null) }}>
          <PersonOutlined sx={{ fontSize: 16, mr: 1.5, color: 'text.secondary' }} /> Profile
        </MenuItem>
        {isAdmin() && (
          <MenuItem onClick={() => { navigate('/settings'); setAnchorEl(null) }}>
            <SettingsOutlined sx={{ fontSize: 16, mr: 1.5, color: 'text.secondary' }} /> Settings
          </MenuItem>
        )}
        <Divider />
        <MenuItem onClick={handleLogout} sx={{ color: 'error.main' }}>
          <Logout sx={{ fontSize: 16, mr: 1.5 }} /> Sign Out
        </MenuItem>
      </Menu>

      <AppearancePanel open={panelOpen} onClose={() => setPanelOpen(false)} />
    </>
  )
}
