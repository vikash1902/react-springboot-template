import { useState, useRef, useEffect } from 'react'
import { useNavigate } from 'react-router'
import {
  Box, Typography, TextField, Button, Alert, CircularProgress,
  InputAdornment, IconButton, alpha, LinearProgress,
} from '@mui/material'
import {
  Visibility, VisibilityOff, LockOutlined, PersonOutlined,
  ArrowForwardRounded, KeyRounded, SmsRounded,
} from '@mui/icons-material'
import { useForm, Controller } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { motion, AnimatePresence } from 'framer-motion'
import { useTheme, Theme } from '@mui/material/styles'
import { authApi } from '@/api'
import { useAuthStore } from '@/store/auth'
import { useSnackbar } from 'notistack'
import GovernmentHeader from '@/components/common/GovernmentHeader'
import GovernmentFooter from '@/components/common/GovernmentFooter'

// ─── Schemas ──────────────────────────────────────────────────────────────────
const credSchema = z.object({
  email:    z.string().min(1, 'Enter your email or username'),
  password: z.string().min(1, 'Enter your password'),
})
const backupSchema = z.object({
  backupCode: z.string().min(1, 'Enter your backup code'),
})
type CredForm   = z.infer<typeof credSchema>
type BackupForm = z.infer<typeof backupSchema>
type LoginStep  = 'credentials' | 'totp' | 'backup'

// ─── Left panel ───────────────────────────────────────────────────────────────
function LeftPanel() {
  const theme  = useTheme()
  const isDark = theme.palette.mode === 'dark'
  const primary = theme.palette.primary.main

  return (
    <Box sx={{
      display: { xs: 'none', lg: 'flex' },
      flex: '0 0 44%',
      flexDirection: 'column',
      justifyContent: 'center',
      position: 'relative',
      overflow: 'hidden',
      background: isDark
        ? theme.palette.background.paper
        : alpha(theme.palette.primary.main, 0.03),
      borderRight: `1px solid ${theme.palette.divider}`,
      px: 7, py: 6,
    }}>
      {/* Dot grid texture */}
      <Box sx={{
        position: 'absolute', inset: 0, pointerEvents: 'none',
        backgroundImage: `radial-gradient(circle, ${alpha(primary, isDark ? 0.08 : 0.1)} 1px, transparent 1px)`,
        backgroundSize: '28px 28px',
      }} />

      {/* Primary colour left accent */}
      <Box sx={{
        position: 'absolute', left: 0, top: '15%', bottom: '15%',
        width: 3, borderRadius: '0 2px 2px 0',
        background: `linear-gradient(180deg, transparent, ${primary}, transparent)`,
        opacity: 0.6,
      }} />

      <motion.div
        initial={{ opacity: 0, y: 24 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
        style={{ position: 'relative', zIndex: 1 }}
      >
        {/* Headline */}
        <Typography sx={{
          fontSize: '2.4rem',
          fontWeight: 700,
          lineHeight: 1.1,
          letterSpacing: '-0.03em',
          color: theme.palette.text.primary,
          mb: 1.5,
          fontFamily: '"Playfair Display", Georgia, serif',
        }}>
          Su-Swagatam
          <br />
          <Box component="span" sx={{ color: primary }}>
            Admin Console
          </Box>
        </Typography>

        <Typography sx={{
          fontSize: '0.875rem',
          color: theme.palette.text.secondary,
          lineHeight: 1.75,
          mb: 5,
          maxWidth: 340,
          fontFamily: theme.typography.fontFamily,
        }}>
          Secure access portal for authorised government personnel.
          All sessions are encrypted and fully audited.
        </Typography>

        {/* Rule */}
        <Box sx={{
          width: 32, height: 2,
          background: primary,
          borderRadius: 1, mb: 3.5,
          opacity: 0.8,
        }} />

        {/* Feature list */}
        <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
          {[
            'AES-256 end-to-end encryption',
            'TOTP two-factor authentication',
            'Full audit trail & session logging',
          ].map((item, i) => (
            <motion.div
              key={item}
              initial={{ opacity: 0, x: -12 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: 0.2 + i * 0.07, ease: 'easeOut' }}
            >
              <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5 }}>
                <Box sx={{
                  width: 5, height: 5, borderRadius: '50%',
                  background: primary, flexShrink: 0, opacity: 0.75,
                }} />
                <Typography sx={{
                  fontSize: '0.8rem',
                  color: theme.palette.text.secondary,
                  fontFamily: theme.typography.fontFamily,
                }}>
                  {item}
                </Typography>
              </Box>
            </motion.div>
          ))}
        </Box>
      </motion.div>
    </Box>
  )
}

