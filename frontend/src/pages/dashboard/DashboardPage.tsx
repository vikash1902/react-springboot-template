import Grid from '@mui/material/Grid'
import { Box, Typography, Skeleton, Alert } from '@mui/material'
import {
  PeopleOutlined, CheckCircleOutlined, SecurityOutlined,
  DevicesOutlined, WarningAmberOutlined, TrendingUpOutlined,
} from '@mui/icons-material'
import {
  AreaChart, Area, BarChart, Bar, PieChart, Pie, Cell,
  XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid,
} from 'recharts'
import { useQuery } from '@tanstack/react-query'
import { useTheme } from '@mui/material/styles'
import { motion } from 'framer-motion'
import { format, parseISO, isValid } from 'date-fns'
import { dashboardApi, userApi } from '@/api'
import { StatCard, SectionHeader, UserAvatar, StatusBadge, GlassCard } from '@/components/common'
import type { ReactNode } from 'react'
import type { DashboardStats } from '@/types'

function ChartCard({ title, children, delay = 0 }: {
  title: string; children: ReactNode; delay?: number
}) {
  return (
    <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.35, delay }}>
      <GlassCard>
        <Typography sx={{ fontWeight: 700, fontSize: '0.9375rem', color: 'text.primary', mb: 2.5 }}>
          {title}
        </Typography>
        {children}
      </GlassCard>
    </motion.div>
  )
}

/** Safe date formatter — returns fallback if date string is invalid */
function safeDateLabel(d: unknown, fmt: string, fallback = ''): string {
  try {
    const date = parseISO(String(d))
    return isValid(date) ? format(date, fmt) : fallback
  } catch {
    return fallback
  }
}

