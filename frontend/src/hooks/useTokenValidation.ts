import { useEffect, useRef } from 'react'
import { useAuthStore } from '@/store/auth'
import { authApi } from '@/api'

/**
 * SECURITY: Validate token with server, but only when necessary
 * 
 * This hook validates the token:
 * - Once on app load (when user is authenticated)
 * - When tab regains visibility after >5 minutes away
 * - When user explicitly logs in/out (auth state changes)
 * 
 * This AVOIDS validating on every route change to reduce API calls
 * 
 * @example
 * // Use in App.tsx
 * useTokenValidation()
 */
export function useTokenValidation(): void {
  const { isAuthenticated, logout } = useAuthStore()
  const lastValidationRef = useRef<number>(0)
  const hasValidatedRef = useRef(false)
  const VALIDATION_INTERVAL = 5 * 60 * 1000 // Revalidate every 5 minutes

  // Validate token with server
  const validateToken = async () => {
    try {
      // Call /auth/me to validate token
      await authApi.me()
    } catch (error) {
      // Token is invalid on server (expired, revoked, etc.)
      console.warn('[Token Validation] Token validation failed:', error)
      logout()
      window.location.href = '/login?reason=session_invalid'
    }
  }

  // Initial validation on app load
  useEffect(() => {
    if (!isAuthenticated || hasValidatedRef.current) return

    hasValidatedRef.current = true
    lastValidationRef.current = Date.now()
    validateToken()
  }, [isAuthenticated])

  // Revalidate when tab becomes visible after being away
  useEffect(() => {
    if (!isAuthenticated) return

    const handleVisibilityChange = async () => {
      // Only validate when tab becomes visible
      if (document.hidden) return

      const now = Date.now()
      const timeSinceLastValidation = now - lastValidationRef.current

      // Only revalidate if >5 minutes have passed
      if (timeSinceLastValidation >= VALIDATION_INTERVAL) {
        lastValidationRef.current = now
        await validateToken()
      }
    }

    document.addEventListener('visibilitychange', handleVisibilityChange)
    return () => {
      document.removeEventListener('visibilitychange', handleVisibilityChange)
    }
  }, [isAuthenticated])
}
