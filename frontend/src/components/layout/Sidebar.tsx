import { useNavigate, useLocation } from 'react-router'
import {
  Box, List, ListItemButton, ListItemIcon, ListItemText,
  Typography, Avatar, Tooltip, Divider, alpha,
} from '@mui/material'
import {
  DashboardRounded, PeopleRounded, HistoryRounded,
  SettingsRounded, PersonRounded, ChevronLeftRounded, ChevronRightRounded,
  MonitorHeartRounded,
} from '@mui/icons-material'
import { motion, AnimatePresence } from 'framer-motion'
import { useTheme } from '@mui/material/styles'
import { useAuthStore } from '@/store/auth'
import { useRbac, type Permission } from '@/store/rbac'
import { useAppearance } from '@/store/appearance'
import type { ReactNode } from 'react'

interface NavItem {
  label:      string
  icon:       ReactNode
  path:       string
  permission?: Permission
  section?:   string
}

const NAV_ITEMS: NavItem[] = [
  { label: 'Dashboard', icon: <DashboardRounded />, path: '/dashboard',                          section: 'main' },
  { label: 'Users',     icon: <PeopleRounded />,    path: '/users',    permission: 'users:read', section: 'main' },
  { label: 'Audit Log', icon: <HistoryRounded />,   path: '/audit',    permission: 'audit:read', section: 'admin' },
  { label: 'Health',    icon: <MonitorHeartRounded />, path: '/health',  permission: 'audit:read', section: 'admin' },
  { label: 'Profile',   icon: <PersonRounded />,    path: '/profile',                            section: 'account' },
  { label: 'Settings',  icon: <SettingsRounded />,  path: '/settings', permission: 'settings:read', section: 'account' },
]

const ROLE_META: Record<string, { gradient: string; label: string }> = {
  admin:   { gradient: 'linear-gradient(135deg,#7c3aed,#4f46e5)', label: 'Administrator' },
  manager: { gradient: 'linear-gradient(135deg,#2563eb,#0891b2)', label: 'Manager' },
  user:    { gradient: 'linear-gradient(135deg,#059669,#0d9488)', label: 'User' },
}

const SECTION_LABELS: Record<string, string> = {
  main:    'Navigation',
  admin:   'Administration',
  account: 'Account',
}

