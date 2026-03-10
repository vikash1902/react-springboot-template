import { useMemo, useEffect } from 'react'
import { createBrowserRouter, RouterProvider, Navigate } from 'react-router'
import { ThemeProvider, CssBaseline } from '@mui/material'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { ReactQueryDevtools } from '@tanstack/react-query-devtools'
import { SnackbarProvider } from 'notistack'

import { buildTheme } from '@/theme'
import { useAppearance } from '@/store/appearance'
import { useAuthStore } from '@/store/auth'
import { useRbac } from '@/store/rbac'
import { useTokenRefresh } from '@/hooks/useTokenRefresh'
import { useTokenValidation } from '@/hooks/useTokenValidation'
import { AppLayout } from '@/components/layout/AppLayout'
import { ProtectedRoute } from '@/components/auth/ProtectedRoute'

import LoginPage              from '@/pages/auth/LoginPage'
import ForcePasswordChangePage from '@/pages/auth/ForcePasswordChangePage'
import DashboardPage         from '@/pages/dashboard/DashboardPage'
import UsersPage             from '@/pages/users/UsersPage'
import UserDetailPage        from '@/pages/users/UserDetailPage'
import CreateUserPage        from '@/pages/users/CreateUserPage'
import ProfilePage           from '@/pages/profile/ProfilePage'
import AuditPage             from '@/pages/audit/AuditPage'
import SettingsPage          from '@/pages/settings/SettingsPage'
import HealthPage            from '@/pages/system/HealthPage'

// ─── React Query client ───────────────────────────────────────────────────────
const qc = new QueryClient({
  defaultOptions: {
    queries: {
      retry: 1,
      staleTime: 30_000,
      gcTime: 5 * 60_000,
      refetchOnWindowFocus: false,
    },
    mutations: {
      retry: 0,
    },
  },
})

// ─── Router (React Router 7 data API) ────────────────────────────────────────
const router = createBrowserRouter([
  {
    path: '/login',
    element: <LoginPage />,
  },
  {
    path: '/change-password',
    element: <ForcePasswordChangePage />,
  },
  {
    path: '/',
    element: (
      <ProtectedRoute>
        <AppLayout />
      </ProtectedRoute>
    ),
    children: [
      { index: true, element: <Navigate to="/dashboard" replace /> },
      { path: 'dashboard', element: <DashboardPage /> },
      { path: 'users', element: <UsersPage /> },
      {
        path: 'users/new',
        element: (
          <ProtectedRoute roles={['admin']}>
            <CreateUserPage />
          </ProtectedRoute>
        ),
      },
      { path: 'users/:id', element: <UserDetailPage /> },
      { path: 'profile', element: <ProfilePage /> },
      {
        path: 'audit',
        element: (
          <ProtectedRoute roles={['admin', 'manager']}>
            <AuditPage />
          </ProtectedRoute>
        ),
      },
      {
        path: 'health',
        element: (
          <ProtectedRoute roles={['admin', 'manager']}>
            <HealthPage />
          </ProtectedRoute>
        ),
      },
      { path: 'settings', element: <SettingsPage /> },
    ],
  },
  { path: '*', element: <Navigate to="/dashboard" replace /> },
])

// ─── Themed wrapper (needs Zustand hooks) ─────────────────────────────────────
function ThemedApp() {
  const appearance    = useAppearance()
  const { user }      = useAuthStore()
  const { setRoles }  = useRbac()

  // SECURITY: Manage proactive token refresh throughout app lifecycle
  useTokenRefresh()

  // SECURITY: Validate token only on app load and periodically (not on every route change)
  useTokenValidation()

  // Sync RBAC when auth user changes
  useEffect(() => {
    setRoles(user?.roles ?? [])
  }, [user?.roles, setRoles])

  const theme = useMemo(
    () => buildTheme({
      mode:         appearance.mode,
      accentPreset: appearance.accentPreset,
      fontFamily:   appearance.fontFamily,
      fontSize:     appearance.fontSize,
      borderRadius: appearance.borderRadius,
      compactMode:  appearance.compactMode,
    }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [
      appearance.mode, appearance.accentPreset, appearance.fontFamily,
      appearance.fontSize, appearance.borderRadius, appearance.compactMode,
    ]
  )

  return (
    <ThemeProvider theme={theme}>
      <CssBaseline />
      <SnackbarProvider
        maxSnack={4}
        anchorOrigin={{ vertical: 'bottom', horizontal: 'right' }}
        autoHideDuration={3500}
      >
        <RouterProvider router={router} />
      </SnackbarProvider>
    </ThemeProvider>
  )
}

// ─── Root app ─────────────────────────────────────────────────────────────────
export default function App() {
  return (
    <QueryClientProvider client={qc}>
      <ThemedApp />
      <ReactQueryDevtools initialIsOpen={false} />
    </QueryClientProvider>
  )
}
