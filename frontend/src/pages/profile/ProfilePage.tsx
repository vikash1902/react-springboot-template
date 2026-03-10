import { useState } from 'react'
import Grid from '@mui/material/Grid'
import {
  Box, Typography, TextField, Button, CircularProgress,
  InputAdornment, IconButton, alpha, Chip, Divider,
  LinearProgress,
} from '@mui/material'
import {
  SaveOutlined, Visibility, VisibilityOff,
  ShieldOutlined, EmailOutlined,
  CheckCircleRounded, CancelRounded, LockResetOutlined,
  SecurityOutlined, VerifiedUserOutlined,
  WarningAmberOutlined, KeyRounded, QrCode2Rounded,
} from '@mui/icons-material'
import { useForm, Controller } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { useTheme } from '@mui/material/styles'
import { useSnackbar } from 'notistack'
import { motion } from 'framer-motion'
import { format, formatDistanceToNow } from 'date-fns'
import { authApi } from '@/api'
import { useAuthStore } from '@/store/auth'
import { UserAvatar, StatusBadge, RoleBadge, GlassCard } from '@/components/common'
import { PasswordStrengthBar } from '@/components/common/PasswordStrengthBar'
import { MfaSetupWizard } from '@/components/auth/MfaSetupWizard'
import { DisableMfaDialog } from '@/components/auth/DisableMfaDialog'

// ─── Schemas ──────────────────────────────────────────────────────────────────
const pwSchema = z.object({
  current: z.string().min(1, 'Required'),
  next:    z.string()
    .min(12, 'At least 12 characters')
    .regex(/[A-Z]/, 'Must include an uppercase letter')
    .regex(/\d/,   'Must include a number')
    .regex(/[^a-zA-Z0-9]/, 'Must include a special character'),
  confirm: z.string(),
}).refine(d => d.next === d.confirm, {
  message: "Passwords don't match",
  path: ['confirm'],
}).refine(d => d.next !== d.current, {
  message: 'New password must differ from current',
  path: ['next'],
})
type PwForm = z.infer<typeof pwSchema>

// ─── Helpers ──────────────────────────────────────────────────────────────────
function SectionTitle({ children }: { children: React.ReactNode }) {
  return (
    <Typography sx={{
      fontSize: '0.6875rem', fontWeight: 800, letterSpacing: '0.12em',
      textTransform: 'uppercase', color: 'text.disabled', mb: 2,
    }}>
      {children}
    </Typography>
  )
}

function InfoRow({ label, value, mono = false }: { label: string; value: React.ReactNode; mono?: boolean }) {
  return (
    <Box sx={{
      display: 'flex', justifyContent: 'space-between', alignItems: 'center',
      py: 1.25,
      borderBottom: '1px solid', borderColor: 'divider',
      '&:last-child': { borderBottom: 'none', pb: 0 },
    }}>
      <Typography sx={{ fontSize: '0.8125rem', color: 'text.secondary', fontWeight: 500 }}>
        {label}
      </Typography>
      {typeof value === 'string' ? (
        <Typography sx={{
          fontSize: '0.8125rem', color: 'text.primary', fontWeight: 600,
          fontFamily: mono ? '"JetBrains Mono", monospace' : undefined,
          letterSpacing: mono ? '0.02em' : undefined,
        }}>
          {value}
        </Typography>
      ) : value}
    </Box>
  )
}

