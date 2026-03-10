# Session Management - Implementation Fixes

This file contains exact code changes to fix the 4 critical session management issues.

---

## Fix #1: Complete Token Refresh Queue Implementation

**File:** `frontend/src/api/index.ts`

**Current Issue:** Queue callbacks are never executed after token refresh. This causes concurrent requests to hang indefinitely when the access token expires.

**Change Required:** Lines 51-96 - Rewrite the refresh logic and queue processing

### Current Code (BROKEN)
```typescript
// Flag to prevent infinite refresh loops
let isRefreshing = false
let refreshQueue: ((token: string) => void)[] = []

// Auto-refresh access token using refresh token
async function refreshAccessToken(): Promise<string | null> {
  const authStore = useAuthStore.getState()
  const refreshToken = authStore.refreshToken

  if (!refreshToken) {
    return null
  }

  try {
    const response = await axios.post(
      `${import.meta.env.VITE_API_URL ?? 'http://localhost:8080/api'}/auth/refresh`,
      { refreshToken }
    )
    const newAccessToken = response.data.accessToken
    const newRefreshToken = response.data.refreshToken

    // Update store with new tokens
    authStore.setAccessToken(newAccessToken)
    authStore.setAuth(response.data.user, newAccessToken, newRefreshToken)

    return newAccessToken
  } catch {
    // Refresh failed — logout
    authStore.logout()
    window.location.href = '/login'
    return null
  }
}

http.interceptors.response.use(
  r => r,
  async (err: AxiosError) => {
    const url = err.config?.url ?? ''
    const isAuthEndpoint = AUTH_PATHS.some(p => url.endsWith(p))

    // Only attempt refresh for secured endpoints returning 401
    if (err.response?.status === 401 && !isAuthEndpoint) {
      const originalConfig = err.config

      if (!isRefreshing) {
        isRefreshing = true

        try {
          const newAccessToken = await refreshAccessToken()

          isRefreshing = false

          if (newAccessToken && originalConfig) {
            // Set new token and retry original request
            originalConfig.headers.Authorization = `Bearer ${newAccessToken}`
            return http(originalConfig)
          }
        } catch {
          isRefreshing = false
          const authStore = useAuthStore.getState()
          authStore.logout()
          window.location.href = '/login'
        }
      } else {
        // Refresh is in progress, queue this request
        return new Promise(resolve => {
          refreshQueue.push((newAccessToken: string) => {
            if (originalConfig) {
              originalConfig.headers.Authorization = `Bearer ${newAccessToken}`
              resolve(http(originalConfig))
            }
          })
        })
      }
    }

    return Promise.reject(new Error(extractMessage(err)))
  }
)
```