// ─── Main LoginPage ───────────────────────────────────────────────────────────
export default function LoginPage() {
  const navigate = useNavigate()
  const { setAuth, isAuthenticated, user } = useAuthStore()
  const { enqueueSnackbar } = useSnackbar()
  const theme  = useTheme()

  useEffect(() => {
    if (isAuthenticated && user)
      navigate(user.mustChangePassword ? '/change-password' : '/dashboard', { replace: true })
  }, [isAuthenticated, user, navigate])

  const [step,       setStep]       = useState<LoginStep>('credentials')
  const [mfaToken,   setMfaToken]   = useState('')
  const [showPass,   setShowPass]   = useState(false)
  const [loading,    setLoading]    = useState(false)
  const [error,      setError]      = useState('')
  const [attempts,   setAttempts]   = useState(0)
  const totpRefs     = useRef<(HTMLInputElement | null)[]>([])
  const [totpDigits, setTotpDigits] = useState(['','','','','',''])

  const credForm   = useForm<CredForm>({ resolver: zodResolver(credSchema), defaultValues: { email: 'admin@acme.io', password: 'Admin@123456' } })
  const backupForm = useForm<BackupForm>({ resolver: zodResolver(backupSchema) })

  if (isAuthenticated && user) return null

  const totpCode = totpDigits.join('')
  useEffect(() => {
    if (totpCode.length === 6 && /^\d{6}$/.test(totpCode)) handleTotpSubmit(totpCode)
  }, [totpCode])

  const handleTotpDigit = (idx: number, val: string) => {
    const digit = val.replace(/\D/g, '').slice(-1)
    const next = [...totpDigits]; next[idx] = digit; setTotpDigits(next)
    if (digit && idx < 5) totpRefs.current[idx + 1]?.focus()
    if (!digit && idx > 0) totpRefs.current[idx - 1]?.focus()
  }

  const handleTotpPaste = (e: React.ClipboardEvent) => {
    const paste = e.clipboardData.getData('text').replace(/\D/g, '').slice(0, 6)
    if (paste.length === 6) { setTotpDigits(paste.split('')); e.preventDefault() }
  }

  const onCredentials = async (data: CredForm) => {
    setLoading(true); setError('')
    try {
      const res = await authApi.login(data.email, data.password)
      if (res.mfaRequired) { setMfaToken(res.mfaToken ?? ''); setStep('totp'); setAttempts(0) }
      else if (res.user && res.accessToken && res.refreshToken) {
        setAuth(res.user as any, res.accessToken, res.refreshToken, res.expiryMs)
        enqueueSnackbar(`Welcome back, ${(res.user as any).firstName}!`, { variant: 'success' })
        navigate('/dashboard')
      }
    } catch (e) { setError(e instanceof Error ? e.message : 'Login failed'); setAttempts(a => a + 1) }
    finally { setLoading(false) }
  }

  const handleTotpSubmit = async (code: string) => {
    if (loading) return
    setLoading(true); setError('')
    try {
      const res = await authApi.verifyMfa(mfaToken, code)
      if (res.user && res.accessToken && res.refreshToken) {
        setAuth(res.user as any, res.accessToken, res.refreshToken, res.expiryMs)
        enqueueSnackbar(`Welcome back, ${(res.user as any).firstName}!`, { variant: 'success' })
        navigate('/dashboard')
      }
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Invalid code')
      setTotpDigits(['','','','','','']); totpRefs.current[0]?.focus(); setAttempts(a => a + 1)
    } finally { setLoading(false) }
  }

  const onBackupCode = async (data: BackupForm) => {
    setLoading(true); setError('')
    try {
      const res = await authApi.verifyMfaBackup(mfaToken, data.backupCode)
      if (res.user && res.accessToken && res.refreshToken) {
        setAuth(res.user as any, res.accessToken, res.refreshToken, res.expiryMs)
        enqueueSnackbar('Signed in via backup code. Please re-enable MFA.', { variant: 'warning' })
        navigate('/dashboard')
      }
    } catch (e) { setError(e instanceof Error ? e.message : 'Invalid backup code') }
    finally { setLoading(false) }
  }

  return (
    <Box sx={{
      minHeight: '100vh', display: 'flex', flexDirection: 'column',
      background: theme.palette.background.default,
    }}>
      <GovernmentHeader />

      <Box sx={{ flex: 1, display: 'flex', minHeight: 0 }}>
        <LeftPanel />

        {/* Right: form */}
        <Box sx={{
          flex: 1, display: 'flex',
          alignItems: 'center', justifyContent: 'center',
          px: { xs: 2, sm: 4, md: 6 }, py: 5,
        }}>
          <Box sx={{ width: '100%', maxWidth: 400 }}>
            <Box sx={{
              background: theme.palette.background.paper,
              border: `1px solid ${theme.palette.divider}`,
              borderRadius: '16px',
              p: { xs: 3.5, sm: 4.5 },
              boxShadow: theme.shadows[2],
            }}>
              <AnimatePresence mode="wait">
                {step === 'credentials' && (
                  <motion.div key="creds"
                    initial={{ opacity: 0, x: 16 }} animate={{ opacity: 1, x: 0 }}
                    exit={{ opacity: 0, x: -16 }} transition={{ duration: 0.2, ease: 'easeOut' }}>
                    <CredentialStep
                      form={credForm} loading={loading} error={error} setError={setError}
                      showPass={showPass} setShowPass={setShowPass}
                      onSubmit={onCredentials} attempts={attempts} theme={theme} />
                  </motion.div>
                )}
                {step === 'totp' && (
                  <motion.div key="totp"
                    initial={{ opacity: 0, x: 16 }} animate={{ opacity: 1, x: 0 }}
                    exit={{ opacity: 0, x: -16 }} transition={{ duration: 0.2, ease: 'easeOut' }}>
                    <TotpStep
                      digits={totpDigits} refs={totpRefs}
                      onDigit={handleTotpDigit} onPaste={handleTotpPaste}
                      loading={loading} error={error} setError={setError}
                      onBack={() => { setStep('credentials'); setError(''); setTotpDigits(['','','','','','']) }}
                      onUseBackup={() => { setStep('backup'); setError('') }}
                      attempts={attempts} theme={theme} />
                  </motion.div>
                )}
                {step === 'backup' && (
                  <motion.div key="backup"
                    initial={{ opacity: 0, x: 16 }} animate={{ opacity: 1, x: 0 }}
                    exit={{ opacity: 0, x: -16 }} transition={{ duration: 0.2, ease: 'easeOut' }}>
                    <BackupStep
                      form={backupForm} loading={loading} error={error} setError={setError}
                      onSubmit={onBackupCode}
                      onBack={() => { setStep('totp'); setError('') }}
                      theme={theme} />
                  </motion.div>
                )}
              </AnimatePresence>
            </Box>
          </Box>
        </Box>
      </Box>

      <GovernmentFooter />
    </Box>
  )
}

