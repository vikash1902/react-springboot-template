# Session Management & Token Refresh Review

## Executive Summary

The authentication system has a token refresh mechanism in place, but there are **3 critical issues** causing sessions to get stuck on the post-login screen when the access token expires:

1. **Queued requests are never retried after token refresh** - The refresh queue is populated but never consumed
2. **No proactive token refresh** - The system only refreshes on-demand when a 401 is received
3. **Missing error handling on protected routes** - Post-login pages don't handle 401 gracefully

---

## Current Architecture

### Backend (Working Correctly ✓)

**Token Configuration:**
- Access Token: 15 minutes
- Refresh Token: 7 days
- Token Rotation: Enabled (old token revoked on refresh)
- Storage: Refresh tokens stored as SHA-256 hash in database

**Endpoints:**
- `POST /auth/login` → Returns `accessToken`, `refreshToken`, `expiryMs`
- `POST /auth/refresh` → Takes refresh token, returns new access token + new refresh token
- `POST /auth/logout` → Revokes refresh token

### Frontend (Issues Found ❌)

**Files Involved:**
- `frontend/src/store/auth.ts` - Auth state management
- `frontend/src/api/index.ts` - Axios interceptor with refresh logic
- `frontend/src/components/auth/ProtectedRoute.tsx` - Route guard
- `frontend/src/pages/auth/ForcePasswordChangePage.tsx` - Post-login screen
- `frontend/src/App.tsx` - App initialization

---

## Issue #1: Queued Requests Never Retry ❌

**Location:** `frontend/src/api/index.ts` lines 78-96

**Problem:** When multiple requests get a 401 while token refresh is in progress:
1. First request triggers `refreshAccessToken()`
2. Subsequent requests are queued in `refreshQueue`
3. ✗ **The queue items are never executed** - no code calls them after token refresh completes

**Current Code:**
```typescript
// Line 78-96
} else {
  // Refresh is in progress, queue this request
  return new Promise(resolve => {
    refreshQueue.push((newAccessToken: string) => {
      if (originalConfig) {
        originalConfig.headers.Authorization = `Bearer ${newAccessToken}`
        resolve(http(originalConfig))  // ← This callback is never called!
      }
    })
  })
}
```

**Impact:** 
- If ForcePasswordChangePage makes a request when token is about to expire, and simultaneously the token expires:
  - ✗ Request gets queued but never retried
  - ✗ User sees loading spinner indefinitely
  - ✗ Forces page reload

---

## Issue #2: No Proactive Token Refresh ❌

**Problem:** Token refresh only happens when a 401 error is received, which means:
- If user is idle on ForcePasswordChangePage when token expires → Session becomes invalid
- If a background operation fails with 401 → User doesn't know why they're stuck
- No warning before token expires

**Scenario:**
1. User logs in at 00:00 (access token expires at 00:15)
2. User lands on ForcePasswordChangePage
3. User takes 16 minutes to fill out the form and submit
4. Access token is now expired
5. Password change request fails with 401 (but queue bug prevents retry)
6. ✗ User sees error/loading state, doesn't know why

**Missing Feature:** Token refresh should happen:
- **Proactively:** Set up a timer to refresh token at 80% of expiry time (12 minutes)
- **On app focus:** Resume app after sleep → refresh token
- **On visibility change:** When tab becomes visible again

---

## Issue #3: Missing Error Recovery on Protected Routes ❌

**Problem:** `ProtectedRoute` component doesn't handle token expiration gracefully

**Current Code:**
```typescript
// ProtectedRoute.tsx
if (!isAuthenticated) {
  return <Navigate to="/login" state={{ from: location }} replace />
}
```

**Issue:** The component only checks `isAuthenticated` flag (sync check), but if:
- Token is stored in browser but expired in server
- User is visiting the app after a session expires
- ✗ The component won't detect the expired token until an API call fails

**Missing:** Should validate token expiration on route mount or use a token validation endpoint

---

## Issue #4: ForcePasswordChangePage API Errors Not Handled ❌

**Location:** `frontend/src/pages/auth/ForcePasswordChangePage.tsx`

