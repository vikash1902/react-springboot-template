import { useState } from 'react'
import {
  Box, Typography, IconButton, alpha, Tooltip, Chip, Autocomplete, TextField,
} from '@mui/material'
import { DataGrid, type GridColDef, type GridSortModel } from '@mui/x-data-grid'
import { RefreshOutlined, FilterAltOffOutlined } from '@mui/icons-material'
import { useQuery } from '@tanstack/react-query'
import { useTheme } from '@mui/material/styles'
import { motion } from 'framer-motion'
import { format, parseISO, isValid } from 'date-fns'
import { auditApi } from '@/api'
import type { AuditLog } from '@/types'

const SEV_COLORS: Record<string, string> = {
  INFO: '#60a5fa', WARNING: '#f59e0b', ERROR: '#f43f5e', CRITICAL: '#ef4444',
}

const EVENT_TYPES = [
  'USER_LOGIN', 'USER_LOGOUT', 'TOKEN_REFRESH', 'USER_CREATED', 'USER_UPDATED',
  'PASSWORD_CHANGED', 'ROLE_ASSIGNED', 'MFA_ENABLED', 'MFA_DISABLED',
  'SESSION_REVOKED', 'LOGIN_FAILED', 'USER_DEACTIVATED', 'USER_REACTIVATED',
]

function SevBadge({ sev }: { sev: string }) {
  const c = SEV_COLORS[sev] ?? SEV_COLORS['INFO']!
  return (
    <Chip
      label={sev}
      size="small"
      sx={{
        height: 20, fontSize: '0.625rem', fontWeight: 700,
        letterSpacing: '0.06em', textTransform: 'uppercase',
        background: alpha(c, 0.1), color: c,
        border: `1px solid ${alpha(c, 0.25)}`,
        '& .MuiChip-label': { px: 1 },
      }}
    />
  )
}

function ResultDot({ success }: { success: boolean }) {
  const color = success ? '#10b981' : '#f43f5e'
  return (
    <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.75, height: '100%' }}>
      <Box sx={{ width: 7, height: 7, borderRadius: '50%', background: color, flexShrink: 0 }} />
      <Typography sx={{ fontSize: '0.75rem', color, fontWeight: 600 }}>
        {success ? 'OK' : 'FAIL'}
      </Typography>
    </Box>
  )
}

function safeFormat(dateStr: string | null | undefined, fmt: string): string {
  if (!dateStr) return '—'
  try {
    const d = parseISO(dateStr)
    return isValid(d) ? format(d, fmt) : dateStr
  } catch {
    return dateStr
  }
}