// ─── Shared field styles — pure theme tokens ──────────────────────────────────
function fieldSx(theme: Theme) {
  const primary = theme.palette.primary.main
  return {
    '& .MuiOutlinedInput-root': {
      borderRadius: '10px',
      background: alpha(theme.palette.text.primary, 0.02),
      '& fieldset': {
        borderColor: theme.palette.divider,
        transition: 'border-color 0.16s',
      },
      '&:hover fieldset': { borderColor: alpha(theme.palette.text.primary, 0.3) },
      '&.Mui-focused fieldset': { borderColor: primary, borderWidth: '1.5px' },
    },
    '& .MuiInputLabel-root': {
      fontSize: '0.875rem',
      color: theme.palette.text.secondary,
      '&.Mui-focused': { color: primary },
    },
    '& .MuiOutlinedInput-input': {
      fontSize: '0.9rem',
      color: theme.palette.text.primary,
      fontFamily: theme.typography.fontFamily,
    },
    '& .MuiFormHelperText-root': { fontSize: '0.72rem' },
  }
}

// ─── Step heading component ───────────────────────────────────────────────────
function StepHeading({ icon, title, subtitle, iconColor, theme }: {
  icon: React.ReactNode; title: string; subtitle: string
  iconColor?: string; theme: Theme
}) {
  const color = iconColor ?? theme.palette.primary.main
  return (
    <Box sx={{ mb: 3.5 }}>
      <Box sx={{
        display: 'inline-flex', alignItems: 'center', justifyContent: 'center',
        width: 40, height: 40, borderRadius: '10px', mb: 2,
        background: alpha(color, 0.08),
        border: `1px solid ${alpha(color, 0.18)}`,
      }}>
        <Box sx={{ color, display: 'flex', fontSize: 20 }}>{icon}</Box>
      </Box>
      <Typography sx={{
        fontSize: '1.4rem', fontWeight: 700,
        color: theme.palette.text.primary,
        letterSpacing: '-0.025em', lineHeight: 1.15, mb: 0.5,
        fontFamily: '"Playfair Display", Georgia, serif',
      }}>
        {title}
      </Typography>
      <Typography sx={{
        fontSize: '0.825rem',
        color: theme.palette.text.secondary,
        fontFamily: theme.typography.fontFamily,
      }}>
        {subtitle}
      </Typography>
    </Box>
  )
}

