import { Navigate, useLocation } from 'react-router'
import { useAuthStore } from '@/store/auth'
import type { ReactNode } from 'react'

interface Props {
  children: ReactNode
  roles?: string[]
}

/**
 * SECURITY: Protected route guard with role-based access control
 * 
 * Features:
 * - Checks local authentication state
 * - Handles role-based access control (RBAC)
 * - Handles forced password change on first login
 * 
 * NOTE: Token validation is done at app level in useTokenValidation hook,
 * not on every route change, to avoid redundant API calls
 */
export function ProtectedRoute({ children, roles }: Props) {
  const { isAuthenticated, hasRole, user } = useAuthStore()
  const location = useLocation()

  // Redirect to login if not authenticated
  if (!isAuthenticated) {
    return <Navigate to="/login" state={{ from: location }} replace />
  }

  // Force password change on first login
  if (user?.mustChangePassword) {
    return <Navigate to="/change-password" replace />
  }

  // Check role-based access control (RBAC)
  if (roles && !roles.some(r => hasRole(r))) {
    return <Navigate to="/dashboard" replace />
  }

  // Render protected content
  return <>{children}</>
}