export function Sidebar() {
  const navigate  = useNavigate()
  const location  = useLocation()
  const theme     = useTheme()
  const isDark    = theme.palette.mode === 'dark'
  const { user }  = useAuthStore()
  const { can }   = useRbac()
  const { sidebarCollapsed, toggleSidebar, compactMode } = useAppearance()

  const accent    = theme.palette.primary.main
  const width     = sidebarCollapsed ? 64 : 240
  const bg        = isDark ? 'rgba(7,8,15,0.95)' : 'rgba(255,255,255,0.97)'
  const border    = isDark ? 'rgba(255,255,255,0.06)' : 'rgba(0,0,0,0.08)'

  const primaryRole   = user?.roles?.[0] ?? 'user'
  const roleMeta      = ROLE_META[primaryRole] ?? ROLE_META['user']!
  const initials      = user ? `${user.firstName?.[0] ?? ''}${user.lastName?.[0] ?? ''}` : 'U'

  // Group nav items by section, filter by permission
  const visibleItems = NAV_ITEMS.filter(item => !item.permission || can(item.permission))
  const sections: string[] = []
  const grouped: Record<string, NavItem[]> = {}
  for (const item of visibleItems) {
    const s = item.section ?? 'main'
    if (!grouped[s]) { grouped[s] = []; sections.push(s) }
    grouped[s]!.push(item)
  }

  const isActive = (path: string) =>
    path === '/dashboard'
      ? location.pathname === '/dashboard'
      : location.pathname.startsWith(path)

  return (
    <Box
      component="nav"
      sx={{
        width,
        flexShrink: 0,
        height: '100vh',
        position: 'sticky',
        top: 0,
        display: 'flex',
        flexDirection: 'column',
        background: bg,
        borderRight: `1px solid ${border}`,
        backdropFilter: 'blur(20px)',
        transition: 'width 0.25s ease',
        overflow: 'visible',
        zIndex: 100,
      }}
    >
      {/* Logo */}
      <Box sx={{
        display: 'flex', alignItems: 'center',
        px: sidebarCollapsed ? 1.5 : 2.5,
        py: compactMode ? 1.5 : 2,
        gap: 1.5,
        borderBottom: `1px solid ${border}`,
        justifyContent: sidebarCollapsed ? 'center' : 'flex-start',
        minHeight: 60,
      }}>
        <Box sx={{
          width: 32, height: 32, borderRadius: '9px', flexShrink: 0,
          background: `linear-gradient(135deg, ${accent}, ${alpha(accent, 0.7)})`,
          display: 'flex', alignItems: 'center', justifyContent: 'center',
          boxShadow: `0 4px 12px ${alpha(accent, 0.4)}`,
        }}>
          <Typography sx={{ color: '#fff', fontWeight: 900, fontSize: '0.875rem', letterSpacing: '-0.03em' }}>
            U
          </Typography>
        </Box>
        <AnimatePresence>
          {!sidebarCollapsed && (
            <motion.div
              initial={{ opacity: 0, x: -10 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -10 }}
              transition={{ duration: 0.18 }}
            >
              <Typography sx={{ fontWeight: 800, fontSize: '1rem', color: 'text.primary', letterSpacing: '-0.03em', whiteSpace: 'nowrap' }}>
                SuSwagatam
              </Typography>
            </motion.div>
          )}
        </AnimatePresence>
      </Box>

      {/* Nav */}
      <Box sx={{ flex: 1, overflowY: 'auto', overflowX: 'hidden', py: 1, px: sidebarCollapsed ? 0.75 : 1.25 }}>
        {sections.map((section, si) => (
          <Box key={section}>
            {si > 0 && <Divider sx={{ my: 1, borderColor: border }} />}
            {!sidebarCollapsed && (
              <Typography sx={{
                fontSize: '0.625rem', fontWeight: 700, letterSpacing: '0.12em',
                textTransform: 'uppercase', color: 'text.disabled',
                px: 1.25, py: 0.75, mb: 0.25,
              }}>
                {SECTION_LABELS[section]}
              </Typography>
            )}
            <List disablePadding>
              {(grouped[section] ?? []).map(item => {
                const active = isActive(item.path)
                const btn = (
                  <ListItemButton
                    key={item.path}
                    onClick={() => navigate(item.path)}
                    selected={active}
                    sx={{
                      borderRadius: '10px',
                      mb: 0.25,
                      px: sidebarCollapsed ? 1.25 : 1.5,
                      py: compactMode ? 0.75 : 1,
                      minHeight: sidebarCollapsed ? 42 : 'auto',
                      justifyContent: sidebarCollapsed ? 'center' : 'flex-start',
                      position: 'relative',
                      overflow: 'hidden',
                      transition: 'all 0.15s ease',
                      '&.Mui-selected': {
                        background: alpha(accent, isDark ? 0.15 : 0.1),
                        '&::before': {
                          content: '""',
                          position: 'absolute', left: 0, top: '20%', bottom: '20%',
                          width: 3, borderRadius: '0 3px 3px 0',
                          background: accent,
                        },
                      },
                      '&:hover': {
                        background: alpha(accent, isDark ? 0.08 : 0.06),
                      },
                    }}
                  >
                    <ListItemIcon sx={{
                      minWidth: sidebarCollapsed ? 0 : 36,
                      color: active ? accent : 'text.secondary',
                      mr: sidebarCollapsed ? 0 : 0,
                      '& .MuiSvgIcon-root': { fontSize: 20 },
                    }}>
                      {item.icon}
                    </ListItemIcon>
                    <AnimatePresence>
                      {!sidebarCollapsed && (
                        <motion.div
                          initial={{ opacity: 0 }}
                          animate={{ opacity: 1 }}
                          exit={{ opacity: 0 }}
                          transition={{ duration: 0.15 }}
                        >
                          <ListItemText
                            primary={item.label}
                            slotProps={{
                              primary: {
                                sx: {
                                  fontSize: '0.875rem',
                                  fontWeight: active ? 700 : 500,
                                  color: active ? accent : 'text.primary',
                                  whiteSpace: 'nowrap',
                                },
                              },
                            }}
                          />
                        </motion.div>
                      )}
                    </AnimatePresence>
                  </ListItemButton>
                )

                return sidebarCollapsed ? (
                  <Tooltip key={item.path} title={item.label} placement="right">
                    {btn}
                  </Tooltip>
                ) : btn
              })}
            </List>
          </Box>
        ))}
      </Box>

      {/* User profile footer */}
      <Box sx={{
        borderTop: `1px solid ${border}`,
        p: sidebarCollapsed ? 1 : 1.5,
        display: 'flex', alignItems: 'center',
        gap: 1.5,
        justifyContent: sidebarCollapsed ? 'center' : 'flex-start',
      }}>
        <Avatar
          sx={{
            width: 32, height: 32, flexShrink: 0,
            background: roleMeta.gradient,
            fontSize: '0.75rem', fontWeight: 700,
          }}
        >
          {initials}
        </Avatar>
        <AnimatePresence>
          {!sidebarCollapsed && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.15 }}
              style={{ flex: 1, minWidth: 0 }}
            >
              <Typography sx={{ fontSize: '0.8125rem', fontWeight: 600, color: 'text.primary', lineHeight: 1.3, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                {user?.firstName} {user?.lastName}
              </Typography>
              <Typography sx={{ fontSize: '0.6875rem', color: 'text.disabled', whiteSpace: 'nowrap' }}>
                {roleMeta.label}
              </Typography>
            </motion.div>
          )}
        </AnimatePresence>
      </Box>

      {/* Collapse toggle */}
      <Tooltip title={sidebarCollapsed ? 'Expand sidebar' : 'Collapse sidebar'} placement="right">
        <Box
          onClick={toggleSidebar}
          sx={{
            position: 'absolute', right: -12, top: '50%', transform: 'translateY(-50%)',
            width: 24, height: 24, borderRadius: '50%',
            background: isDark ? '#1e2235' : '#fff',
            border: `1px solid ${border}`,
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            cursor: 'pointer',
            boxShadow: '0 2px 8px rgba(0,0,0,0.15)',
            transition: 'all 0.15s',
            zIndex: 10,
            '&:hover': { background: alpha(accent, 0.1), borderColor: alpha(accent, 0.4) },
          }}
        >
          {sidebarCollapsed
            ? <ChevronRightRounded sx={{ fontSize: 14, color: 'text.secondary' }} />
            : <ChevronLeftRounded sx={{ fontSize: 14, color: 'text.secondary' }} />}
        </Box>
      </Tooltip>
    </Box>
  )
}