**Problem:** The password change mutation doesn't handle token-related errors specially

**Current Code:**
```typescript
// Lines 50-56
const changePwMut = useMutation({
  mutationFn: (d: PwForm) => authApi.changePassword(d.current, d.next),
  onSuccess: () => {
    updateUser({ mustChangePassword: false })
    enqueueSnackbar('Password updated successfully! Redirecting...', { variant: 'success' })
    setTimeout(() => navigate('/dashboard'), 1500)
  },
  onError: (e: Error) => enqueueSnackbar(e.message, { variant: 'error' }),  // ← Generic error
})
```

**Issue:** 
- If token expires and refresh fails → User sees generic error message
- No redirect to login on persistent 401 (only happens in axios interceptor)
- User might be stuck on the modal indefinitely with an error message

---

## Token Refresh Flow Diagram

```
Current (Broken):
┌─────────────────────────────────────────────────────────────────┐
│ User submits form on ForcePasswordChangePage                    │
└──────────────────┬──────────────────────────────────────────────┘
                   │
                   ▼
        ┌──────────────────────┐
        │ Request interceptor  │
        │ Attaches access token│
        └──────────┬───────────┘
                   │
                   ▼
        ┌──────────────────────┐
        │ POST /auth/change-pw │────► Server returns 401
        │                      │      (token expired)
        └──────────┬───────────┘
                   │
                   ▼
        ┌──────────────────────┐
        │ Response interceptor │
        │ (401 error detected) │
        └──────────┬───────────┘
                   │
                   ▼
        ┌──────────────────────┐
        │ Refresh token        │
        │ Set isRefreshing=true│
        └──────────┬───────────┘
                   │
                   ▼
        ┌──────────────────────┐
        │ awaiting: new token  │────► Token successfully refreshed
        └──────────┬───────────┘
                   │
                   ▼ (Bug: Queue never executed!)
        ✗ STUCK: Original request never retried
        
Desired (Fixed):
                   │
                   ├──► Process refresh queue ✓
                   │    - Execute queued requests ✓
                   │    - Retry original request ✓
                   ▼
        ┌──────────────────────┐
        │ POST /auth/change-pw │────► Success
        │ (with new token)     │
        └──────────┬───────────┘
                   │
                   ▼
        ┌──────────────────────┐
        │ Show success snackbar│
        │ Redirect to dashboard│
        └──────────────────────┘
```

---

## Recommendations

### Critical Fixes (Do First)

#### 1. Fix Queued Request Retry Logic
**File:** `frontend/src/api/index.ts`

The refresh queue callback logic needs to be executed after token refresh completes:

```typescript
// After successful refresh, process queue
if (newAccessToken && originalConfig) {
  // First, flush the queue with the new token
  while (refreshQueue.length > 0) {
    const queuedCallback = refreshQueue.shift()
    queuedCallback?.(newAccessToken)
  }
  // Then retry the original request
  originalConfig.headers.Authorization = `Bearer ${newAccessToken}`
  return http(originalConfig)
}
```

#### 2. Add Token Expiration Validation on App Load
**File:** `frontend/src/App.tsx` (in `ThemedApp` component)

Add a `useEffect` that checks token validity on app mount:

```typescript
useEffect(() => {
  // On app mount, validate stored token against server
  const validateSession = async () => {
    try {
      await authApi.me()  // This endpoint validates the access token
    } catch (e) {
      // If 401, refresh token might still be valid
      // The axios interceptor will handle the refresh
    }
  }
  
  if (isAuthenticated && accessToken) {
    validateSession()
  }
}, [isAuthenticated])
```

#### 3. Implement Proactive Token Refresh
**File:** `frontend/src/store/auth.ts` and `frontend/src/App.tsx`

Add a refresh timer that triggers before token actually expires:

```typescript
// In ThemedApp component useEffect:
useEffect(() => {
  if (!accessToken || !expiryMs) return

  // Refresh at 80% of token lifetime (e.g., 12 min for 15 min token)
  const timeUntilRefresh = (expiryMs * 0.8)
  
  const timer = setTimeout(() => {
    refreshAccessToken()  // Call the refresh function
  }, timeUntilRefresh)

  return () => clearTimeout(timer)
}, [accessToken, expiryMs])
```

