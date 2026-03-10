import { useEffect } from 'react'
import { Outlet, useLocation } from 'react-router'
import { Box } from '@mui/material'
import { Sidebar } from './Sidebar'
import { TopBar } from './TopBar'
import { motion, AnimatePresence } from 'framer-motion'
import { useAppearance, FONT_OPTIONS } from '@/store/appearance'

const PAGE_META: Record<string, { title: string; subtitle?: string }> = {
  '/dashboard': { title: 'Dashboard',  subtitle: 'Overview & analytics' },
  '/users':     { title: 'Users',      subtitle: 'Manage accounts & permissions' },
  '/users/new': { title: 'Create User', subtitle: 'Add a new team member' },
  '/audit':     { title: 'Audit Log',  subtitle: 'Security events & activity' },
  '/profile':   { title: 'Profile',    subtitle: 'Account settings & security' },
  '/settings':  { title: 'Settings',   subtitle: 'System configuration' },
}

function resolveKey(pathname: string) {
  if (pathname.match(/^\/users\/[^/]+$/)) return '/users/:id'
  return pathname
}

export function AppLayout() {
  const location  = useLocation()
  const { fontFamily, animations } = useAppearance()
  const base = '/' + location.pathname.split('/')[1]
  const isUserDetail = location.pathname.match(/^\/users\/[^/]+$/) && location.pathname !== '/users/new'
  const meta = isUserDetail
    ? { title: 'User Detail', subtitle: 'View & manage user' }
    : (PAGE_META[location.pathname] ?? PAGE_META[base] ?? { title: 'SuSwagatam' })

  // Dynamic Google Font injection
  useEffect(() => {
    const fontOpt = FONT_OPTIONS[fontFamily]
    if (!fontOpt?.google) return
    const id = `gfont-${fontFamily}`
    if (document.getElementById(id)) return
    const link = document.createElement('link')
    link.id   = id
    link.rel  = 'stylesheet'
    link.href = `https://fonts.googleapis.com/css2?family=${fontOpt.google}&display=swap`
    document.head.appendChild(link)
  }, [fontFamily])

  const resolvedKey = resolveKey(location.pathname)

  return (
    <Box sx={{ display: 'flex', minHeight: '100vh', background: 'background.default' }}>
      <Sidebar />

      <Box
        component="main"
        sx={{
          flex: 1,
          minWidth: 0,
          display: 'flex',
          flexDirection: 'column',
          transition: 'margin-left 0.25s ease',
        }}
      >
        <TopBar title={meta.title} subtitle={meta.subtitle} />

        <Box sx={{ flex: 1, p: { xs: 2, md: 3 }, overflow: 'auto' }}>
          <AnimatePresence mode="wait" initial={false}>
            {animations ? (
              <motion.div
                key={resolvedKey}
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -8 }}
                transition={{ duration: 0.2, ease: 'easeOut' }}
              >
                <Outlet />
              </motion.div>
            ) : (
              <Box key={resolvedKey}>
                <Outlet />
              </Box>
            )}
          </AnimatePresence>
        </Box>
      </Box>
    </Box>
  )
}
