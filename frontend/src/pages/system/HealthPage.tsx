import { useEffect, useState } from 'react'
import {
  Box, Card, CardContent, CardHeader, Grid, LinearProgress, Typography,
  Alert, CircularProgress, Button, Chip, Stack, alpha, useTheme,
} from '@mui/material'
import {
  RefreshRounded, StorageRounded, MemoryRounded, SpeedRounded,
  CheckCircleRounded, ErrorRounded, NetworkPingRounded, DesktopWindowsRounded,
} from '@mui/icons-material'
import { motion, AnimatePresence } from 'framer-motion'
import { useMutation } from '@tanstack/react-query'
import { systemApi } from '@/api'

interface HealthStatus {
  status: string
  components: Record<string, unknown>
}

interface SystemMetrics {
  uptimeSeconds: number
  cpuTimeSeconds: number
  heapUsedMb: number
  heapMaxMb: number
  nonHeapUsedMb: number
  heapUsagePercent: number
  threadCount: number
  peakThreadCount: number
  availableProcessors: number
  javaVersion: string
  osName: string
  osVersion: string
}

function formatDuration(seconds: number): string {
  const days = Math.floor(seconds / 86400)
  const hours = Math.floor((seconds % 86400) / 3600)
  const mins = Math.floor((seconds % 3600) / 60)
  const secs = seconds % 60
  
  const parts = []
  if (days > 0) parts.push(`${days}d`)
  if (hours > 0) parts.push(`${hours}h`)
  if (mins > 0) parts.push(`${mins}m`)
  if (secs > 0 || parts.length === 0) parts.push(`${secs}s`)
  
  return parts.join(' ')
}

function MetricCard({
  title, value, unit, icon, color, delay,
}: {
  title: string
  value: string | number
  unit?: string
  icon: React.ReactNode
  color: string
  delay: number
}) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay }}
    >
      <Card
        sx={{
          height: '100%',
          background: `linear-gradient(135deg, ${alpha(color, 0.05)}, ${alpha(color, 0.02)})`,
          border: `1px solid ${alpha(color, 0.1)}`,
          backdropFilter: 'blur(10px)',
        }}
      >
        <CardContent sx={{ textAlign: 'center' }}>
          <Box sx={{ color, mb: 1, display: 'flex', justifyContent: 'center' }}>
            {icon}
          </Box>
          <Typography variant="caption" sx={{ color: 'text.secondary', display: 'block', mb: 1 }}>
            {title}
          </Typography>
          <Typography
            variant="h6"
            sx={{
              fontWeight: 700,
              color: 'text.primary',
              wordBreak: 'break-word',
            }}
          >
            {value}{unit && <span style={{ fontSize: '0.875em', marginLeft: 4 }}>{unit}</span>}
          </Typography>
        </CardContent>
      </Card>
    </motion.div>
  )
}

function HealthComponentItem({
  name, status, details,
}: {
  name: string
  status: string
  details?: Record<string, unknown>
}) {
  const isHealthy = status === 'UP'
  const statusColor = isHealthy ? '#10b981' : '#ef4444'
  const statusIcon = isHealthy ? <CheckCircleRounded /> : <ErrorRounded />

  return (
    <Box
      sx={{
        p: 2,
        borderRadius: 1.5,
        border: `1px solid ${alpha(statusColor, 0.3)}`,
        background: alpha(statusColor, 0.05),
        display: 'flex',
        alignItems: 'center',
        gap: 2,
      }}
    >
      <Box sx={{ color: statusColor, display: 'flex' }}>
        {statusIcon}
      </Box>
      <Box sx={{ flex: 1 }}>
        <Typography variant="body2" sx={{ fontWeight: 600, color: 'text.primary' }}>
          {name}
        </Typography>
        {details && Object.keys(details).length > 0 && (
          <Typography variant="caption" sx={{ color: 'text.secondary', display: 'block', mt: 0.5 }}>
            {JSON.stringify(details).substring(0, 100)}...
          </Typography>
        )}
      </Box>
      <Chip
        label={status}
        size="small"
        sx={{
          bgcolor: alpha(statusColor, 0.15),
          color: statusColor,
          fontWeight: 600,
          border: `1px solid ${alpha(statusColor, 0.3)}`,
        }}
      />
    </Box>
  )
}