### Fixed Code (NEW)
```typescript
// Flag to prevent infinite refresh loops
let isRefreshing = false
let refreshQueue: Array<{
  resolve: (token: string) => void
  reject: (error: Error) => void
}> = []

// Auto-refresh access token using refresh token
async function refreshAccessToken(): Promise<string | null> {
  const authStore = useAuthStore.getState()
  const refreshToken = authStore.refreshToken

  if (!refreshToken) {
    return null
  }

  try {
    const response = await axios.post(
      `${import.meta.env.VITE_API_URL ?? 'http://localhost:8080/api'}/auth/refresh`,
      { refreshToken }
    )
    const newAccessToken = response.data.accessToken
    const newRefreshToken = response.data.refreshToken

    // Update store with new tokens
    authStore.setAccessToken(newAccessToken)
    authStore.setAuth(response.data.user, newAccessToken, newRefreshToken)

    return newAccessToken
  } catch {
    // Refresh failed — logout
    authStore.logout()
    window.location.href = '/login'
    return null
  }
}

// Process queued requests after token refresh
function processRefreshQueue(token: string | null, error: Error | null) {
  while (refreshQueue.length > 0) {
    const item = refreshQueue.shift()
    if (error) {
      item?.reject(error)
    } else if (token) {
      item?.resolve(token)
    }
  }
}

http.interceptors.response.use(
  r => r,
  async (err: AxiosError) => {
    const url = err.config?.url ?? ''
    const isAuthEndpoint = AUTH_PATHS.some(p => url.endsWith(p))

    // Only attempt refresh for secured endpoints returning 401
    if (err.response?.status === 401 && !isAuthEndpoint) {
      const originalConfig = err.config

      if (!isRefreshing) {
        isRefreshing = true

        try {
          const newAccessToken = await refreshAccessToken()

          isRefreshing = false

          if (newAccessToken && originalConfig) {
            // Process the refresh queue with the new token
            processRefreshQueue(newAccessToken, null)
            
            // Set new token and retry original request
            originalConfig.headers.Authorization = `Bearer ${newAccessToken}`
            return http(originalConfig)
          } else {
            // Refresh was unsuccessful
            const refreshError = new Error('Token refresh failed')
            processRefreshQueue(null, refreshError)
            throw refreshError
          }
        } catch (refreshError) {
          isRefreshing = false
          const authStore = useAuthStore.getState()
          authStore.logout()
          window.location.href = '/login'
          processRefreshQueue(null, refreshError as Error)
        }
      } else {
        // Refresh is in progress, queue this request
        return new Promise((resolve, reject) => {
          refreshQueue.push({
            resolve: (token: string) => {
              if (originalConfig) {
                originalConfig.headers.Authorization = `Bearer ${token}`
                http(originalConfig).then(resolve).catch(reject)
              }
            },
            reject: (error: Error) => {
              reject(error)
            },
          })
        })
      }
    }

    return Promise.reject(new Error(extractMessage(err)))
  }
)
```

**Why This Fixes It:**
- ✓ Queue items now call resolve/reject properly
- ✓ After successful refresh, `processRefreshQueue` executes all queued requests
- ✓ If refresh fails, queued requests are rejected cleanly
- ✓ Original request always retries after queue is processed

---

## Fix #2: Add Expiration Time to Auth Store

**File:** `frontend/src/store/auth.ts`

**Current Issue:** The auth store doesn't track token expiration time, so we can't implement proactive refresh.

### Current Code (INCOMPLETE)
```typescript
interface AuthStore {
  user:            User | null;
  accessToken:     string | null;
  refreshToken:    string | null;
  isAuthenticated: boolean;
  setAuth:         (user: User, accessToken: string, refreshToken?: string) => void;
  logout:          () => void;
  updateUser:      (patch: Partial<User>) => void;
  hasRole:         (role: string) => boolean;
  setAccessToken:  (token: string | null) => void;
}
```

### Fixed Code (NEW)
```typescript
interface AuthStore {
  user:               User | null;
  accessToken:        string | null;
  refreshToken:       string | null;
  accessTokenExpiry:  number | null;  // ← NEW: milliseconds timestamp when token expires
  isAuthenticated:    boolean;
  setAuth:            (user: User, accessToken: string, refreshToken?: string, expiryMs?: number) => void;
  logout:             () => void;
  updateUser:         (patch: Partial<User>) => void;
  hasRole:            (role: string) => boolean;
  setAccessToken:     (token: string | null, expiryMs?: number) => void;  // ← UPDATED
  isTokenExpired:     () => boolean;  // ← NEW: Helper method
}

export const useAuthStore = create<AuthStore>()(
  persist(
    (set, get) => ({
      user:               null,
      accessToken:        null,
      refreshToken:       null,
      accessTokenExpiry:  null,
      isAuthenticated:    false,

      setAuth: (user, accessToken, refreshToken, expiryMs) => {
        const tokenExpiry = expiryMs ? Date.now() + expiryMs : null
        set({ user, accessToken, refreshToken, accessTokenExpiry: tokenExpiry, isAuthenticated: true })
      },

      logout: () => set({ 
        user: null, 
        accessToken: null, 
        refreshToken: null, 
        accessTokenExpiry: null,
        isAuthenticated: false 
      }),

      updateUser: (patch) =>
        set(s => ({ user: s.user ? { ...s.user, ...patch } : null })),

      hasRole: (role) => {
        const { user } = get()
        return !!user?.roles?.includes(role as any)
      },

      setAccessToken: (token, expiryMs) => {
        const tokenExpiry = expiryMs ? Date.now() + expiryMs : null
        set({ accessToken: token, accessTokenExpiry: tokenExpiry })
      },

      isTokenExpired: () => {
        const { accessTokenExpiry } = get()
        if (!accessTokenExpiry) return false
        // Consider token expired if less than 30 seconds remaining
        return Date.now() >= accessTokenExpiry - 30_000
      },
    }),
    { name: 'auth' }
  )
);
```

