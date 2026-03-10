import { useState } from 'react'
import { useParams, useNavigate } from 'react-router'
import Grid from '@mui/material/Grid'
import {
  Box, Button, Typography, Tabs, Tab, TextField,
  Alert, CircularProgress, IconButton, Tooltip,
  Dialog, DialogTitle, DialogContent, DialogActions, alpha, Chip,
} from '@mui/material'
import {
  ArrowBackOutlined, EditOutlined, SaveOutlined, CancelOutlined,
  BlockOutlined, CheckCircleOutlined, DevicesOutlined,
  DeleteOutlined, LogoutOutlined, ShieldOutlined, BadgeOutlined,
  LockOutlined,
} from '@mui/icons-material'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { useForm, Controller } from 'react-hook-form'
import { useSnackbar } from 'notistack'
import { useTheme } from '@mui/material/styles'
import { motion } from 'framer-motion'
import { format, formatDistanceToNow } from 'date-fns'
import { userApi } from '@/api'
import { useAuthStore } from '@/store/auth'
import { useRbac, Can } from '@/store/rbac'
import { UserAvatar, StatusBadge, RoleBadge, GlassCard } from '@/components/common'
import IpManagementPanel from '@/components/auth/IpManagementPanel'
import type { Session } from '@/types'

function TabPanel({ value, index, children }: { value: number; index: number; children: React.ReactNode }) {
  return <Box hidden={value !== index} sx={{ pt: 3 }}>{value === index && children}</Box>
}

function InfoField({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <Box sx={{ mb: 2, '&:last-child': { mb: 0 } }}>
      <Typography sx={{ fontSize: '0.6875rem', fontWeight: 700, color: 'text.disabled', textTransform: 'uppercase', letterSpacing: '0.1em', mb: 0.3 }}>
        {label}
      </Typography>
      {typeof children === 'string'
        ? <Typography sx={{ fontSize: '0.875rem', color: 'text.primary' }}>{children}</Typography>
        : children}
    </Box>
  )
}