export default function DashboardPage() {
  const theme  = useTheme()
  const isDark = theme.palette.mode === 'dark'
  const accent = theme.palette.primary.main

  const tooltipStyle = {
    contentStyle: {
      background: theme.palette.background.paper,
      border: `1px solid ${isDark ? 'rgba(255,255,255,0.08)' : 'rgba(0,0,0,0.08)'}`,
      borderRadius: 10,
      fontSize: 13,
      color: theme.palette.text.primary,
    },
    labelStyle: { color: theme.palette.text.secondary, fontWeight: 600, marginBottom: 4 },
  }

  const { data: stats, isLoading, isError, error } = useQuery<DashboardStats>({
    queryKey: ['dashboard'],
    queryFn: dashboardApi.get,
    staleTime: 30_000,
    retry: 2,
  })

  const { data: recentUsers, isLoading: usersLoading } = useQuery({
    queryKey: ['users', { page: 0, size: 5 }],
    queryFn: () => userApi.list({ page: 0, size: 5 }),
  })

  if (isLoading) {
    return (
      <Grid container spacing={2}>
        {Array.from({ length: 6 }).map((_, i) => (
          <Grid key={i} size={{ xs: 12, sm: 6, md: 4 }}>
            <Skeleton variant="rounded" height={110} sx={{ borderRadius: '14px' }} />
          </Grid>
        ))}
      </Grid>
    )
  }

  if (isError || !stats) {
    return (
      <Alert severity="error" sx={{ borderRadius: '12px' }}>
        Failed to load dashboard data.{' '}
        {error instanceof Error ? error.message : 'Please try refreshing.'}
      </Alert>
    )
  }

  const s: DashboardStats = stats
  const scoreColor =
    s.securityScore >= 90 ? theme.palette.success.main
    : s.securityScore >= 70 ? theme.palette.warning.main
    : theme.palette.error.main

  const statCards = [
    { label: 'Total Users',     value: s.totalUsers,             icon: <PeopleOutlined />,       change: 8,  accent },
    { label: 'Active Users',    value: s.activeUsers,            icon: <CheckCircleOutlined />,  change: 5,  accent: theme.palette.success.main },
    { label: 'New Today',       value: s.newUsersToday,          icon: <TrendingUpOutlined />,   change: 12, accent: theme.palette.info.main },
    { label: 'MFA Adoption',    value: `${s.mfaAdoption}%`,     icon: <SecurityOutlined />,     change: 3,  accent: '#a78bfa' },
    { label: 'Active Sessions', value: s.activeSessions,         icon: <DevicesOutlined />,                 accent: '#60a5fa' },
    { label: 'Security Score',  value: `${s.securityScore}/100`, icon: <WarningAmberOutlined />,            accent: scoreColor },
  ]

  return (
    <Box>
      {/* Stat cards */}
      <Grid container spacing={2} sx={{ mb: 3 }}>
        {statCards.map((card, i) => (
          <Grid key={card.label} size={{ xs: 12, sm: 6, md: 4 }}>
            <StatCard {...card} delay={i * 0.05} />
          </Grid>
        ))}
      </Grid>

      {/* Charts row 1 */}
      <Grid container spacing={2} sx={{ mb: 3 }}>
        <Grid size={{ xs: 12, md: 8 }}>
          <ChartCard title="User Growth — Last 30 Days" delay={0.3}>
            <ResponsiveContainer width="100%" height={220}>
              <AreaChart data={s.userGrowth} margin={{ top: 4, right: 8, bottom: 0, left: -20 }}>
                <defs>
                  <linearGradient id="grad-users" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%"  stopColor={accent} stopOpacity={isDark ? 0.3 : 0.2} />
                    <stop offset="95%" stopColor={accent} stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid
                  strokeDasharray="3 3"
                  stroke={isDark ? 'rgba(255,255,255,0.04)' : 'rgba(0,0,0,0.06)'}
                  vertical={false}
                />
                <XAxis
                  dataKey="date"
                  tick={{ fill: theme.palette.text.disabled, fontSize: 11 }}
                  tickLine={false}
                  axisLine={false}
                  tickFormatter={d => safeDateLabel(d, 'MMM d', String(d))}
                  interval={Math.max(1, Math.floor((s.userGrowth?.length ?? 1) / 5))}
                />
                <YAxis
                  tick={{ fill: theme.palette.text.disabled, fontSize: 11 }}
                  tickLine={false}
                  axisLine={false}
                  allowDecimals={false}
                />
                <Tooltip
                  {...tooltipStyle}
                  labelFormatter={d => safeDateLabel(d, 'MMM d, yyyy', String(d))}
                />
                <Area
                  type="monotone"
                  dataKey="users"
                  stroke={accent}
                  strokeWidth={2}
                  fill="url(#grad-users)"
                  dot={false}
                  activeDot={{ r: 4, fill: accent, strokeWidth: 0 }}
                />
              </AreaChart>
            </ResponsiveContainer>
          </ChartCard>
        </Grid>

        <Grid size={{ xs: 12, md: 4 }}>
          <ChartCard title="Role Distribution" delay={0.35}>
            <Box sx={{ display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
              <ResponsiveContainer width="100%" height={160}>
                <PieChart>
                  <Pie
                    data={s.roleDistribution}
                    cx="50%" cy="50%"
                    innerRadius={50} outerRadius={72}
                    paddingAngle={3}
                    dataKey="value"
                    stroke="none"
                  >
                    {s.roleDistribution.map((d, i) => (
                      <Cell key={i} fill={d.color} />
                    ))}
                  </Pie>
                  <Tooltip {...tooltipStyle} />
                </PieChart>
              </ResponsiveContainer>
              <Box sx={{ display: 'flex', gap: 2, flexWrap: 'wrap', justifyContent: 'center' }}>
                {s.roleDistribution.map(d => (
                  <Box key={d.name} sx={{ display: 'flex', alignItems: 'center', gap: 0.75 }}>
                    <Box sx={{ width: 8, height: 8, borderRadius: '50%', background: d.color }} />
                    <Typography sx={{ fontSize: '0.75rem', color: 'text.secondary' }}>{d.name}</Typography>
                    <Typography sx={{ fontSize: '0.75rem', fontWeight: 700, color: 'text.primary' }}>{d.value}</Typography>
                  </Box>
                ))}
              </Box>
            </Box>
          </ChartCard>
        </Grid>
      </Grid>

      {/* Charts row 2 */}
      <Grid container spacing={2}>
        <Grid size={{ xs: 12, md: 7 }}>
          <ChartCard title="Login Activity — Today" delay={0.4}>
            <ResponsiveContainer width="100%" height={180}>
              <BarChart
                data={s.loginActivity.filter((_, i) => i % 2 === 0)}
                margin={{ top: 4, right: 8, bottom: 0, left: -20 }}
              >
                <CartesianGrid
                  strokeDasharray="3 3"
                  stroke={isDark ? 'rgba(255,255,255,0.04)' : 'rgba(0,0,0,0.05)'}
                  vertical={false}
                />
                <XAxis
                  dataKey="hour"
                  tick={{ fill: theme.palette.text.disabled, fontSize: 11 }}
                  tickLine={false}
                  axisLine={false}
                />
                <YAxis
                  tick={{ fill: theme.palette.text.disabled, fontSize: 11 }}
                  tickLine={false}
                  axisLine={false}
                  allowDecimals={false}
                />
                <Tooltip {...tooltipStyle} />
                <Bar dataKey="logins"   fill={accent}                   radius={[3,3,0,0]} opacity={0.85} />
                <Bar dataKey="failures" fill={theme.palette.error.main} radius={[3,3,0,0]} opacity={0.75} />
              </BarChart>
            </ResponsiveContainer>
          </ChartCard>
        </Grid>

        <Grid size={{ xs: 12, md: 5 }}>
          <motion.div
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.35, delay: 0.45 }}
          >
            <GlassCard>
              <SectionHeader title="Recent Users" />
              {usersLoading
                ? Array.from({ length: 5 }).map((_, i) => (
                    <Skeleton key={i} height={44} sx={{ mb: 0.5 }} />
                  ))
                : (recentUsers?.content ?? []).map((user: {
                    id: string; firstName: string; lastName: string;
                    email: string; status: string;
                  }) => (
                  <Box
                    key={user.id}
                    sx={{
                      display: 'flex', alignItems: 'center', gap: 1.5, py: 1,
                      borderBottom: `1px solid ${isDark ? 'rgba(255,255,255,0.04)' : 'rgba(0,0,0,0.05)'}`,
                      '&:last-child': { borderBottom: 'none' },
                    }}
                  >
                    <UserAvatar firstName={user.firstName} lastName={user.lastName} size={32} />
                    <Box sx={{ flex: 1, minWidth: 0 }}>
                      <Typography sx={{ fontSize: '0.8125rem', fontWeight: 600, color: 'text.primary', lineHeight: 1.3 }}>
                        {user.firstName} {user.lastName}
                      </Typography>
                      <Typography sx={{ fontSize: '0.6875rem', color: 'text.disabled', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                        {user.email}
                      </Typography>
                    </Box>
                    <StatusBadge status={user.status} />
                  </Box>
                ))
              }
            </GlassCard>
          </motion.div>
        </Grid>
      </Grid>
    </Box>
  )
}