// ─── Credential Step ──────────────────────────────────────────────────────────
function CredentialStep({ form, loading, error, setError, showPass, setShowPass, onSubmit, attempts, theme }: {
  form: ReturnType<typeof useForm<CredForm>>
  loading: boolean; error: string; setError: (e: string) => void
  showPass: boolean; setShowPass: (v: boolean) => void
  onSubmit: (d: CredForm) => void; attempts: number; theme: Theme
}) {
  const { control, handleSubmit, formState: { errors } } = form
  const primary = theme.palette.primary.main
  const isLocked = error.toLowerCase().includes('locked')

  return (
    <Box>
      <Box sx={{ mb: 3.5 }}>
        <Typography sx={{
          fontSize: '1.4rem', fontWeight: 700,
          color: theme.palette.text.primary,
          letterSpacing: '-0.025em', lineHeight: 1.15, mb: 0.5,
          fontFamily: '"Playfair Display", Georgia, serif',
        }}>
          Sign in
        </Typography>
        <Typography sx={{
          fontSize: '0.825rem', color: theme.palette.text.secondary,
          fontFamily: theme.typography.fontFamily,
        }}>
          Enter your credentials to access the console
        </Typography>
      </Box>

      <AnimatePresence>
        {error && (
          <motion.div initial={{ opacity: 0, y: -6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}>
            <Alert severity={isLocked ? 'warning' : 'error'} onClose={() => setError('')}
              sx={{ mb: 2.5, borderRadius: '10px', fontSize: '0.8rem' }}>
              {error}
              {attempts >= 3 && !isLocked && (
                <Box sx={{ mt: 0.4, fontSize: '0.75rem', opacity: 0.85 }}>
                  {5 - attempts} attempt(s) remaining before lockout.
                </Box>
              )}
            </Alert>
          </motion.div>
        )}
      </AnimatePresence>

      <Box component="form" onSubmit={handleSubmit(onSubmit)} noValidate sx={{ display: 'flex', flexDirection: 'column', gap: 2.5 }}>
        <Controller name="email" control={control} render={({ field }) => (
          <TextField {...field} label="Email or Username" fullWidth autoFocus
            autoComplete="username" error={!!errors.email} helperText={errors.email?.message}
            slotProps={{ input: { startAdornment: (
              <InputAdornment position="start">
                <PersonOutlined sx={{ fontSize: 17, color: alpha(theme.palette.text.secondary, 0.5) }} />
              </InputAdornment>
            ) } }}
            sx={fieldSx(theme)}
          />
        )} />

        <Controller name="password" control={control} render={({ field }) => (
          <TextField {...field} label="Password" type={showPass ? 'text' : 'password'} fullWidth
            autoComplete="current-password" error={!!errors.password} helperText={errors.password?.message}
            slotProps={{ input: {
              startAdornment: (
                <InputAdornment position="start">
                  <LockOutlined sx={{ fontSize: 17, color: alpha(theme.palette.text.secondary, 0.5) }} />
                </InputAdornment>
              ),
              endAdornment: (
                <InputAdornment position="end">
                  <IconButton size="small" onClick={() => setShowPass(!showPass)} edge="end" tabIndex={-1}>
                    {showPass
                      ? <VisibilityOff sx={{ fontSize: 17, color: alpha(theme.palette.text.secondary, 0.4) }} />
                      : <Visibility    sx={{ fontSize: 17, color: alpha(theme.palette.text.secondary, 0.4) }} />}
                  </IconButton>
                </InputAdornment>
              ),
            } }}
            sx={fieldSx(theme)}
          />
        )} />

        <Button type="submit" fullWidth variant="contained" disabled={loading} color="primary"
          endIcon={!loading && <ArrowForwardRounded sx={{ fontSize: 18 }} />}
          sx={{
            mt: 0.5, py: 1.5,
            fontSize: '0.875rem', fontWeight: 600,
            borderRadius: '10px',
            fontFamily: theme.typography.fontFamily,
            letterSpacing: '0.01em',
            boxShadow: `0 4px 16px ${alpha(primary, 0.28)}`,
            transition: 'all 0.18s ease',
            '&:hover:not(:disabled)': {
              boxShadow: `0 6px 24px ${alpha(primary, 0.4)}`,
              transform: 'translateY(-1px)',
            },
            '&:active:not(:disabled)': { transform: 'translateY(0)' },
          }}
        >
          {loading ? <CircularProgress size={18} color="inherit" /> : 'Continue'}
        </Button>
      </Box>
    </Box>
  )
}

// ─── TOTP Step ────────────────────────────────────────────────────────────────
function TotpStep({ digits, refs, onDigit, onPaste, loading, error, setError, onBack, onUseBackup, attempts, theme }: {
  digits: string[]; refs: React.MutableRefObject<(HTMLInputElement | null)[]>
  onDigit: (i: number, v: string) => void; onPaste: (e: React.ClipboardEvent) => void
  loading: boolean; error: string; setError: (e: string) => void
  onBack: () => void; onUseBackup: () => void; attempts: number; theme: Theme
}) {
  const primary = theme.palette.primary.main
  const boxBg  = alpha(theme.palette.text.primary, 0.03)
  const boxBdr = theme.palette.divider

  return (
    <Box>
      <StepHeading
        icon={<SmsRounded fontSize="inherit" />}
        title="Two-step verification"
        subtitle="Enter the 6-digit code from your authenticator app"
        theme={theme}
      />

      <AnimatePresence>
        {error && (
          <motion.div initial={{ opacity: 0, y: -6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}>
            <Alert severity="error" onClose={() => setError('')}
              sx={{ mb: 2.5, borderRadius: '10px', fontSize: '0.8rem' }}>
              {error}
              {attempts >= 3 && <Box sx={{ mt: 0.4, fontSize: '0.75rem', opacity: 0.85 }}>Check your device clock is accurate.</Box>}
            </Alert>
          </motion.div>
        )}
      </AnimatePresence>

      {/* OTP boxes — underline style */}
      <Box sx={{ display: 'flex', gap: 1.25, mb: 3.5, justifyContent: 'center' }} onPaste={onPaste}>
        {digits.map((d, i) => (
          <Box key={i} component="input"
            ref={(el: HTMLInputElement | null) => { refs.current[i] = el }}
            type="text" inputMode="numeric" maxLength={1} value={d} autoFocus={i === 0}
            onChange={(e: React.ChangeEvent<HTMLInputElement>) => onDigit(i, e.target.value)}
            onKeyDown={(e: React.KeyboardEvent) => { if (e.key === 'Backspace' && !d && i > 0) refs.current[i - 1]?.focus() }}
            sx={{
              width: 46, height: 54,
              textAlign: 'center', border: 0, outline: 'none',
              fontSize: '1.4rem', fontWeight: 700,
              color: theme.palette.text.primary,
              background: d ? alpha(primary, 0.06) : boxBg,
              borderBottom: `2px solid ${d ? primary : boxBdr}`,
              borderRadius: '8px 8px 0 0',
              fontFamily: '"DM Mono", monospace',
              transition: 'all 0.15s ease',
              '&:focus': {
                background: alpha(primary, 0.05),
                borderBottom: `2px solid ${primary}`,
              },
            }}
          />
        ))}
      </Box>

      {loading && (
        <LinearProgress color="primary" sx={{
          mb: 2.5, height: 2, borderRadius: 1,
          background: alpha(primary, 0.1),
        }} />
      )}

      <Box sx={{ display: 'flex', flexDirection: 'column', gap: 0.5 }}>
        <Button variant="text" onClick={onUseBackup} startIcon={<KeyRounded sx={{ fontSize: 15 }} />}
          sx={{
            fontSize: '0.78rem', color: theme.palette.text.secondary,
            fontFamily: theme.typography.fontFamily,
            justifyContent: 'flex-start', px: 0,
            '&:hover': { color: theme.palette.text.primary, background: 'transparent' },
          }}>
          Use a backup recovery code
        </Button>
        <Button variant="text" onClick={onBack}
          sx={{
            fontSize: '0.78rem', color: alpha(theme.palette.text.secondary, 0.6),
            fontFamily: theme.typography.fontFamily,
            justifyContent: 'flex-start', px: 0,
            '&:hover': { color: theme.palette.text.secondary, background: 'transparent' },
          }}>
          ← Back to login
        </Button>
      </Box>
    </Box>
  )
}

// ─── Backup Code Step ─────────────────────────────────────────────────────────
function BackupStep({ form, loading, error, setError, onSubmit, onBack, theme }: {
  form: ReturnType<typeof useForm<BackupForm>>
  loading: boolean; error: string; setError: (e: string) => void
  onSubmit: (d: BackupForm) => void; onBack: () => void; theme: Theme
}) {
  const { control, handleSubmit, formState: { errors } } = form
  const amber = theme.palette.warning.main

  return (
    <Box>
      <StepHeading
        icon={<KeyRounded fontSize="inherit" />}
        title="Recovery code"
        subtitle="Enter one of your single-use backup codes"
        iconColor={amber}
        theme={theme}
      />

      <AnimatePresence>
        {error && (
          <motion.div initial={{ opacity: 0, y: -6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}>
            <Alert severity="error" onClose={() => setError('')}
              sx={{ mb: 2.5, borderRadius: '10px', fontSize: '0.8rem' }}>
              {error}
            </Alert>
          </motion.div>
        )}
      </AnimatePresence>

      <Box component="form" onSubmit={handleSubmit(onSubmit)} sx={{ display: 'flex', flexDirection: 'column', gap: 2.5 }}>
        <Controller name="backupCode" control={control} render={({ field }) => (
          <TextField {...field} label="Backup Code" fullWidth autoFocus
            placeholder="XXXX-XXXX-XXXX"
            error={!!errors.backupCode} helperText={errors.backupCode?.message}
            slotProps={{ input: { sx: { fontFamily: '"DM Mono", monospace', letterSpacing: '0.08em', textTransform: 'uppercase' } } }}
            sx={fieldSx(theme)}
          />
        )} />

        <Button type="submit" fullWidth variant="contained" disabled={loading} color="warning"
          sx={{
            py: 1.5, fontSize: '0.875rem', fontWeight: 600,
            borderRadius: '10px',
            fontFamily: theme.typography.fontFamily,
            boxShadow: `0 4px 16px ${alpha(amber, 0.25)}`,
            '&:hover:not(:disabled)': { boxShadow: `0 6px 24px ${alpha(amber, 0.4)}`, transform: 'translateY(-1px)' },
            '&:active:not(:disabled)': { transform: 'translateY(0)' },
          }}>
          {loading ? <CircularProgress size={18} color="inherit" /> : 'Verify Code'}
        </Button>

        <Button variant="text" fullWidth onClick={onBack}
          sx={{
            fontSize: '0.78rem', color: theme.palette.text.secondary,
            fontFamily: theme.typography.fontFamily,
            '&:hover': { color: theme.palette.text.primary, background: 'transparent' },
          }}>
          ← Back to authenticator code
        </Button>
      </Box>
    </Box>
  )
}