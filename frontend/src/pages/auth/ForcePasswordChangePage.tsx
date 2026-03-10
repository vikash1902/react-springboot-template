import { useState } from 'react'
import { useNavigate } from 'react-router'
import {
  Box, Typography, Button, TextField, InputAdornment, IconButton,
  CircularProgress, Alert, Dialog, DialogContent, alpha, Divider,
} from '@mui/material'
import {
  LockResetOutlined, SaveOutlined, Visibility, VisibilityOff,
  WarningAmberRounded,
} from '@mui/icons-material'
import { useForm, Controller } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { useTheme } from '@mui/material/styles'
import { useMutation } from '@tanstack/react-query'
import { useSnackbar } from 'notistack'
import { authApi } from '@/api'
import { useAuthStore } from '@/store/auth'
import { PasswordStrengthBar } from '@/components/common/PasswordStrengthBar'

const pwSchema = z.object({
  current: z.string().min(1, 'Current password required'),
  next: z
    .string()
    .min(12, 'Must be 12+ characters')
    .regex(/[A-Z]/, 'Must include uppercase letter')
    .regex(/\d/, 'Must include number')
    .regex(/[^a-zA-Z0-9]/, 'Must include special character'),
  confirm: z.string(),
}).refine(d => d.next === d.confirm, {
  message: "Passwords don't match",
  path: ['confirm'],
})

type PwForm = z.infer<typeof pwSchema>

export default function ForcePasswordChangePage() {
  const navigate = useNavigate()
  const theme = useTheme()
  const isDark = theme.palette.mode === 'dark'
  const accent = theme.palette.primary.main
  const { isAuthenticated, user, updateUser } = useAuthStore()
  const { enqueueSnackbar } = useSnackbar()

  const [showCurr, setShowCurr] = useState(false)
  const [showNew, setShowNew] = useState(false)
  const [showConfirm, setShowConfirm] = useState(false)

  const { control, handleSubmit, watch, formState: { errors, isDirty } } = useForm<PwForm>({
    resolver: zodResolver(pwSchema),
    defaultValues: { current: '', next: '', confirm: '' },
  })

  const newPassword = watch('next', '')

  const changePwMut = useMutation({
    mutationFn: (d: PwForm) => authApi.changePassword(d.current, d.next),
    onSuccess: () => {
      // Update local store to clear mustChangePassword flag
      updateUser({ mustChangePassword: false })
      enqueueSnackbar('Password updated successfully! Redirecting...', { variant: 'success' })
      setTimeout(() => navigate('/dashboard'), 1500)
    },
    onError: (e: Error) => {
      // SECURITY: Detect authentication-related errors and handle them specially
      const errorMsg = e.message.toLowerCase()
      const isSessionError =
        errorMsg.includes('401') ||
        errorMsg.includes('unauthorized') ||
        errorMsg.includes('token') ||
        errorMsg.includes('expired') ||
        errorMsg.includes('session')

      if (isSessionError) {
        // Session has expired — user needs to re-authenticate
        enqueueSnackbar(
          'Your session has expired. Please log in again to continue.',
          { variant: 'error', autoHideDuration: 5000 }
        )
        // Logout to clear invalid tokens
        useAuthStore.getState().logout()
        // Redirect to login after a brief delay
        setTimeout(() => {
          navigate('/login?reason=session_expired', { replace: true })
        }, 1000)
      } else {
        // Generic error (wrong password, validation error, etc.)
        enqueueSnackbar(e.message, { variant: 'error' })
      }
    },
  })

  // Redirect if not authenticated or normal password flow
  if (!isAuthenticated) {
    navigate('/login', { replace: true })
    return null
  }

  if (!user?.mustChangePassword) {
    navigate('/dashboard', { replace: true })
    return null
  }

  return (
    <Dialog
      open
      onClose={() => {}}
      maxWidth="sm"
      fullWidth
      disableEscapeKeyDown
      PaperProps={{
        sx: {
          background: isDark ? '#0d0f1c' : '#fff',
          borderRadius: '20px',
          overflow: 'hidden',
        },
      }}
    >
      <DialogContent sx={{ p: 0 }}>
        {/* Header */}
        <Box sx={{
          background: `linear-gradient(135deg, ${alpha(accent, isDark ? 0.15 : 0.06)}, transparent)`,
          borderBottom: `1px solid ${isDark ? 'rgba(255,255,255,0.07)' : 'rgba(0,0,0,0.08)'}`,
          px: 3, py: 3,
        }}>
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5, mb: 1 }}>
            <Box sx={{
              p: 1, borderRadius: '10px',
              background: alpha(accent, 0.12), border: `1px solid ${alpha(accent, 0.2)}`,
            }}>
              <LockResetOutlined sx={{ fontSize: 20, color: accent }} />
            </Box>
            <Box>
              <Typography sx={{ fontWeight: 800, fontSize: '1.125rem', color: 'text.primary' }}>
                Set Your Password
              </Typography>
              <Typography sx={{ fontSize: '0.8125rem', color: 'text.secondary', mt: 0.25 }}>
                This is your first login. Please change your temporary password.
              </Typography>
            </Box>
          </Box>

          <Alert severity="warning" sx={{ mt: 2, borderRadius: '10px', fontSize: '0.8125rem' }} icon={<WarningAmberRounded />}>
            You must complete this step before accessing the dashboard.
          </Alert>
        </Box>

        {/* Form */}
        <Box sx={{ p: 3 }}>
          <Box component="form" onSubmit={handleSubmit(d => changePwMut.mutate(d))} noValidate>
            {/* Current password */}
            <Controller name="current" control={control} render={({ field }) => (
              <TextField
                {...field}
                label="Temporary Password"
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
                sx={{ mt: 1.5, mb: 3 }}
              />
            )} />

            <Button
              type="submit"
              variant="contained"
              fullWidth
              disabled={changePwMut.isPending || !isDirty}
              startIcon={
                changePwMut.isPending
                  ? <CircularProgress size={16} color="inherit" />
                  : <SaveOutlined />
              }
              sx={{ borderRadius: '10px', py: 1.25 }}
            >
              {changePwMut.isPending ? 'Updating…' : 'Set Password & Continue'}
            </Button>
          </Box>
        </Box>
      </DialogContent>
    </Dialog>
  )
}
