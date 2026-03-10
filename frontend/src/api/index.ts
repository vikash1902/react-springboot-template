import axios, { type AxiosInstance, type AxiosError } from 'axios'
import { useAuthStore } from '@/store/auth'

// ── Axios instance ─────────────────────────────────────────────────────────────
const http: AxiosInstance = axios.create({
  baseURL: import.meta.env.VITE_API_URL ?? 'http://localhost:8080/api',
  timeout: 15_000,
  headers: { 'Content-Type': 'application/json' },
})

// Auth endpoint paths that intentionally have no JWT — never redirect on 401 for these
const AUTH_PATHS = [
  '/auth/login',
  '/auth/mfa/verify',
  '/auth/mfa/backup',
  '/auth/refresh',
  '/auth/forgot-password',
  '/auth/reset-password',
]

// ── Token Refresh Queue Management ─────────────────────────────────────────────
// SECURITY: Prevents infinite refresh loops and duplicate token refresh requests
let isRefreshing = false
let refreshQueue: Array<{
  resolve: (token: string) => void
  reject: (error: Error) => void
}> = []

// Process all queued requests after token refresh completes
function processRefreshQueue(token: string | null, error: Error | null): void {
  while (refreshQueue.length > 0) {
    const item = refreshQueue.shift()
    if (!item) continue

    if (error) {
      item.reject(error)
    } else if (token) {
      item.resolve(token)
    }
  }
}

// Attach JWT on every request
http.interceptors.request.use(config => {
  const token = useAuthStore.getState().accessToken
  if (token) config.headers.Authorization = `Bearer ${token}`
  return config
})

// Extract the most useful error message from a backend response
function extractMessage(err: AxiosError): string {
  const data = err.response?.data as Record<string, unknown> | undefined
  if (!data) return err.message ?? 'Request failed'

  // Validation errors: pick first field error from "details" map
  if (data.code === 'VALIDATION_ERROR' && data.details && typeof data.details === 'object') {
    const firstMsg = Object.values(data.details as Record<string, string>)[0]
    if (firstMsg) return firstMsg
  }

  return (data.message as string) ?? err.message ?? 'Request failed'
}

// Auto-refresh access token using refresh token
// SECURITY: Used only for automatic token refresh, not called manually to prevent abuse
async function refreshAccessToken(): Promise<string | null> {
  const authStore = useAuthStore.getState()
  const refreshToken = authStore.refreshToken

  if (!refreshToken) {
    return null
  }

  try {
    // Use axios directly to bypass our interceptors (avoid circular logic)
    const response = await axios.post(
      `${import.meta.env.VITE_API_URL ?? 'http://localhost:8080/api'}/auth/refresh`,
      { refreshToken },
      {
        // SECURITY: Don't attach old token to refresh request to prevent replay attacks
        headers: { 'Content-Type': 'application/json' },
        timeout: 10_000, // Shorter timeout for refresh endpoint
      }
    )

    const newAccessToken = response.data.accessToken
    const newRefreshToken = response.data.refreshToken
    const expiryMs = response.data.expiryMs

    // Update store with new tokens
    authStore.setAccessToken(newAccessToken, expiryMs)
    authStore.setAuth(response.data.user, newAccessToken, newRefreshToken, expiryMs)

    return newAccessToken
  } catch (error) {
    // Refresh failed — logout user securely
    authStore.logout()
    // Redirect to login (will be handled by ProtectedRoute on next render)
    window.location.href = '/login?reason=session_expired'
    return null
  }
}