export default function HealthPage() {
  const theme = useTheme()
  const isDark = theme.palette.mode === 'dark'
  const accent = theme.palette.primary.main

  const [health, setHealth] = useState<HealthStatus | null>(null)
  const [metrics, setMetrics] = useState<SystemMetrics | null>(null)
  const [lastUpdated, setLastUpdated] = useState<string>('')

  const healthMutation = useMutation({
    mutationFn: () => systemApi.health(),
    onSuccess: (data) => {
      setHealth(data)
      setLastUpdated(new Date().toLocaleTimeString())
    },
  })

  const metricsMutation = useMutation({
    mutationFn: () => systemApi.metrics(),
    onSuccess: (data) => {
      setMetrics(data)
      setLastUpdated(new Date().toLocaleTimeString())
    },
  })

  const isLoading = healthMutation.isPending || metricsMutation.isPending

  const handleRefresh = () => {
    healthMutation.mutate()
    metricsMutation.mutate()
  }

  useEffect(() => {
    handleRefresh()
  }, [])

  const heapPercent = metrics?.heapUsagePercent ?? 0

  return (
    <Box sx={{ pb: 4 }}>
      {/* Header */}
      <Box sx={{ mb: 4, display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
        <Box>
          <Typography variant="h4" sx={{ fontWeight: 700, mb: 1 }}>
            System Health & Metrics
          </Typography>
          <Typography variant="body2" sx={{ color: 'text.secondary' }}>
            Real-time server performance and health status
            {lastUpdated && ` (Last updated: ${lastUpdated})`}
          </Typography>
        </Box>
        <Button
          variant="contained"
          startIcon={<RefreshRounded />}
          onClick={handleRefresh}
          disabled={isLoading}
          sx={{ mt: 1 }}
        >
          {isLoading ? 'Refreshing...' : 'Refresh'}
        </Button>
      </Box>

      {/* Overall Status */}
      {health && (
        <Card
          sx={{
            mb: 3,
            background: `linear-gradient(135deg, ${alpha(accent, 0.1)}, ${alpha(accent, 0.05)})`,
            border: `1px solid ${alpha(accent, 0.2)}`,
          }}
          component={motion.div}
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
        >
          <CardContent>
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 2 }}>
              {health.status === 'UP' ? (
                <CheckCircleRounded sx={{ color: '#10b981', fontSize: 32 }} />
              ) : (
                <ErrorRounded sx={{ color: '#ef4444', fontSize: 32 }} />
              )}
              <Box>
                <Typography variant="body2" sx={{ color: 'text.secondary', mb: 0.5 }}>
                  Overall Status
                </Typography>
                <Typography variant="h6" sx={{ fontWeight: 700 }}>
                  {health.status === 'UP' ? 'System Operational' : 'System Issues Detected'}
                </Typography>
              </Box>
            </Box>
          </CardContent>
        </Card>
      )}

      {/* Key Metrics */}
      <AnimatePresence>
        {metrics ? (
          <Box
            component={Grid}
            container
            spacing={2.5}
            sx={{ mb: 4 }}
          >
            <Box component={Grid} size={{ xs: 12, sm: 6, md: 3 }}>
              <MetricCard
                title="Uptime"
                value={formatDuration(metrics.uptimeSeconds)}
                icon={<NetworkPingRounded />}
                color="#8b5cf6"
                delay={0}
              />
            </Box>
            <Box component={Grid} size={{ xs: 12, sm: 6, md: 3 }}>
              <MetricCard
                title="Active Threads"
                value={metrics.threadCount}
                unit={`/ ${metrics.peakThreadCount} peak`}
                icon={<SpeedRounded />}
                color="#3b82f6"
                delay={0.05}
              />
            </Box>
            <Box component={Grid} size={{ xs: 12, sm: 6, md: 3 }}>
              <MetricCard
                title="Memory (Heap)"
                value={`${metrics.heapUsedMb} / ${metrics.heapMaxMb}`}
                unit="MB"
                icon={<MemoryRounded />}
                color={heapPercent > 80 ? '#ef4444' : heapPercent > 60 ? '#f59e0b' : '#10b981'}
                delay={0.1}
              />
            </Box>
            <Box component={Grid} size={{ xs: 12, sm: 6, md: 3 }}>
              <MetricCard
                title="Non-Heap"
                value={metrics.nonHeapUsedMb}
                unit="MB"
                icon={<StorageRounded />}
                color="#06b6d4"
                delay={0.15}
              />
            </Box>
          </Box>
        ) : (
          <Box sx={{ textAlign: 'center', py: 4 }}>
            <CircularProgress />
          </Box>
        )}
      </AnimatePresence>

      {/* Memory Usage */}
      {metrics && (
        <Card sx={{ mb: 3 }} component={motion.div} initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.2 }}>
          <CardHeader
            title="Heap Memory Usage"
            avatar={<MemoryRounded />}
            sx={{ pb: 1 }}
          />
          <CardContent sx={{ pt: 2 }}>
            <Box sx={{ mb: 2 }}>
              <Box sx={{ display: 'flex', justifyContent: 'space-between', mb: 1 }}>
                <Typography variant="body2" sx={{ fontWeight: 600 }}>
                  {metrics.heapUsedMb} MB / {metrics.heapMaxMb} MB
                </Typography>
                <Typography variant="body2" sx={{ fontWeight: 600, color: heapPercent > 80 ? '#ef4444' : heapPercent > 60 ? '#f59e0b' : '#10b981' }}>
                  {heapPercent.toFixed(1)}%
                </Typography>
              </Box>
              <LinearProgress
                variant="determinate"
                value={heapPercent}
                sx={{
                  height: 8,
                  borderRadius: 1,
                  backgroundColor: alpha(accent, 0.1),
                  '& .MuiLinearProgress-bar': {
                    background: heapPercent > 80 ? '#ef4444' : heapPercent > 60 ? '#f59e0b' : '#10b981',
                  },
                }}
              />
            </Box>
          </CardContent>
        </Card>
      )}

      {/* Health Components */}
      {health?.components && Object.keys(health.components).length > 0 && (
        <Card sx={{ mb: 3 }} component={motion.div} initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.25 }}>
          <CardHeader title="Component Status" avatar={<CheckCircleRounded />} />
          <CardContent>
            <Stack spacing={1.5}>
              {Object.entries(health.components).map(([name, component]) => {
                const comp = component as Record<string, unknown>
                return (
                  <HealthComponentItem
                    key={name}
                    name={name.charAt(0).toUpperCase() + name.slice(1)}
                    status={(comp?.status as string) ?? 'UNKNOWN'}
                    details={comp?.details as Record<string, unknown>}
                  />
                )
              })}
            </Stack>
          </CardContent>
        </Card>
      )}

      {/* System Information */}
      {metrics && (
        <Card component={motion.div} initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.3 }}>
          <CardHeader title="System Information" avatar={<DesktopWindowsRounded />} />
          <CardContent>
            <Box
              component={Grid}
              container
              spacing={2}
            >
              {[
                { label: 'Java Version', value: metrics.javaVersion },
                { label: 'OS', value: metrics.osName },
                { label: 'OS Version', value: metrics.osVersion },
                { label: 'Available Processors', value: metrics.availableProcessors },
                { label: 'CPU Time', value: `${formatDuration(metrics.cpuTimeSeconds)}` },
              ].map((item) => (
                <Box 
                  component={Grid}
                  size={{ xs: 12, sm: 6, md: 4 }}
                  key={item.label}
                >
                  <Box sx={{
                    p: 2,
                    borderRadius: 1.5,
                    background: isDark ? alpha(accent, 0.05) : alpha(accent, 0.02),
                    border: `1px solid ${alpha(accent, 0.1)}`,
                  }}>
                    <Typography variant="caption" sx={{ color: 'text.secondary', fontWeight: 600, display: 'block', mb: 0.5 }}>
                      {item.label}
                    </Typography>
                    <Typography variant="body2" sx={{ fontWeight: 600, color: 'text.primary' }}>
                      {item.value}
                    </Typography>
                  </Box>
                </Box>
              ))}
            </Box>
          </CardContent>
        </Card>
      )}

      {/* Error State */}
      {healthMutation.isError && (
        <Alert severity="error" sx={{ mt: 3 }}>
          Failed to load health data: {(healthMutation.error as Error)?.message}
        </Alert>
      )}
      {metricsMutation.isError && (
        <Alert severity="error" sx={{ mt: 3 }}>
          Failed to load metrics: {(metricsMutation.error as Error)?.message}
        </Alert>
      )}
    </Box>
  )
}