**Why This Fixes It:**
- ✓ Tracks when access token actually expires
- ✓ Helper method to check if token is expired
- ✓ Enables proactive refresh timer implementation

**Backend Integration:** The backend's `POST /auth/refresh` endpoint must return `expiryMs` (in milliseconds):
```json
{
  "accessToken": "...",
  "refreshToken": "...",
  "expiryMs": 900000,
  "user": { ... }
}
```

---

## Fix #3: Implement Proactive Token Refresh

**File:** `frontend/src/App.tsx`

**Current Issue:** Token is only refreshed when 401 is received. Users on slow forms get stuck when token expires mid-form.

### Add This Hook (NEW)
Add this new hook file: `frontend/src/hooks/useTokenRefresh.ts`

```typescript
import { useEffect } from 'react'
import { useAuthStore } from '@/store/auth'
import { authApi } from '@/api'

/**
 * Proactively refresh access token before it expires.
 * - Refreshes at 80% of token lifetime (e.g., 12 min for 15 min token)
 * - Also refreshes when tab regains focus after being hidden
 */
export function useTokenRefresh() {
  const { isAuthenticated, accessToken, accessTokenExpiry, setAuth, refreshToken } = useAuthStore()

  // Proactive refresh on timer
  useEffect(() => {
    if (!isAuthenticated || !accessTokenExpiry || !refreshToken) return

    const now = Date.now()
    const timeUntilExpiry = accessTokenExpiry - now

    // If token already expired or expires in < 1 min, don't set a timer
    if (timeUntilExpiry < 60_000) return

    // Refresh at 80% of token lifetime
    const refreshTime = timeUntilExpiry * 0.8

    console.log(`[Token Refresh] Setting up proactive refresh in ${Math.round(refreshTime / 1000)}s`)

    const timer = setTimeout(async () => {
      console.log('[Token Refresh] Proactively refreshing access token...')
      try {
        const response = await authApi.refresh(refreshToken)
        setAuth(response.user, response.accessToken, response.refreshToken, response.expiryMs)
        console.log('[Token Refresh] Token refreshed successfully')
      } catch (error) {
        console.error('[Token Refresh] Proactive refresh failed:', error)
        // The response interceptor will handle the forced logout
      }
    }, refreshTime)

    return () => {
      clearTimeout(timer)
    }
  }, [isAuthenticated, accessTokenExpiry, accessToken, refreshToken, setAuth])

  // Refresh on tab visibility change (when user comes back from being away)
  useEffect(() => {
    if (!isAuthenticated || !refreshToken) return

    const handleVisibilityChange = async () => {
      if (!document.hidden) {
        // Tab is now visible
        const { isTokenExpired } = useAuthStore.getState()
        if (isTokenExpired()) {
          console.log('[Token Refresh] Tab regained focus with expired token, refreshing...')
          try {
            const response = await authApi.refresh(refreshToken)
            const { setAuth: updateAuth } = useAuthStore.getState()
            updateAuth(response.user, response.accessToken, response.refreshToken, response.expiryMs)
          } catch (error) {
            console.error('[Token Refresh] Refresh on focus failed:', error)
          }
        }
      }
    }

    document.addEventListener('visibilitychange', handleVisibilityChange)
    return () => {
      document.removeEventListener('visibilitychange', handleVisibilityChange)
    }
  }, [isAuthenticated, refreshToken])
}
```

### Update App.tsx to Use It