http.interceptors.response.use(
  r => r,
  async (err: AxiosError) => {
    const url = err.config?.url ?? ''
    const isAuthEndpoint = AUTH_PATHS.some(p => url.endsWith(p))

    // Only attempt refresh for secured endpoints returning 401
    // (i.e., access token expired mid-session), NOT during login/mfa flows
    if (err.response?.status === 401 && !isAuthEndpoint) {
      const originalConfig = err.config

      if (!isRefreshing && originalConfig) {
        isRefreshing = true

        try {
          const newAccessToken = await refreshAccessToken()

          isRefreshing = false

          if (newAccessToken && originalConfig) {
            // Process all queued requests with new token
            processRefreshQueue(newAccessToken, null)

            // Retry the original request with new token
            originalConfig.headers.Authorization = `Bearer ${newAccessToken}`
            return http(originalConfig)
          } else {
            // Token refresh was unsuccessful
            const refreshError = new Error('Session expired. Please log in again.')
            processRefreshQueue(null, refreshError)
            isRefreshing = false
            return Promise.reject(refreshError)
          }
        } catch (refreshError) {
          isRefreshing = false
          const error = refreshError instanceof Error ? refreshError : new Error('Token refresh failed')
          processRefreshQueue(null, error)
          return Promise.reject(error)
        }
      } else if (originalConfig) {
        // Refresh is already in progress, queue this request for retry
        return new Promise((resolve, reject) => {
          refreshQueue.push({
            resolve: (token: string) => {
              // Update the original request with new token
              originalConfig.headers.Authorization = `Bearer ${token}`
              // Retry the original request
              http(originalConfig).then(resolve).catch(reject)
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

// ── Auth API ───────────────────────────────────────────────────────────────────
/**
 * SECURITY: Normalize backend auth response
 * Convert backend's expiresIn (seconds) to frontend's expiryMs (milliseconds)
 */
interface BackendAuthResponse {
  mfaRequired: boolean
  mfaToken?: string
  accessToken?: string
  refreshToken?: string
  expiresIn: number  // From backend: in seconds
  user?: Record<string, unknown>
}

interface NormalizedAuthResponse {
  mfaRequired: boolean
  mfaToken?: string
  accessToken?: string
  refreshToken?: string
  expiryMs: number  // Normalized: in milliseconds
  user?: Record<string, unknown>
}

function normalizeAuthResponse(raw: unknown): NormalizedAuthResponse {
  const data = raw as BackendAuthResponse
  return {
    mfaRequired: data.mfaRequired || false,
    mfaToken: data.mfaToken,
    accessToken: data.accessToken,
    refreshToken: data.refreshToken,
    expiryMs: (data.expiresIn || 0) * 1000, // Convert seconds to milliseconds
    user: data.user,
  }
}

export const authApi = {
  login:            async (usernameOrEmail: string, password: string) => {
    const { data } = await http.post('/auth/login', { usernameOrEmail, password })
    return normalizeAuthResponse(data)
  },
  verifyMfa:        async (mfaToken: string, code: string) => {
    const { data } = await http.post('/auth/mfa/verify', { mfaToken, code })
    return normalizeAuthResponse(data)
  },
  verifyMfaBackup:  async (mfaToken: string, backupCode: string) => {
    const { data } = await http.post('/auth/mfa/backup', { mfaToken, backupCode })
    return normalizeAuthResponse(data)
  },
  refresh:          async (refreshToken: string) => {
    const { data } = await http.post('/auth/refresh', { refreshToken })
    return normalizeAuthResponse(data)
  },
  logout:           async (refreshToken?: string) => {
    await http.post('/auth/logout', refreshToken ? { refreshToken } : {})
  },
  changePassword:   async (currentPassword: string, newPassword: string) => {
    const { data } = await http.post('/auth/change-password', { currentPassword, newPassword })
    return data
  },
  forgotPassword:   async (email: string) => {
    const { data } = await http.post('/auth/forgot-password', { email })
    return data
  },
  me:               async () => {
    const { data } = await http.get('/auth/me')
    return data
  },
}

// ── User API ───────────────────────────────────────────────────────────────────
export const userApi = {
  list:              async (params: Record<string, unknown>) => {
    const { data } = await http.get('/users', { params })
    return data
  },
  get:               async (id: string) => {
    const { data } = await http.get(`/users/${id}`)
    return data
  },
  create:            async (body: Record<string, unknown>) => {
    const { data } = await http.post('/users', body)
    return data
  },
  update:            async (id: string, body: Record<string, unknown>) => {
    const { data } = await http.patch(`/users/${id}`, body)
    return data
  },
  remove:            async (id: string) => { await http.delete(`/users/${id}`) },
  deactivate:        async (id: string) => {
    const { data } = await http.patch(`/users/${id}/status`, { status: 'INACTIVE' })
    return data
  },
  reactivate:        async (id: string) => {
    const { data } = await http.patch(`/users/${id}/status`, { status: 'ACTIVE' })
    return data
  },
  assignRoles:       async (id: string, roles: string[]) => {
    const { data } = await http.put(`/users/${id}/roles`, { roles })
    return data
  },
  getSessions:       async (id: string) => {
    const { data } = await http.get(`/users/${id}/sessions`)
    return data
  },
  revokeSession:     async (userId: string, sessionId: string) => {
    await http.delete(`/users/${userId}/sessions/${sessionId}`)
  },
  revokeAllSessions: async (userId: string) => {
    await http.delete(`/users/${userId}/sessions`)
  },
  // MFA
  setupMfa:          async (id: string) => {
    const { data } = await http.post(`/users/${id}/mfa/setup`)
    return data
  },
  confirmMfa:        async (id: string, code: string) => {
    const { data } = await http.post(`/users/${id}/mfa/confirm`, { code })
    return data
  },
  disableMfa:        async (id: string, currentPassword: string) => {
    const { data } = await http.delete(`/users/${id}/mfa`, { data: { currentPassword } })
    return data
  },
  generateTemporaryPassword: async () => {
    const { data } = await http.post('/users/generate-temp-password')
    return data
  },
  // IP-based access restrictions
  getAllowedIps:     async (userId: string) => {
    const { data } = await http.get(`/users/${userId}/allowed-ips`)
    return data
  },
  addAllowedIp:      async (userId: string, body: { ipAddress: string; description?: string }) => {
    const { data } = await http.post(`/users/${userId}/allowed-ips`, body)
    return data
  },
  updateAllowedIp:   async (userId: string, ipId: string, body: Record<string, unknown>) => {
    const { data } = await http.patch(`/users/${userId}/allowed-ips/${ipId}`, body)
    return data
  },
  removeAllowedIp:   async (userId: string, ipId: string) => {
    await http.delete(`/users/${userId}/allowed-ips/${ipId}`)
  },
}

// ── Audit API ──────────────────────────────────────────────────────────────────
export const auditApi = {
  list: async (params: Record<string, unknown>) => {
    // Remove empty/null params — don't send eventType='' to backend
    const cleaned: Record<string, unknown> = {}
    for (const [k, v] of Object.entries(params)) {
      if (v !== '' && v !== null && v !== undefined) cleaned[k] = v
    }
    const { data } = await http.get('/audit', { params: cleaned })
    return data
  },
}

// ── Dashboard API ──────────────────────────────────────────────────────────────
export const dashboardApi = {
  get: async () => {
    const { data } = await http.get('/dashboard')
    return data
  },
}

// ── System API ─────────────────────────────────────────────────────────────────
export const systemApi = {
  health: async () => {
    const { data } = await http.get('/system/health')
    return data
  },
  metrics: async () => {
    const { data } = await http.get('/system/metrics')
    return data
  },
}
