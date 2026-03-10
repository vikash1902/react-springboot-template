import { useState } from 'react'
import { useNavigate } from 'react-router'
import Grid from '@mui/material/Grid'
import {
  Box, Button, TextField, Typography, Alert, CircularProgress,
  InputAdornment, IconButton, FormControlLabel, Checkbox, alpha, Tooltip,
  Dialog, DialogTitle, DialogContent, DialogActions,
} from '@mui/material'
import {
  ArrowBackOutlined, Visibility, VisibilityOff, ContentCopy, CheckRounded,
  RefreshOutlined,
} from '@mui/icons-material'
import { useForm, Controller } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { useTheme } from '@mui/material/styles'
import { useSnackbar } from 'notistack'
import { motion } from 'framer-motion'
import { userApi } from '@/api'
import { RoleBadge, GlassCard } from '@/components/common'
import { PasswordStrengthBar } from '@/components/common/PasswordStrengthBar'
import type { RoleName } from '@/types'

const ROLES: RoleName[] = ['admin', 'manager', 'user']

const schema = z.object({
  username:           z.string().min(3, 'Min 3 chars').regex(/^[a-z0-9._-]+$/, 'Lowercase, numbers, dots, hyphens only'),
  email:              z.string().email('Valid email required'),
  password:           z.string().min(12, 'Min 12 characters').regex(/^(?=.*[A-Z])(?=.*\d)(?=.*[^a-zA-Z0-9])/, 'Must include uppercase, number & symbol'),
  firstName:          z.string().min(1, 'Required'),
  lastName:           z.string().min(1, 'Required'),
  phone:              z.string().optional(),
  roles:              z.array(z.string()).min(1, 'Select at least one role'),
  mustChangePassword: z.boolean(),
})
type Form = z.infer<typeof schema>

