import { useState } from 'react'
import { useNavigate } from 'react-router'
import {
  Box, Button, TextField, InputAdornment, IconButton, Typography,
  Select, FormControl, InputLabel, Dialog, DialogTitle, DialogContent,
  DialogContentText, DialogActions, CircularProgress, alpha,
  Menu, MenuItem, Tooltip,
} from '@mui/material'
import { DataGrid, type GridColDef, type GridRenderCellParams } from '@mui/x-data-grid'
import {
  SearchOutlined, AddOutlined, EditOutlined, DeleteOutlined,
  BlockOutlined, CheckCircleOutlined, MoreVertOutlined, RefreshOutlined, ShieldOutlined,
} from '@mui/icons-material'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { useTheme } from '@mui/material/styles'
import { useSnackbar } from 'notistack'
import { motion } from 'framer-motion'
import { formatDistanceToNow } from 'date-fns'
import { userApi } from '@/api'
import { useRbac, Can } from '@/store/rbac'
import { UserAvatar, StatusBadge, RoleBadge } from '@/components/common'
import type { User } from '@/types'

export default function UsersPage() {
  const navigate = useNavigate()
  const qc       = useQueryClient()
  const theme    = useTheme()
  const isDark   = theme.palette.mode === 'dark'
  const accent   = theme.palette.primary.main
  const { enqueueSnackbar } = useSnackbar()
  const { can } = useRbac()

  const [search,   setSearch]   = useState('')
  const [status,   setStatus]   = useState('')
  const [page,     setPage]     = useState(0)
  const [pageSize, setPageSize] = useState(20)
  const [menu,     setMenu]     = useState<{ el: HTMLElement; user: User } | null>(null)
  const [delUser,  setDelUser]  = useState<User | null>(null)

  const border = isDark ? 'rgba(255,255,255,0.07)' : 'rgba(0,0,0,0.08)'

  const { data, isLoading, refetch } = useQuery({
    queryKey: ['users', { search, status, page, pageSize }],
    queryFn: () => userApi.list({ search, status, page, size: pageSize }),
    placeholderData: prev => prev,
  })

  const deactivate = useMutation({
    mutationFn: (id: string) => userApi.deactivate(id),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['users'] }); enqueueSnackbar('User deactivated', { variant: 'success' }); setMenu(null) },
    onError: (e: Error) => enqueueSnackbar(e.message, { variant: 'error' }),
  })
  const reactivate = useMutation({
    mutationFn: (id: string) => userApi.reactivate(id),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['users'] }); enqueueSnackbar('User reactivated', { variant: 'success' }); setMenu(null) },
    onError: (e: Error) => enqueueSnackbar(e.message, { variant: 'error' }),
  })
  const remove = useMutation({
    mutationFn: (id: string) => userApi.remove(id),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['users'] }); enqueueSnackbar('User deleted', { variant: 'success' }); setDelUser(null) },
    onError: (e: Error) => enqueueSnackbar(e.message, { variant: 'error' }),
  })

  const cols: GridColDef<User>[] = [
    {
      field: 'user',
      headerName: 'User',
      flex: 1.8,
      minWidth: 220,
      renderCell: (p: GridRenderCellParams<User>) => (
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5, height: '100%' }}>
          <UserAvatar firstName={p.row.firstName} lastName={p.row.lastName} size={34} />
          <Box>
            <Typography sx={{ fontSize: '0.875rem', fontWeight: 600, color: 'text.primary', lineHeight: 1.3 }}>
              {p.row.firstName} {p.row.lastName}
            </Typography>
            <Typography sx={{ fontSize: '0.75rem', color: 'text.disabled' }}>@{p.row.username}</Typography>
          </Box>
        </Box>
      ),
      valueGetter: (_value: unknown, row: User) => `${row.firstName} ${row.lastName}`,
    },
    {
      field: 'email',
      headerName: 'Email',
      flex: 1.5,
      minWidth: 200,
      renderCell: p => (
        <Typography sx={{ fontSize: '0.8125rem', color: 'text.secondary' }}>{p.value as string}</Typography>
      ),
    },
    {
      field: 'roles',
      headerName: 'Roles',
      width: 160,
      sortable: false,
      renderCell: (p: GridRenderCellParams<User>) => (
        <Box sx={{ display: 'flex', gap: 0.5, flexWrap: 'wrap', alignItems: 'center', height: '100%' }}>
          {(p.row.roles as string[]).map(r => <RoleBadge key={r} role={r} />)}
        </Box>
      ),
    },
    {
      field: 'status',
      headerName: 'Status',
      width: 120,
      renderCell: p => (
        <Box sx={{ display: 'flex', alignItems: 'center', height: '100%' }}>
          <StatusBadge status={p.value as string} />
        </Box>
      ),
    },
    {
      field: 'mfaEnabled',
      headerName: 'MFA',
      width: 70,
      renderCell: p => (
        <Box sx={{ display: 'flex', alignItems: 'center', height: '100%' }}>
          <ShieldOutlined sx={{ fontSize: 16, color: p.value ? theme.palette.success.main : 'text.disabled' }} />
        </Box>
      ),
    },
    {
      field: 'lastLoginAt',
      headerName: 'Last Login',
      width: 140,
      renderCell: p => (
        <Typography sx={{ fontSize: '0.75rem', color: 'text.disabled' }}>
          {p.value ? formatDistanceToNow(new Date(p.value as string), { addSuffix: true }) : 'Never'}
        </Typography>
      ),
    },
    {
      field: 'actions',
      headerName: '',
      width: 52,
      sortable: false,
      renderCell: (p: GridRenderCellParams<User>) => (
        <IconButton
          size="small"
          sx={{ color: 'text.disabled' }}
          onClick={e => { e.stopPropagation(); setMenu({ el: e.currentTarget, user: p.row }) }}
        >
          <MoreVertOutlined sx={{ fontSize: 18 }} />
        </IconButton>
      ),
    },
  ]

  return (
    <Box>
      {/* Toolbar */}
      <motion.div initial={{ opacity: 0, y: -8 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.25 }}>
        <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 2.5, gap: 2, flexWrap: 'wrap' }}>
          <Box sx={{ display: 'flex', gap: 1.5, flexWrap: 'wrap', flex: 1 }}>
            <TextField
              size="small"
              placeholder="Search name, email, username…"
              value={search}
              onChange={e => { setSearch(e.target.value); setPage(0) }}
              slotProps={{
                input: {
                  startAdornment: (
                    <InputAdornment position="start">
                      <SearchOutlined sx={{ fontSize: 18, color: 'text.disabled' }} />
                    </InputAdornment>
                  ),
                },
              }}
              sx={{ minWidth: 260 }}
            />
            <FormControl size="small" sx={{ minWidth: 140 }}>
              <InputLabel id="status-select-label" shrink>Status</InputLabel>
              <Select
                labelId="status-select-label"
                id="status-select"
                value={status}
                label="Status"
                displayEmpty
                renderValue={(value) => value === '' ? 'All' : value[0] + value.slice(1).toLowerCase()}
                onChange={e => { setStatus(e.target.value); setPage(0) }}
              >
                <MenuItem value="">All</MenuItem>
                {['ACTIVE','INACTIVE','SUSPENDED','PENDING'].map(s => (
                  <MenuItem key={s} value={s}>{s[0] + s.slice(1).toLowerCase()}</MenuItem>
                ))}
              </Select>
            </FormControl>
            <Tooltip title="Refresh">
              <IconButton
                onClick={() => refetch()}
                size="small"
                sx={{ border: `1px solid ${border}`, borderRadius: '10px', color: 'text.secondary' }}
              >
                <RefreshOutlined sx={{ fontSize: 18 }} />
              </IconButton>
            </Tooltip>
          </Box>
          <Can permission="users:create">
            <Button variant="contained" startIcon={<AddOutlined />} onClick={() => navigate('/users/new')}>
              Add User
            </Button>
          </Can>
        </Box>
      </motion.div>

      {/* Data grid */}
      <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 0.3, delay: 0.1 }}>
        <Box sx={{
          background: isDark ? 'rgba(13,15,28,0.8)' : theme.palette.background.paper,
          border: `1px solid ${border}`,
          borderRadius: '14px',
          overflow: 'hidden',
          backdropFilter: isDark ? 'blur(12px)' : 'none',
          boxShadow: isDark ? 'none' : '0 1px 4px rgba(0,0,0,0.05)',
        }}>
          <DataGrid
            rows={data?.content ?? []}
            columns={cols}
            rowCount={data?.totalElements ?? 0}
            loading={isLoading}
            paginationMode="server"
            paginationModel={{ page, pageSize }}
            onPaginationModelChange={m => { setPage(m.page); setPageSize(m.pageSize) }}
            pageSizeOptions={[10, 20, 50]}
            onRowClick={p => navigate(`/users/${p.row.id}`)}
            disableRowSelectionOnClick
            rowHeight={56}
            columnHeaderHeight={44}
            sx={{
              border: 0,
              minHeight: 400,
              '& .MuiDataGrid-row': {
                cursor: 'pointer',
                '&:hover': { background: `${alpha(accent, 0.06)} !important` },
              },
              '& .MuiDataGrid-columnHeader': {
                background: isDark ? 'rgba(255,255,255,0.02)' : 'rgba(0,0,0,0.02)',
              },
              '& .MuiDataGrid-columnHeaderTitle': {
                fontWeight: 700, fontSize: '0.6875rem',
                textTransform: 'uppercase', letterSpacing: '0.08em',
                color: 'text.disabled',
              },
              '& .MuiDataGrid-cell': {
                borderColor: isDark ? 'rgba(255,255,255,0.04)' : 'rgba(0,0,0,0.04)',
                '&:focus, &:focus-within': { outline: 'none' },
              },
              '& .MuiDataGrid-footerContainer': {
                borderTopColor: border,
              },
              '& .MuiTablePagination-root': { color: 'text.secondary' },
              '& .MuiDataGrid-overlay': { background: 'transparent' },
            }}
          />
        </Box>
      </motion.div>

      {/* Context menu */}
      <Menu
        anchorEl={menu?.el}
        open={Boolean(menu)}
        onClose={() => setMenu(null)}
        transformOrigin={{ horizontal: 'right', vertical: 'top' }}
        anchorOrigin={{ horizontal: 'right', vertical: 'bottom' }}
      >
        <MenuItem onClick={() => { navigate(`/users/${menu?.user.id}`); setMenu(null) }}>
          <EditOutlined sx={{ fontSize: 16, mr: 1.5, color: 'text.secondary' }} /> Edit
        </MenuItem>
        {can('users:deactivate') && menu?.user.status === 'ACTIVE' && (
          <MenuItem onClick={() => deactivate.mutate(menu!.user.id)}>
            <BlockOutlined sx={{ fontSize: 16, mr: 1.5, color: theme.palette.warning.main }} /> Deactivate
          </MenuItem>
        )}
        {can('users:deactivate') && menu?.user.status !== 'ACTIVE' && (
          <MenuItem onClick={() => reactivate.mutate(menu!.user.id)}>
            <CheckCircleOutlined sx={{ fontSize: 16, mr: 1.5, color: theme.palette.success.main }} /> Reactivate
          </MenuItem>
        )}
        {can('users:delete') && (
          <MenuItem sx={{ color: 'error.main' }} onClick={() => { setDelUser(menu!.user); setMenu(null) }}>
            <DeleteOutlined sx={{ fontSize: 16, mr: 1.5 }} /> Delete
          </MenuItem>
        )}
      </Menu>

      {/* Delete dialog */}
      <Dialog open={Boolean(delUser)} onClose={() => setDelUser(null)}>
        <DialogTitle sx={{ fontWeight: 700 }}>Delete User</DialogTitle>
        <DialogContent>
          <DialogContentText>
            Delete <strong>{delUser?.firstName} {delUser?.lastName}</strong>?
            This is permanent and cannot be undone.
          </DialogContentText>
        </DialogContent>
        <DialogActions sx={{ p: 2.5, pt: 0 }}>
          <Button onClick={() => setDelUser(null)} variant="text" sx={{ color: 'text.secondary' }}>
            Cancel
          </Button>
          <Button
            color="error"
            variant="contained"
            onClick={() => remove.mutate(delUser!.id)}
            disabled={remove.isPending}
          >
            {remove.isPending ? <CircularProgress size={18} color="inherit" /> : 'Delete'}
          </Button>
        </DialogActions>
      </Dialog>
    </Box>
  )
}
