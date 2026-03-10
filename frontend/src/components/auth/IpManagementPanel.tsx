import { useState } from 'react'
import {
  Box, Button, TextField, Dialog, DialogTitle, DialogContent, DialogActions,
  IconButton, Tooltip, Chip, CircularProgress, Alert, Grid, Typography,
  FormControlLabel, Switch,
} from '@mui/material'
import {
  AddOutlined, DeleteOutlined, EditOutlined, ShieldOutlined,
  LockOutlined, CheckCircleOutlined,
} from '@mui/icons-material'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { useForm, Controller } from 'react-hook-form'
import { useSnackbar } from 'notistack'
import { userApi } from '@/api'
import { GlassCard } from '@/components/common'

interface AllowedIpResponse {
  id: string
  ipAddress: string
  description?: string
  isActive: boolean
  createdAt: string
  lastUsedAt?: string
}

interface IpManagementPanelProps {
  userId: string
}

export default function IpManagementPanel({ userId }: IpManagementPanelProps) {
  const qc = useQueryClient()
  const { enqueueSnackbar } = useSnackbar()

  const [addDialogOpen, setAddDialogOpen] = useState(false)
  const [editingIp, setEditingIp] = useState<AllowedIpResponse | null>(null)
  const [deleteIp, setDeleteIp] = useState<AllowedIpResponse | null>(null)

  const { control: addControl, handleSubmit: handleAddSubmit, reset: resetAdd } = useForm({
    defaultValues: { ipAddress: '', description: '' },
  })

  const { control: editControl, handleSubmit: handleEditSubmit } = useForm({
    values: editingIp ? {
      description: editingIp.description || '',
      isActive: editingIp.isActive,
    } : { description: '', isActive: true },
  })

  const { data: allowedIps, isLoading } = useQuery({
    queryKey: ['user', userId, 'allowed-ips'],
    queryFn: () => userApi.getAllowedIps(userId),
  })

  const addMutation = useMutation({
    mutationFn: (data: { ipAddress: string; description?: string }) =>
      userApi.addAllowedIp(userId, data),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['user', userId, 'allowed-ips'] })
      enqueueSnackbar('IP address added successfully', { variant: 'success' })
      resetAdd()
      setAddDialogOpen(false)
    },
    onError: (e: Error) => enqueueSnackbar(e.message, { variant: 'error' }),
  })

  const updateMutation = useMutation({
    mutationFn: (data: { ipId: string; updates: { description?: string; isActive?: boolean } }) =>
      userApi.updateAllowedIp(userId, data.ipId, data.updates),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['user', userId, 'allowed-ips'] })
      enqueueSnackbar('IP address updated successfully', { variant: 'success' })
      setEditingIp(null)
    },
    onError: (e: Error) => enqueueSnackbar(e.message, { variant: 'error' }),
  })

  const deleteMutation = useMutation({
    mutationFn: (ipId: string) => userApi.removeAllowedIp(userId, ipId),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['user', userId, 'allowed-ips'] })
      enqueueSnackbar('IP address removed successfully', { variant: 'success' })
      setDeleteIp(null)
    },
    onError: (e: Error) => enqueueSnackbar(e.message, { variant: 'error' }),
  })

  const handleAddIp = (data: { ipAddress: string; description?: string }) => {
    addMutation.mutate(data)
  }

  const handleUpdateIp = (data: any) => {
    if (editingIp) {
      updateMutation.mutate({
        ipId: editingIp.id,
        updates: { description: data.description, isActive: data.isActive },
      })
    }
  }

  if (isLoading) {
    return (
      <Box sx={{ display: 'flex', justifyContent: 'center', p: 3 }}>
        <CircularProgress />
      </Box>
    )
  }

  const enabledIps = allowedIps?.filter((ip: AllowedIpResponse) => ip.isActive) ?? []
  const isFull = enabledIps.length >= 5
  const totalCount = enabledIps.length

  return (
    <Grid container spacing={2.5}>
      <Grid size={{ xs: 12 }}>
        <GlassCard>
          <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 2.5 }}>
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
              <ShieldOutlined sx={{ fontSize: 20 }} />
              <Typography sx={{ fontWeight: 700 }}>
                Allowed IP Addresses
              </Typography>
              <Chip
                label={`${totalCount}/5`}
                size="small"
                variant="outlined"
              />
            </Box>
            <Button
              startIcon={<AddOutlined />}
              variant="contained"
              size="small"
              onClick={() => setAddDialogOpen(true)}
              disabled={isFull}
            >
              Add IP
            </Button>
          </Box>

          {isFull && (
            <Alert severity="warning" sx={{ mb: 2 }}>
              Maximum 5 IP addresses allowed. Remove one to add a new address.
            </Alert>
          )}

          {!allowedIps || allowedIps.length === 0 ? (
            <Typography sx={{ color: 'text.disabled', fontSize: '0.875rem', py: 2 }}>
              No IP restrictions configured. Users can log in from any IP address.
            </Typography>
          ) : (
            <Box sx={{ display: 'flex', flexDirection: 'column', gap: 1 }}>
              {allowedIps.map((ip: AllowedIpResponse) => (
                <Box
                  key={ip.id}
                  sx={{
                    p: 1.5,
                    borderRadius: 1,
                    border: '1px solid',
                    borderColor: 'divider',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    backgroundColor: ip.isActive ? 'transparent' : 'rgba(0,0,0,0.02)',
                  }}
                >
                  <Box sx={{ flex: 1, minWidth: 0 }}>
                    <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 0.5 }}>
                      <Typography sx={{ fontFamily: 'monospace', fontWeight: 600, fontSize: '0.875rem' }}>
                        {ip.ipAddress}
                      </Typography>
                      {ip.isActive ? (
                        <Chip
                          icon={<CheckCircleOutlined />}
                          label="Active"
                          size="small"
                          color="success"
                          variant="outlined"
                        />
                      ) : (
                        <Chip
                          icon={<LockOutlined />}
                          label="Disabled"
                          size="small"
                          variant="outlined"
                        />
                      )}
                    </Box>
                    {ip.description && (
                      <Typography sx={{ fontSize: '0.75rem', color: 'text.disabled', mb: 0.5 }}>
                        {ip.description}
                      </Typography>
                    )}
                    {ip.lastUsedAt && (
                      <Typography sx={{ fontSize: '0.7rem', color: 'text.disabled' }}>
                        Last used: {new Date(ip.lastUsedAt).toLocaleString()}
                      </Typography>
                    )}
                  </Box>
                  <Box sx={{ display: 'flex', gap: 0.5 }}>
                    <Tooltip title="Edit">
                      <IconButton
                        size="small"
                        onClick={() => setEditingIp(ip)}
                      >
                        <EditOutlined sx={{ fontSize: 16 }} />
                      </IconButton>
                    </Tooltip>
                    <Tooltip title="Delete">
                      <IconButton
                        size="small"
                        color="error"
                        onClick={() => setDeleteIp(ip)}
                      >
                        <DeleteOutlined sx={{ fontSize: 16 }} />
                      </IconButton>
                    </Tooltip>
                  </Box>
                </Box>
              ))}
            </Box>
          )}
        </GlassCard>
      </Grid>

      {/* Add IP Dialog */}
      <Dialog open={addDialogOpen} onClose={() => setAddDialogOpen(false)} maxWidth="sm" fullWidth>
        <DialogTitle sx={{ fontWeight: 700 }}>Add Allowed IP Address</DialogTitle>
        <DialogContent>
          <Box component="form" sx={{ pt: 2, display: 'flex', flexDirection: 'column', gap: 2 }}>
            <Controller
              name="ipAddress"
              control={addControl}
              rules={{
                required: 'IP address is required',
                validate: (value) => {
                  if (!value) return 'IP address is required'
                  // IPv4 pattern
                  const ipv4Pattern = /^(\d{1,3}\.){3}\d{1,3}$/
                  // IPv6 pattern (basic format with colons and hex)
                  const ipv6Pattern = /^([0-9a-fA-F]{0,4}:){2,7}[0-9a-fA-F]{0,4}$/
                  if (ipv4Pattern.test(value) || ipv6Pattern.test(value)) {
                    return true
                  }
                  return 'Invalid IP address format (IPv4 or IPv6)'
                },
              }}
              render={({ field, fieldState: { error } }) => (
                <TextField
                  {...field}
                  label="IP Address (IPv4 or IPv6)"
                  placeholder="192.168.1.1 or 2001:db8::1"
                  fullWidth
                  size="small"
                  error={!!error}
                  helperText={error?.message}
                />
              )}
            />
            <Controller
              name="description"
              control={addControl}
              render={({ field }) => (
                <TextField
                  {...field}
                  label="Description (optional)"
                  placeholder="e.g., Office Network, Home WiFi"
                  fullWidth
                  size="small"
                  multiline
                  rows={2}
                />
              )}
            />
          </Box>
        </DialogContent>
        <DialogActions sx={{ p: 2.5, pt: 0 }}>
          <Button onClick={() => setAddDialogOpen(false)} sx={{ color: 'text.secondary' }}>
            Cancel
          </Button>
          <Button
            color="primary"
            variant="contained"
            onClick={handleAddSubmit(handleAddIp)}
            disabled={addMutation.isPending}
          >
            {addMutation.isPending ? <CircularProgress size={16} color="inherit" /> : 'Add'}
          </Button>
        </DialogActions>
      </Dialog>

      {/* Edit IP Dialog */}
      <Dialog open={!!editingIp} onClose={() => setEditingIp(null)} maxWidth="sm" fullWidth>
        <DialogTitle sx={{ fontWeight: 700 }}>Edit IP Address</DialogTitle>
        <DialogContent>
          <Box component="form" sx={{ pt: 2, display: 'flex', flexDirection: 'column', gap: 2 }}>
            <Typography sx={{ fontSize: '0.875rem', color: 'text.secondary' }}>
              IP: <Box component="span" sx={{ fontFamily: 'monospace', fontWeight: 600 }}>{editingIp?.ipAddress}</Box>
            </Typography>
            <Controller
              name="description"
              control={editControl}
              render={({ field }) => (
                <TextField
                  {...field}
                  label="Description"
                  fullWidth
                  size="small"
                  multiline
                  rows={2}
                />
              )}
            />
            <Controller
              name="isActive"
              control={editControl}
              render={({ field: { value, onChange } }) => (
                <FormControlLabel
                  control={
                    <Switch
                      checked={value}
                      onChange={e => onChange(e.target.checked)}
                    />
                  }
                  label={value ? 'Active - Allowed to login' : 'Disabled - Blocked from login'}
                />
              )}
            />
          </Box>
        </DialogContent>
        <DialogActions sx={{ p: 2.5, pt: 0 }}>
          <Button onClick={() => setEditingIp(null)} sx={{ color: 'text.secondary' }}>
            Cancel
          </Button>
          <Button
            color="primary"
            variant="contained"
            onClick={handleEditSubmit(handleUpdateIp)}
            disabled={updateMutation.isPending}
          >
            {updateMutation.isPending ? <CircularProgress size={16} color="inherit" /> : 'Update'}
          </Button>
        </DialogActions>
      </Dialog>

      {/* Delete confirmation dialog */}
      <Dialog open={!!deleteIp} onClose={() => setDeleteIp(null)}>
        <DialogTitle sx={{ fontWeight: 700 }}>Remove IP Address?</DialogTitle>
        <DialogContent>
          <Typography>
            Remove IP <Box component="span" sx={{ fontFamily: 'monospace', fontWeight: 600 }}>{deleteIp?.ipAddress}</Box> from allowed list?
          </Typography>
        </DialogContent>
        <DialogActions sx={{ p: 2.5, pt: 0 }}>
          <Button onClick={() => setDeleteIp(null)} sx={{ color: 'text.secondary' }}>
            Cancel
          </Button>
          <Button
            color="error"
            variant="contained"
            onClick={() => deleteMutation.mutate(deleteIp!.id)}
            disabled={deleteMutation.isPending}
          >
            {deleteMutation.isPending ? <CircularProgress size={16} color="inherit" /> : 'Remove'}
          </Button>
        </DialogActions>
      </Dialog>
    </Grid>
  )
}