export default function AuditPage() {
  const theme  = useTheme()
  const isDark = theme.palette.mode === 'dark'
  const accent = theme.palette.primary.main
  const border = isDark ? 'rgba(255,255,255,0.07)' : 'rgba(0,0,0,0.08)'

  const [page,      setPage]      = useState(0)
  const [pageSize,  setPageSize]  = useState(50)
  const [eventType, setEventType] = useState('')
  const [sortModel, setSortModel] = useState<GridSortModel>([{ field: 'createdAt', sort: 'desc' }])

  const { data, isLoading, isFetching, refetch, isError } = useQuery({
    queryKey: ['audit', { eventType, page, pageSize, sortModel }],
    queryFn: () => auditApi.list({
      ...(eventType ? { eventType } : {}),
      page,
      size: pageSize,
    }),
    placeholderData: prev => prev,
    staleTime: 10_000,
  })

  const hasFilters = !!eventType

  const cols: GridColDef<AuditLog>[] = [
    {
      field: 'createdAt',
      headerName: 'Time',
      width: 155,
      sortable: true,
      renderCell: p => (
        <Typography sx={{
          fontSize: '0.75rem', color: 'text.secondary',
          fontFamily: '"JetBrains Mono", monospace',
          display: 'flex', alignItems: 'center', height: '100%',
        }}>
          {safeFormat(p.value as string, 'MM-dd HH:mm:ss')}
        </Typography>
      ),
    },
    {
      field: 'severity',
      headerName: '',
      width: 100,
      sortable: false,
      renderCell: p => (
        <Box sx={{ display: 'flex', alignItems: 'center', height: '100%' }}>
          <SevBadge sev={p.value as string} />
        </Box>
      ),
    },
    {
      field: 'eventType',
      headerName: 'Event',
      width: 230,
      sortable: true,
      renderCell: p => (
        <Typography sx={{
          fontSize: '0.8125rem', fontWeight: 600, color: 'text.primary',
          fontFamily: '"JetBrains Mono", monospace', letterSpacing: '-0.02em',
          display: 'flex', alignItems: 'center', height: '100%',
        }}>
          {p.value as string}
        </Typography>
      ),
    },
    {
      field: 'actorUsername',
      headerName: 'Actor',
      width: 160,
      sortable: true,
      renderCell: p => (
        <Typography sx={{ fontSize: '0.8125rem', color: 'text.secondary', display: 'flex', alignItems: 'center', height: '100%' }}>
          {(p.value as string) ?? '—'}
        </Typography>
      ),
    },
    {
      field: 'actorIp',
      headerName: 'IP Address',
      width: 135,
      sortable: false,
      renderCell: p => (
        <Typography sx={{
          fontSize: '0.75rem', color: 'text.disabled',
          fontFamily: '"JetBrains Mono", monospace',
          display: 'flex', alignItems: 'center', height: '100%',
        }}>
          {(p.value as string) ?? '—'}
        </Typography>
      ),
    },
    {
      field: 'success',
      headerName: 'Result',
      width: 90,
      sortable: true,
      renderCell: p => <ResultDot success={p.value as boolean} />,
    },
    {
      field: 'failureReason',
      headerName: 'Details',
      flex: 1,
      minWidth: 160,
      sortable: false,
      renderCell: p => (
        <Tooltip title={(p.value as string) ?? ''} placement="top-start">
          <Typography sx={{
            fontSize: '0.75rem', color: 'text.disabled',
            overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap',
            display: 'flex', alignItems: 'center', height: '100%',
          }}>
            {(p.value as string) ?? ''}
          </Typography>
        </Tooltip>
      ),
    },
  ]

  return (
    <Box>
      <motion.div initial={{ opacity: 0, y: -8 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.25 }}>
        <Box sx={{ display: 'flex', gap: 1.5, mb: 2.5, flexWrap: 'wrap', alignItems: 'center' }}>
          {/* Event type filter */}
          <Autocomplete
            size="small"
            sx={{ minWidth: 230 }}
            options={['', ...EVENT_TYPES]}
            value={eventType}
            onChange={(_, value) => { setEventType(value ?? ''); setPage(0) }}
            getOptionLabel={option => option === '' ? 'All Events' : option}
            renderInput={params => <TextField {...params} label="Event Type" />}
            slotProps={{
              paper: {
                sx: {
                  '& .MuiAutocomplete-option': {
                    fontFamily: '"JetBrains Mono", monospace',
                    fontSize: '0.8125rem !important',
                  },
                },
              },
              listbox: {
                sx: { maxHeight: '300px' },
              },
            }}
          />

          {/* Clear filters */}
          {hasFilters && (
            <Tooltip title="Clear filters">
              <IconButton
                size="small"
                onClick={() => { setEventType(''); setPage(0) }}
                sx={{ border: `1px solid ${alpha(accent, 0.3)}`, borderRadius: '10px', color: accent }}
              >
                <FilterAltOffOutlined sx={{ fontSize: 18 }} />
              </IconButton>
            </Tooltip>
          )}

          {/* Refresh */}
          <Tooltip title="Refresh">
            <IconButton
              onClick={() => refetch()}
              disabled={isFetching}
              size="small"
              sx={{
                border: `1px solid ${border}`, borderRadius: '10px', color: 'text.secondary',
                animation: isFetching ? 'spin 1s linear infinite' : 'none',
                '@keyframes spin': { from: { transform: 'rotate(0deg)' }, to: { transform: 'rotate(360deg)' } },
              }}
            >
              <RefreshOutlined sx={{ fontSize: 18 }} />
            </IconButton>
          </Tooltip>

          {/* Total count */}
          <Box sx={{ ml: 'auto', display: 'flex', alignItems: 'center', gap: 1 }}>
            {isError && (
              <Typography sx={{ fontSize: '0.8125rem', color: 'error.main' }}>
                Failed to load
              </Typography>
            )}
            {data && (
              <Typography sx={{ fontSize: '0.8125rem', color: 'text.disabled' }}>
                {data.totalElements?.toLocaleString() ?? 0} events
              </Typography>
            )}
          </Box>
        </Box>
      </motion.div>

      <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 0.3, delay: 0.1 }}>
        <Box sx={{
          background: isDark ? 'rgba(13,15,28,0.8)' : theme.palette.background.paper,
          border: `1px solid ${border}`,
          borderRadius: '14px',
          overflow: 'hidden',
          backdropFilter: isDark ? 'blur(12px)' : 'none',
        }}>
          <DataGrid
            rows={data?.content ?? []}
            columns={cols}
            rowCount={data?.totalElements ?? 0}
            loading={isLoading || isFetching}
            paginationMode="server"
            paginationModel={{ page, pageSize }}
            onPaginationModelChange={m => { setPage(m.page); setPageSize(m.pageSize) }}
            sortingMode="server"
            sortModel={sortModel}
            onSortModelChange={m => { setSortModel(m); setPage(0) }}
            pageSizeOptions={[25, 50, 100]}
            disableRowSelectionOnClick
            rowHeight={48}
            columnHeaderHeight={44}
            getRowId={row => row.id}
            sx={{
              border: 0,
              minHeight: 400,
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
              '& .MuiDataGrid-row:hover': {
                background: `${alpha(accent, 0.04)} !important`,
              },
              '& .MuiDataGrid-footerContainer': { borderTopColor: border },
              '& .MuiTablePagination-root': { color: 'text.secondary', fontSize: '0.8125rem' },
              '& .MuiDataGrid-overlay': {
                background: 'transparent',
                color: 'text.disabled',
                fontSize: '0.875rem',
              },
            }}
          />
        </Box>
      </motion.div>
    </Box>
  )
}
