import type { ReactNode } from 'react'
import { Box, Typography, Avatar, alpha } from '@mui/material'
import { TrendingUp, TrendingDown } from '@mui/icons-material'
import { motion } from 'framer-motion'
import { useTheme } from '@mui/material/styles'

// ─── StatusBadge ──────────────────────────────────────────────────────────────
interface StatusDef { label: string; color: string }
const STATUS_MAP: Record<string, StatusDef> = {
  ACTIVE:    { label: 'Active',    color: '#10b981' },
  INACTIVE:  { label: 'Inactive',  color: '#94a3b8' },
  SUSPENDED: { label: 'Suspended', color: '#f43f5e' },
  PENDING:   { label: 'Pending',   color: '#f59e0b' },
}

export function StatusBadge({ status }: { status: string }) {
  const s = STATUS_MAP[status] ?? STATUS_MAP['INACTIVE']!
  return (
    <Box component="span" sx={{
      display: 'inline-flex', alignItems: 'center', gap: 0.5,
      px: 1, py: 0.3, borderRadius: '6px',
      background: alpha(s.color, 0.12),
      border: `1px solid ${alpha(s.color, 0.25)}`,
      whiteSpace: 'nowrap',
    }}>
      <Box sx={{ width: 5, height: 5, borderRadius: '50%', background: s.color, flexShrink: 0 }} />
      <Typography sx={{ fontSize: '0.75rem', fontWeight: 600, color: s.color, lineHeight: 1.4 }}>
        {s.label}
      </Typography>
    </Box>
  )
}

// ─── RoleBadge ────────────────────────────────────────────────────────────────
const ROLE_MAP: Record<string, { color: string }> = {
  admin:   { color: '#a78bfa' },
  manager: { color: '#60a5fa' },
  user:    { color: '#34d399' },
}

export function RoleBadge({ role }: { role: string }) {
  const s = ROLE_MAP[role] ?? ROLE_MAP['user']!
  return (
    <Box component="span" sx={{
      display: 'inline-flex', alignItems: 'center',
      px: 1, py: 0.2, borderRadius: '6px',
      background: alpha(s.color, 0.12),
      border: `1px solid ${alpha(s.color, 0.2)}`,
    }}>
      <Typography sx={{ fontSize: '0.6875rem', fontWeight: 700, color: s.color, textTransform: 'uppercase', letterSpacing: '0.06em' }}>
        {role}
      </Typography>
    </Box>
  )
}

// ─── UserAvatar ───────────────────────────────────────────────────────────────
const GRADIENTS: [string, string][] = [
  ['#7c3aed','#4f46e5'], ['#0ea5e9','#0891b2'], ['#10b981','#059669'],
  ['#f59e0b','#d97706'], ['#f43f5e','#be185d'], ['#8b5cf6','#7c3aed'],
  ['#06b6d4','#0891b2'], ['#84cc16','#65a30d'],
]
function hashStr(s: string) {
  let h = 0
  for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) | 0
  return Math.abs(h)
}

export function UserAvatar({ firstName, lastName, size = 36 }: {
  firstName: string; lastName: string; size?: number
}) {
  const idx = hashStr(`${firstName}${lastName}`) % GRADIENTS.length
  const [from, to] = GRADIENTS[idx]!
  return (
    <Avatar sx={{
      width: size, height: size,
      background: `linear-gradient(135deg, ${from} 0%, ${to} 100%)`,
      fontSize: size * 0.35, fontWeight: 700,
      boxShadow: `0 2px 8px ${alpha(from, 0.35)}`,
    }}>
      {firstName[0]}{lastName[0]}
    </Avatar>
  )
}