Update the `ThemedApp` component in `frontend/src/App.tsx`:

```typescript
function ThemedApp() {
  const appearance    = useAppearance()
  const { user }      = useAuthStore()
  const { setRoles }  = useRbac()

  // ← ADD THIS LINE
  useTokenRefresh()  // Manage proactive token refresh

  // Sync RBAC when auth user changes
  useEffect(() => {
    setRoles(user?.roles ?? [])
  }, [user?.roles, setRoles])

  // ... rest of component
}
```

### Import the Hook

Add this import at the top of `frontend/src/App.tsx`:

```typescript
import { useTokenRefresh } from '@/hooks/useTokenRefresh'
```

**Why This Fixes It:**
- ✓ Token refreshes before expiry (prevents sudden 401s)
- ✓ Catches users who had the tab sleeping for a while
- ✓ Reduces likelihood of getting stuck mid-form

---

## Fix #4: Validate Token on Protected Route Mount

**File:** `frontend/src/components/auth/ProtectedRoute.tsx`

**Current Issue:** The component doesn't verify that the stored token is still valid on the server. If a session is invalidated server-side, the UI doesn't know until the next API call.

### Current Code (INCOMPLETE)
```typescript
import { Navigate, useLocation } from 'react-router'
import { useAuthStore } from '@/store/auth'
import type { ReactNode } from 'react'

interface Props {
  children: ReactNode
  roles?: string[]
}

export function ProtectedRoute({ children, roles }: Props) {
  const { isAuthenticated, hasRole, user } = useAuthStore()
  const location = useLocation()

  if (!isAuthenticated) {
    return <Navigate to="/login" state={{ from: location }} replace />
  }

  if (user?.mustChangePassword) {
    return <Navigate to="/change-password" replace />
  }

  if (roles && !roles.some(r => hasRole(r))) {
    return <Navigate to="/dashboard" replace />
  }

  return <>{children}</>
}
```

### Fixed Code (NEW)
```typescript
import { useState, useEffect } from 'react'
import { Navigate, useLocation } from 'react-router'
import { useAuthStore } from '@/store/auth'
import { authApi } from '@/api'
import { CircularProgress, Box } from '@mui/material'
import type { ReactNode } from 'react'

interface Props {
  children: ReactNode
  roles?: string[]
}

export function ProtectedRoute({ children, roles }: Props) {
  const { isAuthenticated, hasRole, user, logout } = useAuthStore()
  const location = useLocation()
  const [isValidating, setIsValidating] = useState(true)
  const [isTokenValid, setIsTokenValid] = useState(true)

  // Validate token with server on initial mount
  useEffect(() => {
    if (!isAuthenticated) {
      setIsValidating(false)
      return
    }

    const validateToken = async () => {
      try {
        // Call /auth/me to verify token is still valid on server
        await authApi.me()
        setIsTokenValid(true)
      } catch (error) {
        // Token is invalid on server (expired, revoked, etc.)
        setIsTokenValid(false)
        logout()
      } finally {
        setIsValidating(false)
      }
    }

    validateToken()
  }, [isAuthenticated, logout])

  // Show loading spinner while validating token
  if (isValidating) {
    return (
      <Box sx={{ display: 'flex', justifyContent: 'center', alignItems: 'center', minHeight: '100vh' }}>
        <CircularProgress />
      </Box>
    )
  }

  // Redirect to login if not authenticated
  if (!isAuthenticated) {
    return <Navigate to="/login" state={{ from: location }} replace />
  }

  // Redirect to login if token validation failed
  if (!isTokenValid) {
    return <Navigate to="/login" state={{ from: location }} replace />
  }

  // Force password change on first login
  if (user?.mustChangePassword) {
    return <Navigate to="/change-password" replace />
  }

  // Check role-based access
  if (roles && !roles.some(r => hasRole(r))) {
    return <Navigate to="/dashboard" replace />
  }

  return <>{children}</>
}
```

**Why This Fixes It:**
- ✓ Detects if session is invalid on server before rendering
- ✓ Handles server-side session revocation immediately
- ✓ Graceful loading state while validating
- ✓ Redirects to login if token is invalid

