import { useState } from 'react'
import {
  Box, Typography, TextField, Button, CircularProgress,
  Dialog, DialogContent, Alert, alpha, InputAdornment, IconButton,
} from '@mui/material'
import {
  WarningAmberRounded, LockOutlined, Visibility, VisibilityOff,
  LockOpen,
} from '@mui/icons-material'
import { motion } from 'framer-motion'
import { useTheme } from '@mui/material/styles'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { useSnackbar } from 'notistack'
import { userApi } from '@/api'
import { useAuthStore } from '@/store/auth'

interface Props {
  open:    boolean
  onClose: () => void
  userId:  string
}

export function DisableMfaDialog({ open, onClose, userId }: Props) {
  const theme   = useTheme()
  const isDark  = theme.palette.mode === 'dark'
  const qc      = useQueryClient()
  const { updateUser } = useAuthStore()
  const { enqueueSnackbar } = useSnackbar()

  const [password,  setPassword]  = useState('')
  const [showPass,  setShowPass]  = useState(false)
  const [error,     setError]     = useState('')

  const mutation = useMutation({
    mutationFn: () => userApi.disableMfa(userId, password),
    onSuccess: () => {
      updateUser({ mfaEnabled: false })
      qc.invalidateQueries({ queryKey: ['user', userId] })
      enqueueSnackbar('Two-factor authentication disabled.', { variant: 'warning' })
      handleClose()
    },
    onError: (e: Error) => setError(e.message),
  })

  const handleClose = () => {
    setPassword(''); setError(''); setShowPass(false); onClose()
  }

  const warnColor = '#f59e0b'

  return (
    <Dialog
      open={open}
      onClose={mutation.isPending ? undefined : handleClose}
      maxWidth="xs"
      fullWidth
      PaperProps={{
        sx: {
          background: isDark ? '#0d0f1c' : '#fff',
          border: `1px solid ${alpha(warnColor, 0.25)}`,
          borderRadius: '20px',
          overflow: 'hidden',
        },
      }}
    >
      <DialogContent sx={{ p: 0 }}>
        {/* Warning header */}
        <Box sx={{
          background: alpha(warnColor, 0.06),
          borderBottom: `1px solid ${alpha(warnColor, 0.15)}`,
          px: 3, py: 2.5, textAlign: 'center',
        }}>
          <motion.div
            initial={{ scale: 0.8, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            transition={{ type: 'spring', stiffness: 300 }}
          >
            <Box sx={{
              display: 'inline-flex', p: 1.75, borderRadius: '50%', mb: 1.5,
              background: alpha(warnColor, 0.12),
              border: `1px solid ${alpha(warnColor, 0.25)}`,
            }}>
              <LockOpen sx={{ fontSize: 32, color: warnColor }} />
            </Box>
          </motion.div>
          <Typography sx={{ fontWeight: 800, fontSize: '1.125rem', color: 'text.primary', mb: 0.5 }}>
            Disable Two-Factor Auth?
          </Typography>
          <Typography sx={{ fontSize: '0.875rem', color: 'text.secondary', lineHeight: 1.6 }}>
            This will remove MFA protection from your account. Your account will rely on password alone.
          </Typography>
        </Box>

        <Box sx={{ px: 3, py: 3 }}>
          <Alert
            severity="warning"
            icon={<WarningAmberRounded />}
            sx={{ mb: 3, borderRadius: '10px', fontSize: '0.8125rem' }}
          >
            Disabling MFA significantly reduces your account security. Only do this if you understand the risks.
          </Alert>

          {error && (
            <Alert severity="error" sx={{ mb: 2, borderRadius: '10px', fontSize: '0.875rem' }} onClose={() => setError('')}>
              {error}
            </Alert>
          )}

          <Typography sx={{ fontSize: '0.875rem', color: 'text.secondary', mb: 1.5 }}>
            Enter your current password to confirm:
          </Typography>

          <TextField
            label="Current Password"
            type={showPass ? 'text' : 'password'}
            value={password}
            onChange={e => { setPassword(e.target.value); setError('') }}
            fullWidth
            autoFocus
            onKeyDown={e => { if (e.key === 'Enter' && password) mutation.mutate() }}
            slotProps={{
              input: {
                startAdornment: (
                  <InputAdornment position="start">
                    <LockOutlined sx={{ fontSize: 18, color: 'text.disabled' }} />
                  </InputAdornment>
                ),
                endAdornment: (
                  <InputAdornment position="end">
                    <IconButton size="small" onClick={() => setShowPass(s => !s)} edge="end">
                      {showPass
                        ? <VisibilityOff sx={{ fontSize: 18 }} />
                        : <Visibility sx={{ fontSize: 18 }} />}
                    </IconButton>
                  </InputAdornment>
                ),
              },
            }}
            sx={{ mb: 3 }}
          />

          <Box sx={{ display: 'flex', gap: 1.5 }}>
            <Button
              onClick={handleClose}
              variant="outlined"
              fullWidth
              disabled={mutation.isPending}
              sx={{ borderRadius: '10px', color: 'text.secondary' }}
            >
              Cancel
            </Button>
            <Button
              onClick={() => mutation.mutate()}
              variant="contained"
              fullWidth
              disabled={!password || mutation.isPending}
              sx={{
                borderRadius: '10px',
                background: `linear-gradient(135deg, #d97706, ${warnColor})`,
                '&:hover': { boxShadow: `0 4px 20px ${alpha(warnColor, 0.4)}` },
              }}
            >
              {mutation.isPending
                ? <CircularProgress size={18} color="inherit" />
                : 'Disable MFA'}
            </Button>
          </Box>
        </Box>
      </DialogContent>
    </Dialog>
  )
}
