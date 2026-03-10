import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import type { User } from '@/types';

interface AuthStore {
  user:               User | null;
  accessToken:        string | null;
  refreshToken:       string | null;
  accessTokenExpiry:  number | null;
  isAuthenticated:    boolean;
  setAuth:            (user: User, accessToken: string, refreshToken?: string, expiryMs?: number) => void;
  logout:             () => void;
  updateUser:         (patch: Partial<User>) => void;
  hasRole:            (role: string) => boolean;
  setAccessToken:     (token: string | null, expiryMs?: number) => void;
  /**
   * SECURITY: Check if access token is expired or about to expire
   * Returns true if token has less than 30 seconds remaining or is already expired
   */
  isTokenExpired:     () => boolean;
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
        // SECURITY: Calculate absolute expiry timestamp to survive serialization/deserialization
        const tokenExpiry = expiryMs ? Date.now() + expiryMs : null
        set({ user, accessToken, refreshToken, accessTokenExpiry: tokenExpiry, isAuthenticated: true })
      },

      logout: () => {
        // SECURITY: Clear all sensitive data
        set({
          user: null,
          accessToken: null,
          refreshToken: null,
          accessTokenExpiry: null,
          isAuthenticated: false,
        })
        // SECURITY: Also clear localStorage to ensure no stale tokens
        localStorage.removeItem('auth')
      },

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
        // SECURITY: Consider token expired if less than 30 seconds remaining
        // This prevents edge cases where token expires between request and response
        const timeRemaining = accessTokenExpiry - Date.now()
        return timeRemaining <= 30_000
      },
    }),
    {
      name: 'auth',
      // SECURITY: Only persist these keys (never persist sensitive data accidentally)
      partialize: (state) => ({
        user: state.user,
        accessToken: state.accessToken,
        refreshToken: state.refreshToken,
        accessTokenExpiry: state.accessTokenExpiry,
        isAuthenticated: state.isAuthenticated,
      }),
    }
  )
);