// ─── Main Component ───────────────────────────────────────────────────────────
export default function ProfilePage() {
  const { user, updateUser } = useAuthStore()
  const theme      = useTheme()
  const isDark     = theme.palette.mode === 'dark'
  const accent     = theme.palette.primary.main
  const { enqueueSnackbar } = useSnackbar()
  const qc         = useQueryClient()

  const [showCurr,    setShowCurr]    = useState(false)
  const [showNew,     setShowNew]     = useState(false)
  const [showConfirm, setShowConfirm] = useState(false)
  const [mfaWizard,   setMfaWizard]  = useState(false)
  const [mfaDisable,  setMfaDisable] = useState(false)
  const [pwSuccess,   setPwSuccess]  = useState(false)

  const { control, handleSubmit, reset, watch, formState: { errors, isDirty } } = useForm<PwForm>({
    resolver: zodResolver(pwSchema),
    defaultValues: { current: '', next: '', confirm: '' },
  })
  const newPassword = watch('next', '')

  const changePwMut = useMutation({
    mutationFn: (d: PwForm) => authApi.changePassword(d.current, d.next),
    onSuccess: () => {
      enqueueSnackbar('Password updated! All sessions have been invalidated.', { variant: 'success' })
      reset()
      setPwSuccess(true)
      setTimeout(() => setPwSuccess(false), 5000)
    },
    onError: (e: Error) => enqueueSnackbar(e.message, { variant: 'error' }),
  })

  if (!user) return null

  const primaryRole = user.roles[0] ?? 'user'
  const roleGradients: Record<string, string> = {
    admin:   'linear-gradient(135deg,#7c3aed,#4f46e5)',
    manager: 'linear-gradient(135deg,#2563eb,#0891b2)',
    user:    'linear-gradient(135deg,#059669,#0d9488)',
  }

  const border = isDark ? 'rgba(255,255,255,0.07)' : 'rgba(0,0,0,0.08)'

  return (
    <Box>
      {/* ── Hero banner ── */}
      <motion.div initial={{ opacity: 0, y: -8 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.3 }}>
        <Box sx={{
          mb: 3, p: { xs: 2.5, md: 3.5 },
          borderRadius: '20px',
          background: isDark
            ? `linear-gradient(135deg, rgba(13,15,28,0.95) 0%, rgba(20,23,40,0.9) 100%)`
            : `linear-gradient(135deg, rgba(255,255,255,0.98) 0%, rgba(248,249,252,0.95) 100%)`,
          border: `1px solid ${border}`,
          backdropFilter: 'blur(12px)',
          position: 'relative', overflow: 'hidden',
        }}>
          {/* Accent blob */}
          <Box sx={{
            position: 'absolute', top: -40, right: -40,
            width: 200, height: 200, borderRadius: '50%',
            background: alpha(accent, 0.08), filter: 'blur(50px)', pointerEvents: 'none',
          }} />
          <Box sx={{
            position: 'absolute', bottom: -30, left: '40%',
            width: 150, height: 150, borderRadius: '50%',
            background: alpha(accent, 0.05), filter: 'blur(40px)', pointerEvents: 'none',
          }} />

          <Box sx={{ display: 'flex', alignItems: 'center', gap: 3, flexWrap: 'wrap', position: 'relative' }}>
            {/* Avatar */}
            <Box sx={{ position: 'relative' }}>
              <UserAvatar firstName={user.firstName} lastName={user.lastName} size={72} />
              {user.mfaEnabled && (
                <Box sx={{
                  position: 'absolute', bottom: -2, right: -2,
                  width: 20, height: 20, borderRadius: '50%',
                  background: alpha('#10b981', 0.15),
                  border: `2px solid ${isDark ? '#0d0f1c' : '#fff'}`,
                  display: 'flex', alignItems: 'center', justifyContent: 'center',
                }}>
                  <ShieldOutlined sx={{ fontSize: 11, color: '#10b981' }} />
                </Box>
              )}
            </Box>

            {/* Info */}
            <Box sx={{ flex: 1, minWidth: 0 }}>
              <Box sx={{ display: 'flex', alignItems: 'baseline', gap: 1.5, flexWrap: 'wrap', mb: 0.5 }}>
                <Typography variant="h4" sx={{ fontWeight: 900, letterSpacing: '-0.04em', lineHeight: 1.1 }}>
                  {user.firstName} {user.lastName}
                </Typography>
              </Box>
              <Typography sx={{ color: 'text.secondary', fontSize: '0.9375rem', mb: 1.5 }}>
                @{user.username} · {user.email}
              </Typography>
              <Box sx={{ display: 'flex', gap: 1, flexWrap: 'wrap', alignItems: 'center' }}>
                {user.roles.map(r => <RoleBadge key={r} role={r} />)}
                <StatusBadge status={user.status} />
                {user.mfaEnabled
                  ? (
                    <Chip
                      icon={<ShieldOutlined sx={{ fontSize: 12, color: '#10b981 !important' }} />}
                      label="MFA Active"
                      size="small"
                      sx={{
                        height: 22, fontSize: '0.6875rem', fontWeight: 700,
                        background: alpha('#10b981', 0.1),
                        border: `1px solid ${alpha('#10b981', 0.3)}`,
                        color: '#10b981',
                      }}
                    />
                  ) : (
                    <Chip
                      icon={<WarningAmberOutlined sx={{ fontSize: 12, color: '#f59e0b !important' }} />}
                      label="MFA Disabled"
                      size="small"
                      sx={{
                        height: 22, fontSize: '0.6875rem', fontWeight: 700,
                        background: alpha('#f59e0b', 0.08),
                        border: `1px solid ${alpha('#f59e0b', 0.25)}`,
                        color: '#f59e0b',
                      }}
                    />
                  )}
              </Box>
            </Box>

            {/* Role badge */}
            <Box sx={{
              display: { xs: 'none', sm: 'flex' },
              flexDirection: 'column', alignItems: 'center',
              p: 2, borderRadius: '16px', minWidth: 110, gap: 0.75,
              background: roleGradients[primaryRole] ?? roleGradients['user'],
            }}>
              <VerifiedUserOutlined sx={{ color: '#fff', fontSize: 28, opacity: 0.9 }} />
              <Typography sx={{ color: '#fff', fontWeight: 700, fontSize: '0.6875rem', textTransform: 'uppercase', letterSpacing: '0.12em', opacity: 0.9 }}>
                {primaryRole}
              </Typography>
              <Typography sx={{ color: alpha('#fff', 0.6), fontSize: '0.625rem' }}>
                {user.roles.length} role{user.roles.length !== 1 ? 's' : ''}
              </Typography>
            </Box>
          </Box>
        </Box>
      </motion.div>

      <Grid container spacing={2.5}>
        {/* ── Column 1: Account info + Security status ── */}
        <Grid size={{ xs: 12, md: 5 }}>
          {/* Account info */}
          <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.3, delay: 0.08 }}>
            <GlassCard sx={{ mb: 2.5 }}>
              <SectionTitle>Account Info</SectionTitle>
              <InfoRow label="Full Name" value={`${user.firstName} ${user.lastName}`} />
              <InfoRow label="Username" value={`@${user.username}`} mono />
              <InfoRow label="Email" value={user.email} />
              <InfoRow label="Phone" value={user.phone ?? '—'} />
              <InfoRow label="Timezone" value={user.timezone ?? 'UTC'} />
              <InfoRow label="Member Since" value={format(new Date(user.createdAt), 'MMM d, yyyy')} />
              {user.lastLoginAt && (
                <InfoRow
                  label="Last Login"
                  value={`${formatDistanceToNow(new Date(user.lastLoginAt))} ago`}
                />
              )}
            </GlassCard>
          </motion.div>

          {/* Security status */}
          <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.3, delay: 0.12 }}>
            <GlassCard>
              <SectionTitle>Security Status</SectionTitle>

              {/* Security score bar */}
              <Box sx={{
                p: 2, borderRadius: '12px', mb: 2,
                background: alpha(accent, 0.05),
                border: `1px solid ${alpha(accent, 0.12)}`,
              }}>
                <Box sx={{ display: 'flex', justifyContent: 'space-between', mb: 1 }}>
                  <Typography sx={{ fontSize: '0.8125rem', fontWeight: 700, color: 'text.primary' }}>
                    Account Security Score
                  </Typography>
                  <Typography sx={{ fontSize: '0.875rem', fontWeight: 800, color: accent }}>
                    {user.mfaEnabled && user.emailVerified ? '95' : user.mfaEnabled || user.emailVerified ? '70' : '45'}/100
                  </Typography>
                </Box>
                <LinearProgress
                  variant="determinate"
                  value={user.mfaEnabled && user.emailVerified ? 95 : user.mfaEnabled || user.emailVerified ? 70 : 45}
                  sx={{
                    height: 6, borderRadius: 3,
                    background: alpha(accent, 0.12),
                    '& .MuiLinearProgress-bar': {
                      background: user.mfaEnabled && user.emailVerified
                        ? `linear-gradient(90deg, #10b981, #22d3ee)`
                        : `linear-gradient(90deg, ${accent}, ${alpha(accent, 0.7)})`,
                      borderRadius: 3,
                    },
                  }}
                />
                {!user.mfaEnabled && (
                  <Typography sx={{ fontSize: '0.6875rem', color: 'text.disabled', mt: 1 }}>
                    Enable MFA to increase your score to 95+
                  </Typography>
                )}
              </Box>

              {[
                {
                  icon: <EmailOutlined sx={{ fontSize: 16 }} />,
                  label: 'Email Verified',
                  active: user.emailVerified,
                  okColor: '#10b981',
                  badColor: '#f59e0b',
                  badLabel: 'Unverified',
                },
                {
                  icon: <ShieldOutlined sx={{ fontSize: 16 }} />,
                  label: 'Two-Factor Auth',
                  active: user.mfaEnabled,
                  okColor: '#10b981',
                  badColor: '#f59e0b',
                  badLabel: 'Disabled',
                },
                {
                  icon: <LockResetOutlined sx={{ fontSize: 16 }} />,
                  label: 'Force Password Reset',
                  active: !user.mustChangePassword,
                  okColor: '#10b981',
                  badColor: '#f43f5e',
                  badLabel: 'Required',
                },
                {
                  icon: <SecurityOutlined sx={{ fontSize: 16 }} />,
                  label: 'Account Status',
                  active: user.status === 'ACTIVE',
                  okColor: '#10b981',
                  badColor: '#f43f5e',
                  badLabel: user.status,
                },
              ].map(item => (
                <InfoRow
                  key={item.label}
                  label={item.label}
                  value={
                    <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.75 }}>
                      {item.active
                        ? <CheckCircleRounded sx={{ fontSize: 14, color: item.okColor }} />
                        : <CancelRounded sx={{ fontSize: 14, color: item.badColor }} />}
                      <Typography sx={{
                        fontSize: '0.8125rem', fontWeight: 700,
                        color: item.active ? item.okColor : item.badColor,
                      }}>
                        {item.active ? 'Yes' : item.badLabel}
                      </Typography>
                    </Box>
                  }
                />
              ))}

              {user.failedAttempts > 0 && (
                <Box sx={{
                  mt: 2, p: 1.5, borderRadius: '10px',
                  background: alpha('#f59e0b', 0.08),
                  border: `1px solid ${alpha('#f59e0b', 0.2)}`,
                  display: 'flex', alignItems: 'center', gap: 1,
                }}>
                  <WarningAmberOutlined sx={{ fontSize: 16, color: '#f59e0b' }} />
                  <Typography sx={{ fontSize: '0.8125rem', color: '#f59e0b' }}>
                    {user.failedAttempts} recent failed login attempt{user.failedAttempts !== 1 ? 's' : ''}
                  </Typography>
                </Box>
              )}
            </GlassCard>
          </motion.div>
        </Grid>

        {/* ── Column 2: MFA + Password ── */}
        <Grid size={{ xs: 12, md: 7 }}>
          {/* MFA card */}
          <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.3, delay: 0.1 }}>
            <Box sx={{
              mb: 2.5, borderRadius: '16px', overflow: 'hidden',
              border: `1px solid ${user.mfaEnabled ? alpha('#10b981', 0.25) : alpha('#f59e0b', 0.2)}`,
              background: isDark
                ? user.mfaEnabled ? alpha('#10b981', 0.04) : alpha('#f59e0b', 0.03)
                : user.mfaEnabled ? alpha('#10b981', 0.03) : alpha('#f59e0b', 0.02),
            }}>
              {/* MFA header */}
              <Box sx={{
                px: 2.5, py: 2,
                borderBottom: `1px solid ${user.mfaEnabled ? alpha('#10b981', 0.15) : alpha('#f59e0b', 0.12)}`,
                display: 'flex', alignItems: 'center', justifyContent: 'space-between',
              }}>
                <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5 }}>
                  <Box sx={{
                    p: 1, borderRadius: '10px',
                    background: user.mfaEnabled ? alpha('#10b981', 0.12) : alpha('#f59e0b', 0.1),
                  }}>
                    <ShieldOutlined sx={{
                      fontSize: 20,
                      color: user.mfaEnabled ? '#10b981' : '#f59e0b',
                    }} />
                  </Box>
                  <Box>
                    <Typography sx={{ fontWeight: 700, fontSize: '0.9375rem', color: 'text.primary' }}>
                      Two-Factor Authentication
                    </Typography>
                    <Typography sx={{ fontSize: '0.75rem', color: 'text.secondary' }}>
                      TOTP — Google Authenticator, Authy, 1Password
                    </Typography>
                  </Box>
                </Box>
                <Chip
                  label={user.mfaEnabled ? 'ACTIVE' : 'DISABLED'}
                  size="small"
                  sx={{
                    fontWeight: 800, fontSize: '0.6875rem', height: 24,
                    background: user.mfaEnabled ? alpha('#10b981', 0.12) : alpha('#f59e0b', 0.1),
                    color: user.mfaEnabled ? '#10b981' : '#f59e0b',
                    border: `1px solid ${user.mfaEnabled ? alpha('#10b981', 0.3) : alpha('#f59e0b', 0.2)}`,
                  }}
                />
              </Box>

              <Box sx={{ px: 2.5, py: 2.5 }}>
                {user.mfaEnabled ? (
                  // ── MFA Enabled state ──
                  <Box>
                    <Box sx={{ display: 'flex', gap: 2, mb: 2.5, flexWrap: 'wrap' }}>
                      {[
                        { icon: <ShieldOutlined sx={{ fontSize: 18, color: '#10b981' }} />, label: 'TOTP Authenticator', desc: 'App-based one-time codes' },
                        { icon: <KeyRounded sx={{ fontSize: 18, color: accent }} />, label: 'Recovery Codes', desc: '8 backup codes available' },
                      ].map(item => (
                        <Box key={item.label} sx={{
                          flex: 1, minWidth: 160, p: 2, borderRadius: '12px',
                          background: isDark ? alpha('#1e2235', 0.5) : alpha('#f8f9fb', 0.8),
                          border: `1px solid ${border}`,
                        }}>
                          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 0.5 }}>
                            {item.icon}
                            <Typography sx={{ fontWeight: 700, fontSize: '0.8125rem', color: 'text.primary' }}>
                              {item.label}
                            </Typography>
                          </Box>
                          <Typography sx={{ fontSize: '0.75rem', color: 'text.secondary' }}>
                            {item.desc}
                          </Typography>
                        </Box>
                      ))}
                    </Box>

                    <Box sx={{ display: 'flex', gap: 1.5, flexWrap: 'wrap' }}>
                      <Button
                        variant="outlined"
                        startIcon={<QrCode2Rounded />}
                        onClick={() => setMfaWizard(true)}
                        sx={{ borderRadius: '10px', borderColor: alpha(accent, 0.4), color: accent }}
                      >
                        Re-setup Authenticator
                      </Button>
                      <Button
                        variant="outlined"
                        color="warning"
                        startIcon={<WarningAmberOutlined />}
                        onClick={() => setMfaDisable(true)}
                        sx={{ borderRadius: '10px' }}
                      >
                        Disable MFA
                      </Button>
                    </Box>
                  </Box>
                ) : (
                  // ── MFA Disabled state ──
                  <Box>
                    <Box sx={{
                      p: 2, mb: 2.5, borderRadius: '12px',
                      background: alpha('#f59e0b', 0.06),
                      border: `1px solid ${alpha('#f59e0b', 0.15)}`,
                    }}>
                      <Typography sx={{ fontWeight: 700, fontSize: '0.875rem', color: 'text.primary', mb: 0.75 }}>
                        Your account is less secure without MFA
                      </Typography>
                      <Typography sx={{ fontSize: '0.8125rem', color: 'text.secondary', lineHeight: 1.65 }}>
                        Two-factor authentication adds a second layer of protection. Even if your password is compromised, attackers cannot access your account without your authenticator device.
                      </Typography>
                    </Box>

                    <Box sx={{ display: 'flex', gap: 1.5, mb: 2.5, flexWrap: 'wrap' }}>
                      {[
                        'Works offline — no SMS required',
                        'Industry-standard TOTP (RFC 6238)',
                        'Compatible with all TOTP apps',
                        '8 one-time backup recovery codes',
                      ].map(feat => (
                        <Box key={feat} sx={{ display: 'flex', alignItems: 'center', gap: 0.75 }}>
                          <CheckCircleRounded sx={{ fontSize: 14, color: '#10b981' }} />
                          <Typography sx={{ fontSize: '0.8125rem', color: 'text.secondary' }}>{feat}</Typography>
                        </Box>
                      ))}
                    </Box>

                    <Button
                      variant="contained"
                      size="large"
                      startIcon={<ShieldOutlined />}
                      onClick={() => setMfaWizard(true)}
                      sx={{
                        borderRadius: '12px', py: 1.25,
                        background: `linear-gradient(135deg, #059669, #10b981)`,
                        boxShadow: `0 4px 20px ${alpha('#10b981', 0.3)}`,
                        '&:hover': { boxShadow: `0 6px 28px ${alpha('#10b981', 0.45)}` },
                      }}
                    >
                      Enable Two-Factor Authentication
                    </Button>
                  </Box>
                )}
              </Box>
            </Box>
          </motion.div>

          {/* Change password card */}
          <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.3, delay: 0.15 }}>
            <GlassCard>
              <SectionTitle>Change Password</SectionTitle>

              {pwSuccess && (
                <Box sx={{
                  display: 'flex', alignItems: 'center', gap: 1.25, p: 2, mb: 2.5,
                  borderRadius: '12px', background: alpha('#10b981', 0.08),
                  border: `1px solid ${alpha('#10b981', 0.25)}`,
                }}>
                  <CheckCircleRounded sx={{ color: '#10b981', fontSize: 20 }} />
                  <Box>
                    <Typography sx={{ fontWeight: 700, fontSize: '0.875rem', color: '#10b981' }}>
                      Password updated
                    </Typography>
                    <Typography sx={{ fontSize: '0.75rem', color: 'text.secondary' }}>
                      All other sessions have been invalidated for security.
                    </Typography>
                  </Box>
                </Box>
              )}

              <Box component="form" onSubmit={handleSubmit(d => changePwMut.mutate(d))} noValidate>
                {/* Current password */}
                <Controller name="current" control={control} render={({ field }) => (
                  <TextField
                    {...field}
                    label="Current Password"
                    type={showCurr ? 'text' : 'password'}
                    fullWidth
                    size="small"
                    error={!!errors.current}
                    helperText={errors.current?.message}
                    slotProps={{
                      input: {
                        startAdornment: (
                          <InputAdornment position="start">
                            <LockResetOutlined sx={{ fontSize: 16, color: 'text.disabled' }} />
                          </InputAdornment>
                        ),
                        endAdornment: (
                          <InputAdornment position="end">
                            <IconButton size="small" onClick={() => setShowCurr(s => !s)} edge="end">
                              {showCurr ? <VisibilityOff sx={{ fontSize: 16 }} /> : <Visibility sx={{ fontSize: 16 }} />}
                            </IconButton>
                          </InputAdornment>
                        ),
                      },
                    }}
                    sx={{ mb: 2 }}
                  />
                )} />

                <Divider sx={{ my: 2 }} />

                {/* New password */}
                <Controller name="next" control={control} render={({ field }) => (
                  <TextField
                    {...field}
                    label="New Password"
                    type={showNew ? 'text' : 'password'}
                    fullWidth
                    size="small"
                    error={!!errors.next}
                    helperText={errors.next?.message}
                    slotProps={{
                      input: {
                        endAdornment: (
                          <InputAdornment position="end">
                            <IconButton size="small" onClick={() => setShowNew(s => !s)} edge="end">
                              {showNew ? <VisibilityOff sx={{ fontSize: 16 }} /> : <Visibility sx={{ fontSize: 16 }} />}
                            </IconButton>
                          </InputAdornment>
                        ),
                      },
                    }}
                    sx={{ mb: 0.5 }}
                  />
                )} />

                {/* Strength meter */}
                <PasswordStrengthBar password={newPassword} showChecks />

                {/* Confirm */}
                <Controller name="confirm" control={control} render={({ field }) => (
                  <TextField
                    {...field}
                    label="Confirm New Password"
                    type={showConfirm ? 'text' : 'password'}
                    fullWidth
                    size="small"
                    error={!!errors.confirm}
                    helperText={errors.confirm?.message ?? (field.value && field.value === newPassword ? '✓ Passwords match' : '')}
                    FormHelperTextProps={{
                      sx: {
                        color: field.value && field.value === newPassword ? '#10b981' : undefined,
                        fontWeight: field.value && field.value === newPassword ? 600 : undefined,
                      },
                    }}
                    slotProps={{
                      input: {
                        endAdornment: (
                          <InputAdornment position="end">
                            <IconButton size="small" onClick={() => setShowConfirm(s => !s)} edge="end">
                              {showConfirm ? <VisibilityOff sx={{ fontSize: 16 }} /> : <Visibility sx={{ fontSize: 16 }} />}
                            </IconButton>
                          </InputAdornment>
                        ),
                      },
                    }}
                    sx={{ mt: 1.5, mb: 2.5 }}
                  />
                )} />

                <Button
                  type="submit"
                  variant="contained"
                  disabled={changePwMut.isPending || !isDirty}
                  startIcon={
                    changePwMut.isPending
                      ? <CircularProgress size={16} color="inherit" />
                      : <SaveOutlined />
                  }
                  sx={{ borderRadius: '10px' }}
                >
                  {changePwMut.isPending ? 'Updating…' : 'Update Password'}
                </Button>
              </Box>
            </GlassCard>
          </motion.div>
        </Grid>
      </Grid>

      {/* Dialogs */}
      <MfaSetupWizard
        open={mfaWizard}
        onClose={() => setMfaWizard(false)}
        onDone={() => {
          updateUser({ mfaEnabled: true })
          qc.invalidateQueries({ queryKey: ['user', user.id] })
        }}
      />
      <DisableMfaDialog
        open={mfaDisable}
        onClose={() => setMfaDisable(false)}
        userId={user.id}
      />
    </Box>
  )
}
