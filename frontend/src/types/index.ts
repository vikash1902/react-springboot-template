export type UserStatus = 'ACTIVE' | 'INACTIVE' | 'SUSPENDED' | 'PENDING'
export type RoleName   = 'admin' | 'manager' | 'user'
export type Severity   = 'INFO' | 'WARNING' | 'ERROR' | 'CRITICAL'
export type ColorMode  = 'dark' | 'light'

// ── Core entities ─────────────────────────────────────────────────────────────

export interface User {
  id:                 string
  username:           string
  email:              string
  firstName:          string
  lastName:           string
  phone?:             string
  status:             UserStatus
  emailVerified:      boolean
  mfaEnabled:         boolean
  roles:              RoleName[]
  lastLoginAt?:       string
  lastLoginIp?:       string
  failedAttempts:     number
  createdAt:          string
  updatedAt:          string
  timezone:           string
  mustChangePassword: boolean
}

export interface Session {
  id:             string
  userId:         string
  deviceName?:    string
  deviceType?:    string
  browser?:       string
  os?:            string
  ipAddress:      string
  country?:       string
  city?:          string
  isCurrent:      boolean
  isTrusted:      boolean
  lastActivityAt: string
  expiresAt:      string
  createdAt:      string
}

export interface AllowedIp {
  id:         string
  ipAddress:  string
  description?: string
  isActive:   boolean
  createdAt:  string
  lastUsedAt?: string
}

export interface AuditLog {
  id:             string
  eventType:      string
  entityType:     string
  entityId?:      string
  actorId?:       string
  actorUsername?: string
  actorIp?:       string
  success:        boolean
  failureReason?: string
  severity:       Severity
  createdAt:      string
}

export interface DashboardStats {
  totalUsers:       number
  activeUsers:      number
  newUsersToday:    number
  mfaAdoption:      number
  activeSessions:   number
  failedLogins:     number
  securityScore:    number
  userGrowth:       UserGrowthPoint[]
  loginActivity:    LoginActivityPoint[]
  roleDistribution: RoleDistributionItem[]
}

export interface UserGrowthPoint {
  date:  string
  users: number
}

export interface LoginActivityPoint {
  hour:     string
  logins:   number
  failures: number
}

export interface RoleDistributionItem {
  name:  string
  value: number
  color: string
}

// ── API shapes ────────────────────────────────────────────────────────────────

export interface PageResponse<T> {
  content:       T[]
  totalElements: number
  totalPages:    number
  page:          number
  size:          number
}

export interface CreateUserRequest {
  username:           string
  email:              string
  password:           string
  firstName:          string
  lastName:           string
  phone?:             string
  roles:              RoleName[]
  mustChangePassword: boolean
}

export interface UpdateUserRequest {
  firstName?: string
  lastName?:  string
  phone?:     string
  timezone?:  string
}

export interface AuthResponse {
  mfaRequired:   boolean
  mfaToken?:     string
  accessToken?:  string
  refreshToken?: string
  expiresIn:     number
  user?:         User
}

export interface ApiError {
  status:    number
  code:      string
  message:   string
  timestamp: string
  path:      string
}