**Note:** The `expiryMs` needs to be stored in the auth store first.

#### 4. Handle 401 on Protected Routes Gracefully
**File:** `frontend/src/components/auth/ProtectedRoute.tsx`

Add token validation before rendering protected content:

```typescript
const [isValidating, setIsValidating] = useState(true)
const [isTokenValid, setIsTokenValid] = useState(true)

useEffect(() => {
  // Validate token with server on route mount
  const validate = async () => {
    try {
      await authApi.me()
      setIsTokenValid(true)
    } catch (e) {
      // Token is invalid, let the interceptor handle the redirect
      setIsTokenValid(false)
    } finally {
      setIsValidating(false)
    }
  }

  if (isAuthenticated) {
    validate()
  } else {
    setIsValidating(false)
  }
}, [isAuthenticated])

if (isValidating) {
  return <LoadingSpinner />  // Show loading while validating
}

if (!isTokenValid) {
  return <Navigate to="/login" replace />
}
```

### Important: Backend Response Required

For improvements to work, the backend's `POST /auth/refresh` endpoint should return:
- ✓ `newAccessToken` 
- ✓ `refreshToken` (new rotated token)
- ✓ `expiryMs` (milliseconds until new access token expires)
- ✓ `user` (updated user data if changed)

Currently, verify `application-dev.yml` and `application-prod.yml` include `expiryMs` in the refresh response:
```yaml
jwt:
  access-token-expiry: 900000
  refresh-token-expiry: 604800000
```

---

## Testing Checklist

After implementing fixes:

- [ ] **Test 1: Token expires mid-request**
  1. Log in, get access token (expires in 15 min)
  2. Wait 15 minutes
  3. Make any API request
  4. Verify: Request automatically retries with new token (no error to user)

- [ ] **Test 2: Token expires while on ForcePasswordChangePage**
  1. Log in with new user (lands on password change page)
  2. Wait 15 minutes
  3. Fill form slowly (total time > 15 min)
  4. Submit form
  5. Verify: Password change succeeds (token auto-refreshed)

- [ ] **Test 3: Refresh token expires**
  1. Set refresh token expiry to 1 minute (dev only)
  2. Log in, wait 1 minute
  3. Wait >15 seconds after access token expiry
  4. Make API request
  5. Verify: Redirected to login (refresh token invalid)

- [ ] **Test 4: Multiple concurrent requests while token expired**
  1. Log in
  2. Wait 15 minutes
  3. Trigger 5 API requests simultaneously
  4. Verify: All 5 requests eventually succeed (queue processed)

- [ ] **Test 5: App tab regains focus after sleep**
  1. Log in
  2. Wait >15 minutes with tab sleeping
  3. Click on tab to refocus
  4. Go to dashboard
  5. Verify: Dashboard loads (proactive refresh or validates token)

---

## Impact Assessment

| Issue | Severity | Impact | Current Workaround |
|-------|----------|--------|-------------------|
| Queued requests never retry | **CRITICAL** | User gets stuck indefinitely on any page during token refresh | Force page reload |
| No proactive refresh | **HIGH** | Users on slow forms (like password change) get 401 after 15min | Manually refresh before 15min |
| No post-login auth check | **MEDIUM** | If session invalidated server-side, UI doesn't know until next API call | Reload page to detect logout |
| ForcePasswordChangePage error handling | **MEDIUM** | Confusing error messages if token refresh fails between pages | Reload page |

---

## Summary

The token refresh mechanism exists but has a **fatal bug**: the refresh queue is populated but never consumed. This causes concurrent requests during token refresh to hang indefinitely. Combined with the lack of proactive token refresh and error recovery, users get stuck on post-login screens.

**Priority Implementation Order:**
1. Fix token refresh queue execution (1-2 hours)
2. Add proactive token refresh timer (1 hour)
3. Add POST-route token validation (1 hour)
4. Improve error handling on protected routes (1 hour)

**Total Estimated Fix Time:** 4-5 hours
