import { useEffect, useRef } from 'react'
import { useAuthStore } from '@/store/auth'
import { authApi } from '@/api'

/**
 * SECURITY: Proactively refresh access token before it expires
 * 
 * Features:
 * - Refreshes at 80% of token lifetime (prevents edge-case token expires mid-request)
 * - Refreshes when tab regains focus after being hidden (prevents stale tokens)
 * - Gracefully handles refresh failures with exponential backoff
 * - Prevents duplicate refresh requests during startup
 * 
 * Integration: Call this hook in the main App component's ThemedApp
 * 
 * @example
 * function ThemedApp() {
 *   useTokenRefresh()
 *   // ... rest of component
 * }
 */
export function useTokenRefresh(): void {
  const {
    isAuthenticated,
    accessToken,
    accessTokenExpiry,
    refreshToken,
    setAuth,
    logout,
    isTokenExpired,
  } = useAuthStore()

  const timerRef = useRef<NodeJS.Timeout | null>(null)
  const hasInitializedRef = useRef(false)
  const failureCountRef = useRef(0)
  const MAX_RETRY_ATTEMPTS = 3

  // ─────────────────────────────────────────────────────────────────────────
  // Proactive token refresh on timer
  // ─────────────────────────────────────────────────────────────────────────
  useEffect(() => {
    if (!isAuthenticated || !accessTokenExpiry || !refreshToken) {
      hasInitializedRef.current = false
      return
    }

    const now = Date.now()
    const timeUntilExpiry = accessTokenExpiry - now

    // Don't set timer if token is already expired or expires in less than 1 minute
    if (timeUntilExpiry < 60_000) {
      // Token expires very soon, mark state for next useEffect to handle
      hasInitializedRef.current = true
      return
    }

    // SECURITY: Only set timer once per token lifecycle
    if (hasInitializedRef.current && timerRef.current) {
      return
    }

    // Calculate refresh time at 80% of token lifetime
    // Example: 15-minute token (900s) refreshes after 12 minutes (720s)
    const refreshTime = timeUntilExpiry * 0.8
    hasInitializedRef.current = true
    failureCountRef.current = 0

    const performRefresh = async () => {
      try {
        if (!refreshToken) return

        const response = await authApi.refresh(refreshToken)
        
        // SECURITY: Update store with new tokens and expiry
        if (response.user && response.accessToken && response.refreshToken) {
          setAuth(
            response.user as any,
            response.accessToken,
            response.refreshToken,
            response.expiryMs
          )
        }

        failureCountRef.current = 0
        hasInitializedRef.current = false

        // Re-schedule next refresh
      } catch (error) {
        failureCountRef.current++

        if (failureCountRef.current >= MAX_RETRY_ATTEMPTS) {
          // Too many failures, logout user
          console.error('[Token Refresh] Max retry attempts reached, logging out')
          logout()
          window.location.href = '/login?reason=refresh_failed'
        } else {
          // Exponential backoff: 5s, 10s, 20s
          const retryDelay = Math.pow(2, failureCountRef.current) * 5_000
          console.warn(
            `[Token Refresh] Refresh failed (attempt ${failureCountRef.current}/${MAX_RETRY_ATTEMPTS}), retry in ${retryDelay / 1000}s`
          )

          // Reset the initialization flag to allow retry
          hasInitializedRef.current = false

          if (timerRef.current) clearTimeout(timerRef.current)
          timerRef.current = setTimeout(performRefresh, retryDelay)
        }
      }
    }

    timerRef.current = setTimeout(performRefresh, refreshTime)

    return () => {
      if (timerRef.current) {
        clearTimeout(timerRef.current)
        timerRef.current = null
      }
    }
  }, [isAuthenticated, accessTokenExpiry, accessToken, refreshToken, setAuth, logout, isTokenExpired])

  // ─────────────────────────────────────────────────────────────────────────
  // Refresh on tab visibility change (user returns from being away)
  // ─────────────────────────────────────────────────────────────────────────
  useEffect(() => {
    if (!isAuthenticated || !refreshToken) return

    const handleVisibilityChange = async () => {
      // SECURITY: Only refresh if tab becomes visible (not when hidden)
      if (document.hidden) return

      const { isTokenExpired: checkExpiry, refreshToken: currentRefreshToken } = useAuthStore.getState()

      if (checkExpiry() && currentRefreshToken) {
        try {
          const response = await authApi.refresh(currentRefreshToken)
          if (response.user && response.accessToken && response.refreshToken) {
            const { setAuth: updateAuth } = useAuthStore.getState()
            updateAuth(response.user as any, response.accessToken, response.refreshToken, response.expiryMs)
          }
        } catch (error) {
          // If refresh fails on visibility, let the next scheduled refresh handle it
          console.warn('[Token Refresh] Refresh on visibility change failed:', error)
        }
      }
    }

    document.addEventListener('visibilitychange', handleVisibilityChange)

    return () => {
      document.removeEventListener('visibilitychange', handleVisibilityChange)
    }
  }, [isAuthenticated, refreshToken])

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      if (timerRef.current) {
        clearTimeout(timerRef.current)
      }
    }
  }, [])
}