export default function CreateUserPage() {
  const navigate  = useNavigate()
  const qc        = useQueryClient()
  const theme     = useTheme()
  const isDark    = theme.palette.mode === 'dark'
  // const accent    = theme.palette.primary.main
  const { enqueueSnackbar } = useSnackbar()
  const [showPass, setShowPass] = useState(false)
  const [tempPassword, setTempPassword] = useState<string | null>(null)
  const [showTempPasswordDialog, setShowTempPasswordDialog] = useState(false)
  const [copied, setCopied] = useState(false)

  const { control, handleSubmit, watch, setValue, formState: { errors } } = useForm<Form>({
    resolver: zodResolver(schema),
    defaultValues: {
      username: '', email: '', password: '', firstName: '', lastName: '',
      phone: '', roles: ['user'], mustChangePassword: false,
    },
  })

  const selectedRoles = watch('roles')

  const createMut = useMutation({
    mutationFn: (d: Form) => userApi.create({ ...d, roles: d.roles as RoleName[] }),
    onSuccess: (user: { id: string; firstName: string; lastName: string }) => {
      qc.invalidateQueries({ queryKey: ['users'] })
      enqueueSnackbar(`${user.firstName} ${user.lastName} created!`, { variant: 'success' })
      navigate(`/users/${user.id}`)
    },
    onError: (e: Error) => enqueueSnackbar(e.message, { variant: 'error' }),
  })

  const generateTempPwMut = useMutation({
    mutationFn: () => userApi.generateTemporaryPassword(),
    onSuccess: (res: { password: string }) => {
      setTempPassword(res.password)
      setValue('password', res.password)
      setShowTempPasswordDialog(true)
      enqueueSnackbar('Temporary password generated', { variant: 'success' })
    },
    onError: (e: Error) => enqueueSnackbar(e.message, { variant: 'error' }),
  })

  const handleCopyPassword = () => {
    if (tempPassword) {
      navigator.clipboard.writeText(tempPassword)
      setCopied(true)
      setTimeout(() => setCopied(false), 2000)
    }
  }

  const mustChangePassword = watch('mustChangePassword')

  function toggleRole(role: RoleName) {
    const current = selectedRoles as RoleName[]
    setValue('roles', current.includes(role) ? current.filter(r => r !== role) : [...current, role], { shouldValidate: true })
  }

  const border = isDark ? 'rgba(255,255,255,0.07)' : 'rgba(0,0,0,0.08)'

  return (
    <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.25 }}>
      <Box sx={{ display: 'flex', alignItems: 'center', gap: 2, mb: 3 }}>
        <IconButton onClick={() => navigate('/users')} sx={{ border: `1px solid ${border}`, borderRadius: '10px' }}>
          <ArrowBackOutlined sx={{ fontSize: 18 }} />
        </IconButton>
        <Typography variant="h5" sx={{ fontWeight: 800 }}>Create User</Typography>
      </Box>

      <Box component="form" onSubmit={handleSubmit(d => createMut.mutate(d))}>
        <Grid container spacing={2.5}>
          {/* ── Left column: Fields ── */}
          <Grid size={{ xs: 12, md: 7 }}>
            <GlassCard>
              <Typography sx={{ fontWeight: 700, mb: 2.5 }}>Account Information</Typography>
              <Grid container spacing={2}>
                <Grid size={{ xs: 12, sm: 6 }}>
                  <Controller name="firstName" control={control} render={({ field }) => (
                    <TextField
                      {...field}
                      label="First Name"
                      fullWidth
                      error={!!errors.firstName}
                      helperText={errors.firstName?.message}
                    />
                  )} />
                </Grid>
                <Grid size={{ xs: 12, sm: 6 }}>
                  <Controller name="lastName" control={control} render={({ field }) => (
                    <TextField
                      {...field}
                      label="Last Name"
                      fullWidth
                      error={!!errors.lastName}
                      helperText={errors.lastName?.message}
                    />
                  )} />
                </Grid>
                <Grid size={{ xs: 12, sm: 6 }}>
                  <Controller name="username" control={control} render={({ field }) => (
                    <TextField
                      {...field}
                      label="Username"
                      fullWidth
                      error={!!errors.username}
                      helperText={errors.username?.message}
                      slotProps={{ input: { startAdornment: <InputAdornment position="start">@</InputAdornment> } }}
                    />
                  )} />
                </Grid>
                <Grid size={{ xs: 12, sm: 6 }}>
                  <Controller name="phone" control={control} render={({ field }) => (
                    <TextField
                      {...field}
                      label="Phone (optional)"
                      fullWidth
                    />
                  )} />
                </Grid>
                <Grid size={{ xs: 12 }}>
                  <Controller name="email" control={control} render={({ field }) => (
                    <TextField
                      {...field}
                      label="Email"
                      type="email"
                      fullWidth
                      error={!!errors.email}
                      helperText={errors.email?.message}
                    />
                  )} />
                </Grid>
                <Grid size={{ xs: 12 }}>
                  <Controller name="password" control={control} render={({ field }) => (
                    <TextField
                      {...field}
                      label="Password"
                      type={showPass ? 'text' : 'password'}
                      fullWidth
                      error={!!errors.password}
                      helperText={errors.password?.message}
                      slotProps={{
                        input: {
                          endAdornment: (
                            <InputAdornment position="end">
                              <IconButton size="small" onClick={() => setShowPass(p => !p)} edge="end">
                                {showPass ? <VisibilityOff sx={{ fontSize: 18 }} /> : <Visibility sx={{ fontSize: 18 }} />}
                              </IconButton>
                            </InputAdornment>
                          ),
                        },
                      }}
                    />
                  )} />
                </Grid>
                <Grid size={{ xs: 12 }}>
                  {watch('password') && (
                    <Box sx={{ mb: 1 }}>
                      <PasswordStrengthBar password={watch('password')} showChecks />
                    </Box>
                  )}
                  <Controller name="mustChangePassword" control={control} render={({ field }) => (
                    <FormControlLabel
                      control={<Checkbox {...field} checked={field.value} size="small" />}
                      label={<Typography sx={{ fontSize: '0.875rem' }}>Require password change on first login</Typography>}
                    />
                  )} />
                  {mustChangePassword && (
                    <Box sx={{ mt: 1.5, pt: 1.5, borderTop: `1px solid ${border}` }}>
                      <Tooltip title="Generate a secure temporary password">
                        <Button
                          fullWidth
                          variant="outlined"
                          size="small"
                          startIcon={<RefreshOutlined />}
                          onClick={() => generateTempPwMut.mutate()}
                          disabled={generateTempPwMut.isPending}
                          sx={{ textTransform: 'none' }}
                        >
                          {generateTempPwMut.isPending ? 'Generating…' : 'Generate Temporary Password'}
                        </Button>
                      </Tooltip>
                      {tempPassword && (
                        <Alert severity="info" sx={{ mt: 1.5, fontSize: '0.8125rem' }}>
                          Temporary password generated. The user will be required to change it on first login.
                        </Alert>
                      )}
                    </Box>
                  )}
                </Grid>
              </Grid>
            </GlassCard>
          </Grid>

          {/* ── Right column: Roles ── */}
          <Grid size={{ xs: 12, md: 5 }}>
            <GlassCard>
              <Typography sx={{ fontWeight: 700, mb: 0.5 }}>Roles</Typography>
              <Typography sx={{ fontSize: '0.8125rem', color: 'text.secondary', mb: 2 }}>
                Assign one or more roles to the user
              </Typography>
              {errors.roles && (
                <Alert severity="error" sx={{ mb: 1.5 }}>{errors.roles.message}</Alert>
              )}
              {ROLES.map(role => {
                const selected = (selectedRoles as RoleName[]).includes(role)
                const roleColors: Record<string, string> = {
                  admin: '#a78bfa', manager: '#60a5fa', user: '#34d399',
                }
                const c = roleColors[role] ?? '#94a3b8'
                return (
                  <Box
                    key={role}
                    onClick={() => toggleRole(role)}
                    sx={{
                      p: 2, mb: 1.5, borderRadius: '12px', cursor: 'pointer',
                      border: `1.5px solid ${selected ? alpha(c, 0.5) : border}`,
                      background: selected ? alpha(c, 0.07) : 'transparent',
                      transition: 'all 0.15s',
                      '&:hover': { border: `1.5px solid ${alpha(c, 0.4)}` },
                    }}
                  >
                    <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                      <Box>
                        <RoleBadge role={role} />
                        <Typography sx={{ fontSize: '0.75rem', color: 'text.disabled', mt: 0.5 }}>
                          {role === 'admin' && 'Full system access'}
                          {role === 'manager' && 'Manage users & view audit logs'}
                          {role === 'user' && 'Read-only access'}
                        </Typography>
                      </Box>
                      {selected && (
                        <Box sx={{ width: 18, height: 18, borderRadius: '50%', background: alpha(c, 0.2), display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                          <Box sx={{ width: 8, height: 8, borderRadius: '50%', background: c }} />
                        </Box>
                      )}
                    </Box>
                  </Box>
                )
              })}
            </GlassCard>

            <Box sx={{ mt: 2, display: 'flex', gap: 1.5 }}>
              <Button
                fullWidth
                variant="contained"
                type="submit"
                disabled={createMut.isPending}
                startIcon={createMut.isPending ? <CircularProgress size={16} color="inherit" /> : null}
                sx={{ py: 1.5 }}
              >
                {createMut.isPending ? 'Creating…' : 'Create User'}
              </Button>
              <Button
                variant="outlined"
                onClick={() => navigate('/users')}
                sx={{ color: 'text.secondary', minWidth: 90 }}
              >
                Cancel
              </Button>
            </Box>
          </Grid>
        </Grid>
      </Box>

      {/* Temporary password dialog */}
      <Dialog
        open={showTempPasswordDialog}
        onClose={() => setShowTempPasswordDialog(false)}
        maxWidth='sm'
        fullWidth
      >
        <DialogTitle sx={{ fontWeight: 700 }}>
          Temporary Password Generated
        </DialogTitle>
        <DialogContent sx={{ py: 2 }}>
          <Alert severity='info' sx={{ mb: 2 }}>
            Share this temporary password with the user. They will be required to change it on their first login.
          </Alert>
          <Box>
            <Typography sx={{ fontSize: '0.75rem', fontWeight: 700, color: 'text.disabled', mb: 1, textTransform: 'uppercase' }}>
              Password
            </Typography>
            <Box sx={{
              p: 1.5,
              borderRadius: '8px',
              background: isDark ? 'rgba(255,255,255,0.05)' : 'rgba(0,0,0,0.02)',
              border: `1px solid ${border}`,
              display: 'flex',
              alignItems: 'center',
              gap: 1,
            }}>
              <Typography sx={{
                flex: 1,
                fontFamily: '"JetBrains Mono", monospace',
                fontSize: '0.9375rem',
                letterSpacing: '0.05em',
                color: 'text.primary',
                userSelect: 'all',
              }}>
                {tempPassword}
              </Typography>
              <Tooltip title={copied ? 'Copied!' : 'Copy'}>
                <IconButton size='small' onClick={handleCopyPassword}>
                  {copied ? <CheckRounded sx={{ fontSize: 16, color: 'success.main' }} /> : <ContentCopy sx={{ fontSize: 16 }} />}
                </IconButton>
              </Tooltip>
            </Box>
          </Box>
        </DialogContent>
        <DialogActions sx={{ p: 2, pt: 0 }}>
          <Button
            onClick={() => setShowTempPasswordDialog(false)}
            variant='text'
            sx={{ color: 'text.secondary' }}
          >
            Close
          </Button>
        </DialogActions>
      </Dialog>
    </motion.div>
  )
}
