/**
 * Mock data generator — used for development/demo when backend is unavailable.
 * The real app uses api/index.ts (Axios against the Spring Boot backend).
 */
import type { User, AuditLog, Session, DashboardStats, PageResponse } from '@/types'

const FIRST    = ['James','Emma','Liam','Olivia','Noah','Ava','Oliver','Isabella','Elijah','Sophia','William','Mia','Benjamin','Charlotte','Lucas','Amelia','Henry','Harper','Alexander','Evelyn','Mason','Abigail','Logan','Emily']
const LAST     = ['Smith','Johnson','Williams','Brown','Jones','Garcia','Miller','Davis','Wilson','Taylor','Anderson','Thomas','Jackson','White','Harris','Martin','Thompson','Moore','Young','Lee','Walker','Hall','Allen','Wright']
const DOMAINS  = ['acme.io','techcorp.dev','nexus.ai','orbit.co','pulse.app','nova.tech']
const BROWSERS = ['Chrome 130','Safari 18','Firefox 131','Edge 130','Arc 1.61']
const OS_LIST  = ['macOS 15','iOS 18','Windows 11','Android 15','Ubuntu 24.04']

let _counter = 0
function uid() { return `mock-${++_counter}-${Math.random().toString(36).slice(2)}` }
const pick = <T>(arr: T[]): T => arr[Math.floor(Math.random() * arr.length)]!
const ago  = (days: number) => new Date(Date.now() - days * 86_400_000).toISOString()
const ip   = () => `${Math.floor(Math.random()*220)+10}.${Math.floor(Math.random()*255)}.${Math.floor(Math.random()*255)}.${Math.floor(Math.random()*254)+1}`

let _users: User[] = []

function buildUsers(): User[] {
  return Array.from({ length: 48 }, (_, i) => {
    const first = FIRST[i % FIRST.length]!
    const last  = LAST[i % LAST.length]!
    const roles = i === 0 ? ['admin'] : i < 3 ? ['admin','manager'] : i < 8 ? ['manager'] : ['user']
    return {
      id: uid(),
      username: `${first.toLowerCase()}.${last.toLowerCase()}${i > 0 ? i : ''}`,
      email: `${first.toLowerCase()}.${last.toLowerCase()}${i > 0 ? i : ''}@${pick(DOMAINS)}`,
      firstName: first, lastName: last,
      phone: i % 3 === 0 ? `+1-555-${String(1000 + i).padStart(4,'0')}` : undefined,
      status: (['ACTIVE','ACTIVE','ACTIVE','INACTIVE','SUSPENDED'] as const)[i % 5]!,
      emailVerified: i % 4 !== 0,
      mfaEnabled: i % 3 === 0,
      roles: roles as ('admin' | 'manager' | 'user')[],
      lastLoginAt: i % 5 !== 0 ? ago(Math.random() * 10) : undefined,
      lastLoginIp: i % 5 !== 0 ? ip() : undefined,
      failedAttempts: i % 7 === 0 ? Math.floor(Math.random() * 3) : 0,
      createdAt: ago(30 + i * 2), updatedAt: ago(i),
      timezone: 'UTC', mustChangePassword: i % 15 === 0,
    }
  })
}

export function mockUsers(): User[] {
  if (!_users.length) _users = buildUsers()
  return _users
}

export function mockPage<T>(items: T[], page: number, size: number): PageResponse<T> {
  const start = page * size
  return {
    content: items.slice(start, start + size),
    totalElements: items.length,
    totalPages: Math.ceil(items.length / size),
    page, size,
  }
}

export function mockSessions(userId: string): Session[] {
  return Array.from({ length: 2 + Math.floor(Math.random() * 3) }, (_, i) => ({
    id: uid(), userId,
    deviceName: ['MacBook Pro','iPhone 16','Dell XPS'][i % 3]!,
    deviceType: ['desktop','mobile','desktop'][i % 3]!,
    browser: pick(BROWSERS), os: pick(OS_LIST),
    ipAddress: ip(), country: 'United States', city: 'New York',
    isCurrent: i === 0, isTrusted: i === 0,
    lastActivityAt: ago(i * 0.5),
    expiresAt: new Date(Date.now() + 7 * 86_400_000).toISOString(),
    createdAt: ago(i * 2),
  }))
}

export function mockAuditLogs(): AuditLog[] {
  const events = ['USER_LOGIN','USER_LOGOUT','USER_CREATED','USER_UPDATED','PASSWORD_CHANGED','ROLE_ASSIGNED','MFA_ENABLED','SESSION_REVOKED','LOGIN_FAILED']
  const users  = mockUsers().slice(0, 10)
  return Array.from({ length: 200 }, (_, i) => {
    const user    = pick(users)
    const event   = pick(events)
    const success = event !== 'LOGIN_FAILED' || Math.random() > 0.3
    return {
      id: uid(), eventType: event,
      entityType: 'User', entityId: user.id,
      actorId: user.id, actorUsername: user.username, actorIp: ip(),
      success, failureReason: success ? undefined : 'Invalid credentials',
      severity: (success ? 'INFO' : event === 'LOGIN_FAILED' ? 'WARNING' : 'ERROR') as 'INFO' | 'WARNING' | 'ERROR' | 'CRITICAL',
      createdAt: ago(i * 0.05),
    }
  })
}

export function mockDashboard(): DashboardStats {
  const users = mockUsers()
  const active  = users.filter(u => u.status === 'ACTIVE').length
  const mfaOn   = users.filter(u => u.mfaEnabled).length
  return {
    totalUsers: users.length, activeUsers: active,
    newUsersToday: 3, mfaAdoption: Math.round(mfaOn / users.length * 100),
    activeSessions: 17, failedLogins: 4, securityScore: 82,
    userGrowth: Array.from({ length: 30 }, (_, i) => ({
      date: ago(29 - i).split('T')[0]!,
      users: 20 + i * 1.2 + Math.random() * 3,
    })),
    loginActivity: Array.from({ length: 24 }, (_, h) => ({
      hour: `${String(h).padStart(2,'0')}:00`,
      logins: h >= 8 && h <= 18 ? 15 + Math.random() * 25 : 1 + Math.random() * 5,
      failures: Math.floor(Math.random() * 3),
    })),
    roleDistribution: [
      { name: 'Users',    value: users.filter(u => u.roles.includes('user') && !u.roles.includes('admin') && !u.roles.includes('manager')).length, color: '#10b981' },
      { name: 'Managers', value: users.filter(u => u.roles.includes('manager')).length, color: '#60a5fa' },
      { name: 'Admins',   value: users.filter(u => u.roles.includes('admin')).length, color: '#a78bfa' },
    ],
  }
}

// Re-export mfaSetupResponse for dev testing
export function mockMfaSetup(): { secret: string; qrCodeUrl: string; backupCodes: string[] } {
  const secret = 'JBSWY3DPEHPK3PXP'
  return {
    secret,
    qrCodeUrl: `otpauth://totp/SuSwagatam:demo@acme.io?secret=${secret}&issuer=SuSwagatam&algorithm=SHA1&digits=6&period=30`,
    backupCodes: Array.from({ length: 8 }, () => {
      const r = () => Math.floor(Math.random() * 0xFFFF).toString(16).toUpperCase().padStart(4, '0')
      return `${r()}-${r()}-${r()}`
    }),
  }
}