export default function UserDetailPage() {
  const { id }    = useParams<{ id: string }>()
  const navigate  = useNavigate()
  const qc        = useQueryClient()
  const theme     = useTheme()
  const isDark    = theme.palette.mode === 'dark'
  const accent    = theme.palette.primary.main
  const { enqueueSnackbar } = useSnackbar()
  const { user: me }   = useAuthStore()
  const { can }        = useRbac()
  const isOwn          = me?.id === id
  const canEdit        = can('users:update') || isOwn
  const canDeactivate  = can('users:deactivate')
  const canManageIps   = can('users:manage_ips')

  const [tab,     setTab]     = useState(0)
  const [editing, setEditing] = useState(false)
  const [revokeS, setRevokeS] = useState<Session | null>(null)

  // Tab indices: Profile=0, (IP Restrictions=1 if permission), Sessions=1/2
  const sessionTabIndex = canManageIps ? 2 : 1

  const border = isDark ? 'rgba(255,255,255,0.07)' : 'rgba(0,0,0,0.08)'

  const { data: user, isLoading } = useQuery({
    queryKey: ['user', id],
    queryFn: () => userApi.get(id!),
    enabled: !!id,
  })
  const { data: sessions } = useQuery({
    queryKey: ['sessions', id],
    queryFn: () => userApi.getSessions(id!),
    enabled: !!id && tab === 1,
  })

  const { control, handleSubmit, reset } = useForm({
    values: {
      firstName: user?.firstName ?? '',
      lastName:  user?.lastName ?? '',
      phone:     user?.phone ?? '',
    },
  })

  const updateMut = useMutation({
    mutationFn: (d: { firstName: string; lastName: string; phone: string }) => userApi.update(id!, d),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['user', id] })
      enqueueSnackbar('Saved', { variant: 'success' })
      setEditing(false)
    },
    onError: (e: Error) => enqueueSnackbar(e.message, { variant: 'error' }),
  })

  const deactivateMut = useMutation({
    mutationFn: () => userApi.deactivate(id!),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['user', id] }); enqueueSnackbar('User deactivated', { variant: 'success' }) },
    onError: (e: Error) => enqueueSnackbar(e.message, { variant: 'error' }),
  })

  const reactivateMut = useMutation({
    mutationFn: () => userApi.reactivate(id!),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['user', id] }); enqueueSnackbar('User reactivated', { variant: 'success' }) },
    onError: (e: Error) => enqueueSnackbar(e.message, { variant: 'error' }),
  })

  const revokeSessionMut = useMutation({
    mutationFn: (sid: string) => userApi.revokeSession(id!, sid),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['sessions', id] }); enqueueSnackbar('Session revoked', { variant: 'success' }); setRevokeS(null) },
    onError: (e: Error) => enqueueSnackbar(e.message, { variant: 'error' }),
  })

  const revokeAllMut = useMutation({
    mutationFn: () => userApi.revokeAllSessions(id!),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['sessions', id] }); enqueueSnackbar('All sessions revoked', { variant: 'success' }) },
    onError: (e: Error) => enqueueSnackbar(e.message, { variant: 'error' }),
  })

  if (isLoading) return (
    <Box sx={{ display: 'flex', justifyContent: 'center', pt: 8 }}>
      <CircularProgress />
    </Box>
  )
  if (!user) return <Alert severity="error">User not found</Alert>

  return (
    <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.25 }}>
      {/* Header */}
      <Box sx={{ display: 'flex', alignItems: 'center', gap: 2, mb: 3, flexWrap: 'wrap' }}>
        <IconButton onClick={() => navigate('/users')} sx={{ border: `1px solid ${border}`, borderRadius: '10px' }}>
          <ArrowBackOutlined sx={{ fontSize: 18 }} />
        </IconButton>
        <UserAvatar firstName={user.firstName} lastName={user.lastName} size={48} />
        <Box sx={{ flex: 1, minWidth: 0 }}>
          <Typography variant="h5" sx={{ fontWeight: 800 }}>
            {user.firstName} {user.lastName}
          </Typography>
          <Typography sx={{ color: 'text.secondary', fontSize: '0.875rem' }}>
            @{user.username} · {user.email}
          </Typography>
        </Box>
        <Box sx={{ display: 'flex', gap: 1, flexWrap: 'wrap' }}>
          <StatusBadge status={user.status} />
          {user.roles.map((r: string) => <RoleBadge key={r} role={r} />)}
          {user.mfaEnabled && (
            <Chip
              icon={<ShieldOutlined sx={{ fontSize: 14 }} />}
              label="MFA"
              size="small"
              sx={{ height: 24, fontSize: '0.75rem', fontWeight: 700, color: 'success.main', borderColor: alpha(theme.palette.success.main, 0.3) }}
              variant="outlined"
            />
          )}
        </Box>
        {canEdit && !editing && (
          <Button
            startIcon={<EditOutlined />}
            variant="outlined"
            size="small"
            onClick={() => setEditing(true)}
          >
            Edit
          </Button>
        )}
        {canDeactivate && (
          user.status === 'ACTIVE'
            ? <Button startIcon={<BlockOutlined />} size="small" color="warning" variant="outlined" onClick={() => deactivateMut.mutate()}>Deactivate</Button>
            : <Button startIcon={<CheckCircleOutlined />} size="small" color="success" variant="outlined" onClick={() => reactivateMut.mutate()}>Reactivate</Button>
        )}
      </Box>

      <Tabs value={tab} onChange={(_, v) => setTab(v)} sx={{ mb: 0, borderBottom: `1px solid ${border}` }}>
        <Tab label="Profile" icon={<BadgeOutlined sx={{ fontSize: 16 }} />} iconPosition="start" />
        {canManageIps && <Tab label="IP Restrictions" icon={<LockOutlined sx={{ fontSize: 16 }} />} iconPosition="start" />}
        <Tab label="Sessions" icon={<DevicesOutlined sx={{ fontSize: 16 }} />} iconPosition="start" />
      </Tabs>

      {/* ── Profile tab ── */}
      <TabPanel value={tab} index={0}>
        <Grid container spacing={2.5}>
          <Grid size={{ xs: 12, md: 7 }}>
            <GlassCard>
              <Typography sx={{ fontWeight: 700, mb: 2.5 }}>Account Details</Typography>
              {editing ? (
                <Box component="form" onSubmit={handleSubmit(d => updateMut.mutate(d))}>
                  <Grid container spacing={2}>
                    <Grid size={{ xs: 12, sm: 6 }}>
                      <Controller name="firstName" control={control} render={({ field }) => (
                        <TextField {...field} label="First Name" fullWidth size="small" />
                      )} />
                    </Grid>
                    <Grid size={{ xs: 12, sm: 6 }}>
                      <Controller name="lastName" control={control} render={({ field }) => (
                        <TextField {...field} label="Last Name" fullWidth size="small" />
                      )} />
                    </Grid>
                    <Grid size={{ xs: 12 }}>
                      <Controller name="phone" control={control} render={({ field }) => (
                        <TextField {...field} label="Phone" fullWidth size="small" />
                      )} />
                    </Grid>
                    <Grid size={{ xs: 12 }}>
                      <Box sx={{ display: 'flex', gap: 1 }}>
                        <Button
                          type="submit"
                          variant="contained"
                          startIcon={updateMut.isPending ? <CircularProgress size={14} color="inherit" /> : <SaveOutlined />}
                          disabled={updateMut.isPending}
                        >
                          Save
                        </Button>
                        <Button
                          variant="outlined"
                          startIcon={<CancelOutlined />}
                          onClick={() => { setEditing(false); reset() }}
                          sx={{ color: 'text.secondary' }}
                        >
                          Cancel
                        </Button>
                      </Box>
                    </Grid>
                  </Grid>
                </Box>
              ) : (
                <Grid container spacing={2}>
                  <Grid size={{ xs: 12, sm: 6 }}>
                    <InfoField label="First Name">{user.firstName}</InfoField>
                    <InfoField label="Last Name">{user.lastName}</InfoField>
                    <InfoField label="Phone">{user.phone ?? '—'}</InfoField>
                  </Grid>
                  <Grid size={{ xs: 12, sm: 6 }}>
                    <InfoField label="Email">{user.email}</InfoField>
                    <InfoField label="Username">@{user.username}</InfoField>
                    <InfoField label="Timezone">{user.timezone}</InfoField>
                  </Grid>
                </Grid>
              )}
            </GlassCard>
          </Grid>

          <Grid size={{ xs: 12, md: 5 }}>
            <GlassCard>
              <Typography sx={{ fontWeight: 700, mb: 2.5 }}>Security</Typography>
              <InfoField label="Status"><StatusBadge status={user.status} /></InfoField>
              <InfoField label="MFA">
                <Chip
                  label={user.mfaEnabled ? 'Enabled' : 'Disabled'}
                  size="small"
                  color={user.mfaEnabled ? 'success' : 'default'}
                  variant="outlined"
                />
              </InfoField>
              <InfoField label="Email Verified">
                <Chip
                  label={user.emailVerified ? 'Verified' : 'Unverified'}
                  size="small"
                  color={user.emailVerified ? 'success' : 'warning'}
                  variant="outlined"
                />
              </InfoField>
              <InfoField label="Failed Attempts">
                <Typography sx={{ color: user.failedAttempts > 0 ? 'warning.main' : 'text.primary', fontWeight: 600 }}>
                  {user.failedAttempts}
                </Typography>
              </InfoField>
              <InfoField label="Last Login">
                {user.lastLoginAt
                  ? `${formatDistanceToNow(new Date(user.lastLoginAt))} ago (${user.lastLoginIp ?? '?'})`
                  : 'Never'}
              </InfoField>
              <InfoField label="Member Since">
                {format(new Date(user.createdAt), 'MMM d, yyyy')}
              </InfoField>
            </GlassCard>
          </Grid>
        </Grid>
      </TabPanel>

      {/* ── Sessions tab ── */}
      <TabPanel value={tab} index={sessionTabIndex}>
        <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 2 }}>
          <Typography sx={{ fontWeight: 700 }}>Active Sessions ({sessions?.length ?? 0})</Typography>
          <Can permission="sessions:revoke_all">
            <Button
              variant="outlined"
              size="small"
              color="error"
              startIcon={<LogoutOutlined />}
              onClick={() => revokeAllMut.mutate()}
              disabled={revokeAllMut.isPending || !sessions?.length}
            >
              Revoke All
            </Button>
          </Can>
        </Box>
        {sessions?.map((s: Session) => (
          <GlassCard key={s.id} sx={{ mb: 1.5, p: 2 }}>
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 2 }}>
              <DevicesOutlined sx={{ color: s.isCurrent ? accent : 'text.disabled', fontSize: 22 }} />
              <Box sx={{ flex: 1, minWidth: 0 }}>
                <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 0.25 }}>
                  <Typography sx={{ fontWeight: 600, fontSize: '0.875rem' }}>
                    {s.deviceName ?? s.browser ?? 'Unknown Device'}
                  </Typography>
                  {s.isCurrent && (
                    <Chip label="Current" size="small" color="primary" sx={{ height: 18, fontSize: '0.625rem' }} />
                  )}
                </Box>
                <Typography sx={{ fontSize: '0.75rem', color: 'text.disabled' }}>
                  {[s.browser, s.os, s.country].filter(Boolean).join(' · ')}
                  {' · '}{s.ipAddress}
                  {' · Last active '}{formatDistanceToNow(new Date(s.lastActivityAt))} ago
                </Typography>
              </Box>
              <Can permission="sessions:revoke">
                <Tooltip title="Revoke session">
                  <IconButton
                    size="small"
                    color="error"
                    onClick={() => setRevokeS(s)}
                    disabled={s.isCurrent}
                  >
                    <DeleteOutlined sx={{ fontSize: 16 }} />
                  </IconButton>
                </Tooltip>
              </Can>
            </Box>
          </GlassCard>
        ))}
      </TabPanel>

      {/* ── IP Restrictions tab ── */}
      {canManageIps && (
        <TabPanel value={tab} index={1}>
          <IpManagementPanel userId={id!} />
        </TabPanel>
      )}

      {/* Revoke session dialog */}
      <Dialog open={Boolean(revokeS)} onClose={() => setRevokeS(null)}>
        <DialogTitle sx={{ fontWeight: 700 }}>Revoke Session?</DialogTitle>
        <DialogContent>
          <Typography>
            This will immediately sign out the device: <strong>{revokeS?.deviceName ?? revokeS?.browser ?? 'Unknown'}</strong>
          </Typography>
        </DialogContent>
        <DialogActions sx={{ p: 2.5, pt: 0 }}>
          <Button onClick={() => setRevokeS(null)} sx={{ color: 'text.secondary' }}>Cancel</Button>
          <Button
            color="error"
            variant="contained"
            onClick={() => revokeSessionMut.mutate(revokeS!.id)}
            disabled={revokeSessionMut.isPending}
          >
            {revokeSessionMut.isPending ? <CircularProgress size={16} color="inherit" /> : 'Revoke'}
          </Button>
        </DialogActions>
      </Dialog>
    </motion.div>
  )
}