---

## Fix #5: Improve ForcePasswordChangePage Error Handling

**File:** `frontend/src/pages/auth/ForcePasswordChangePage.tsx`

**Current Issue:** If the access token expires between login and password change submission, the error handling is generic and doesn't guide users to re-try or re-login.

### Update the Mutation Error Handler

Find this section (around line 50-56):
```typescript
const changePwMut = useMutation({
  mutationFn: (d: PwForm) => authApi.changePassword(d.current, d.next),
  onSuccess: () => {
    updateUser({ mustChangePassword: false })
    enqueueSnackbar('Password updated successfully! Redirecting...', { variant: 'success' })
    setTimeout(() => navigate('/dashboard'), 1500)
  },
  onError: (e: Error) => enqueueSnackbar(e.message, { variant: 'error' }),
})
```

### Replace With This (NEW)
```typescript
const changePwMut = useMutation({
  mutationFn: (d: PwForm) => authApi.changePassword(d.current, d.next),
  onSuccess: () => {
    updateUser({ mustChangePassword: false })
    enqueueSnackbar('Password updated successfully! Redirecting...', { variant: 'success' })
    setTimeout(() => navigate('/dashboard'), 1500)
  },
  onError: (e: Error) => {
    // Check if error is related to authentication
    const errorMsg = e.message.toLowerCase()
    const isAuthError = errorMsg.includes('401') || 
                       errorMsg.includes('unauthorized') || 
                       errorMsg.includes('token') ||
                       errorMsg.includes('expired')
    
    if (isAuthError) {
      // Session error - user needs to login again
      enqueueSnackbar(
        'Your session has expired. Please log in again.',
        { variant: 'error', autoHideDuration: 5000 }
      )
      // Log out and redirect to login
      useAuthStore.getState().logout()
      navigate('/login', { replace: true })
    } else {
      // Generic error
      enqueueSnackbar(e.message, { variant: 'error' })
    }
  },
})
```

**Why This Fixes It:**
- ✓ Detects authentication-specific errors
- ✓ Provides helpful message if session expired
- ✓ Automatically redirects to login on session error
- ✓ Prevents user from being stuck on the modal

---

## Verification Checklist

After applying all fixes, verify:

- [ ] **Code compiles without errors**
  ```bash
  cd frontend && npm run build
  ```

- [ ] **Type checking passes**
  ```bash
  cd frontend && npm run type-check
  ```

- [ ] **No linting errors**
  ```bash
  cd frontend && npm run lint
  ```

- [ ] **Unit tests pass**
  ```bash
  cd frontend && npm run test
  ```

---

## Backend Verification

Ensure the backend returns `expiryMs` in auth responses:

**POST /auth/login response:**
```json
{
  "accessToken": "eyJ...",
  "refreshToken": "550e-...",
  "expiryMs": 900000,
  "user": { "id": "...", "username": "...", ... }
}
```

**POST /auth/refresh response:**
```json
{
  "accessToken": "eyJ...",
  "refreshToken": "550e-...",
  "expiryMs": 900000,
  "user": { "id": "...", "username": "...", ... }
}
```

If `expiryMs` is missing, the backend needs to be updated to include it.

---

## Summary of Changes

| File | Change | Impact |
|------|--------|--------|
| `api/index.ts` | Fix token refresh queue execution | ✓ Concurrent requests now retry properly |
| `store/auth.ts` | Add token expiry tracking | ✓ Enables proactive refresh |
| `hooks/useTokenRefresh.ts` | NEW: Proactive token refresh hook | ✓ Prevents most 401 errors |
| `App.tsx` | Use token refresh hook | ✓ Automatic proactive refresh |
| `components/auth/ProtectedRoute.tsx` | Validate token on mount | ✓ Detects invalid sessions early |
| `pages/auth/ForcePasswordChangePage.tsx` | Better error handling | ✓ Guides users on session errors |

**Total Implementation Time:** 4-5 hours