// ─── GlassCard ────────────────────────────────────────────────────────────────
export function GlassCard({ children, sx = {}, ...rest }: {
  children: ReactNode; sx?: object; [key: string]: unknown
}) {
  const theme  = useTheme()
  const isDark = theme.palette.mode === 'dark'
  return (
    <Box sx={{
      p: 2.5,
      background: isDark ? 'rgba(13,15,28,0.8)' : theme.palette.background.paper,
      border: `1px solid ${isDark ? 'rgba(255,255,255,0.07)' : 'rgba(0,0,0,0.08)'}`,
      borderRadius: '14px',
      backdropFilter: isDark ? 'blur(12px)' : 'none',
      boxShadow: isDark ? 'none' : '0 1px 4px rgba(0,0,0,0.05)',
      ...sx,
    }} {...rest}>
      {children}
    </Box>
  )
}

// ─── SectionHeader ────────────────────────────────────────────────────────────
export function SectionHeader({ title, action }: { title: string; action?: ReactNode }) {
  return (
    <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', mb: 2 }}>
      <Typography sx={{ fontWeight: 700, fontSize: '0.9375rem', color: 'text.primary' }}>
        {title}
      </Typography>
      {action}
    </Box>
  )
}

// ─── StatCard ─────────────────────────────────────────────────────────────────
interface StatCardProps {
  label:   string
  value:   string | number
  icon:    ReactNode
  accent?: string
  change?: number
  delay?:  number
}
export function StatCard({ label, value, icon, accent, change, delay = 0 }: StatCardProps) {
  const theme  = useTheme()
  const isDark = theme.palette.mode === 'dark'
  const a      = accent ?? theme.palette.primary.main

  return (
    <motion.div
      initial={{ opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.3, delay }}
    >
      <Box sx={{
        p: 2.5,
        background: isDark ? 'rgba(13,15,28,0.8)' : '#fff',
        border: `1px solid ${isDark ? 'rgba(255,255,255,0.07)' : 'rgba(0,0,0,0.08)'}`,
        borderRadius: '14px',
        backdropFilter: isDark ? 'blur(12px)' : 'none',
        position: 'relative',
        overflow: 'hidden',
        transition: 'transform 0.2s, box-shadow 0.2s',
        '&:hover': {
          transform: 'translateY(-2px)',
          boxShadow: isDark
            ? `0 8px 32px ${alpha(a, 0.2)}`
            : `0 8px 24px ${alpha(a, 0.15)}`,
        },
      }}>
        {/* Accent glow blob */}
        <Box sx={{
          position: 'absolute', top: -20, right: -20,
          width: 80, height: 80, borderRadius: '50%',
          background: alpha(a, 0.15),
          filter: 'blur(24px)',
          pointerEvents: 'none',
        }} />
        <Box sx={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between' }}>
          <Box>
            <Typography sx={{ fontSize: '0.75rem', fontWeight: 700, color: 'text.disabled', textTransform: 'uppercase', letterSpacing: '0.08em', mb: 0.75 }}>
              {label}
            </Typography>
            <Typography sx={{ fontSize: '1.875rem', fontWeight: 800, color: 'text.primary', lineHeight: 1.1, letterSpacing: '-0.03em' }}>
              {value}
            </Typography>
            {change != null && (
              <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.4, mt: 0.75 }}>
                {change >= 0
                  ? <TrendingUp sx={{ fontSize: 13, color: 'success.main' }} />
                  : <TrendingDown sx={{ fontSize: 13, color: 'error.main' }} />}
                <Typography sx={{ fontSize: '0.75rem', color: change >= 0 ? 'success.main' : 'error.main', fontWeight: 700 }}>
                  {change >= 0 ? '+' : ''}{change}%
                </Typography>
              </Box>
            )}
          </Box>
          <Box sx={{
            p: 1.2, borderRadius: '12px',
            background: alpha(a, isDark ? 0.15 : 0.1),
            color: a, display: 'flex',
            '& .MuiSvgIcon-root': { fontSize: 22 },
          }}>
            {icon}
          </Box>
        </Box>
      </Box>
    </motion.div>
  )
}
