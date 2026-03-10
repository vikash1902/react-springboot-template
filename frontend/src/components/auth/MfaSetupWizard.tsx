import React from 'react'
import { useState, useEffect, useRef } from 'react'
import {
  Box, Typography, Button, CircularProgress, Alert,
  Dialog, DialogContent, DialogActions,
  Stepper, Step, StepLabel, alpha,
  IconButton, Tooltip, LinearProgress,
} from '@mui/material'
import {
  QrCode2Rounded, ContentCopy, CheckRounded, DownloadRounded,
  ShieldOutlined, VisibilityOffRounded, VisibilityRounded,
  WarningAmberRounded,
} from '@mui/icons-material'
import { useTheme } from '@mui/material/styles'
import { motion, AnimatePresence } from 'framer-motion'
import QRCode from 'qrcode'
import { userApi } from '@/api'
import { useAuthStore } from '@/store/auth'
import { useSnackbar } from 'notistack'

interface MfaSetupData {
  secret:      string
  qrCodeUrl:   string
  backupCodes: string[]
}

interface Props {
  open:    boolean
  onClose: () => void
  onDone:  () => void
}

const STEPS = ['Generate QR Code', 'Scan & Verify', 'Save Backup Codes']

export function MfaSetupWizard({ open, onClose, onDone }: Props) {
  const theme    = useTheme()
  const isDark   = theme.palette.mode === 'dark'
  const accent   = theme.palette.primary.main
  const { user } = useAuthStore()
  const { enqueueSnackbar } = useSnackbar()

  const [step,       setStep]       = useState(0)
  const [setup,      setSetup]      = useState<MfaSetupData | null>(null)
  const [qrDataUrl,  setQrDataUrl]  = useState('')
  const [loading,    setLoading]    = useState(false)
  const [error,      setError]      = useState('')
  const [showSecret, setShowSecret] = useState(false)
  const [copied,     setCopied]     = useState<string | null>(null)
  const [codeDigits, setCodeDigits] = useState(['','','','','',''])
  const [codeError,  setCodeError]  = useState('')
  const [savedCodes, setSavedCodes] = useState(false)
  const inputRefs = useRef<(HTMLInputElement | null)[]>([])

  // Auto-verify when 6 digits filled
  const totpCode = codeDigits.join('')
  useEffect(() => {
    if (totpCode.length === 6 && /^\d{6}$/.test(totpCode)) {
      handleVerify(totpCode)
    }
  }, [totpCode])

  // Initialize setup on open
  useEffect(() => {
    if (open && step === 0 && !setup) initiateSetup()
  }, [open])

  const initiateSetup = async () => {
    setLoading(true); setError('')
    try {
      const data: MfaSetupData = await userApi.setupMfa(user!.id)
      setSetup(data)
      // Generate QR code as data URL
      const url = await QRCode.toDataURL(data.qrCodeUrl, {
        width: 160,
        margin: 1,
        color: {
          dark:  isDark ? '#e2e8f0' : '#0f172a',
          light: isDark ? '#0d0f1c' : '#ffffff',
        },
      })
      setQrDataUrl(url)
      setStep(1)
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Setup failed')
    } finally {
      setLoading(false)
    }
  }

  const handleVerify = async (code: string) => {
    if (loading || !setup) return
    setLoading(true); setCodeError('')
    try {
      await userApi.confirmMfa(user!.id, code)
      setStep(2)
      enqueueSnackbar('MFA verified! Now save your backup codes.', { variant: 'info' })
    } catch (e) {
      const msg = e instanceof Error ? e.message : 'Invalid code'
      setCodeError(msg)
      setCodeDigits(['','','','','',''])
      inputRefs.current[0]?.focus()
    } finally {
      setLoading(false)
    }
  }

  const handleDigit = (idx: number, val: string) => {
    const digit = val.replace(/\D/g, '').slice(-1)
    const next = [...codeDigits]; next[idx] = digit
    setCodeDigits(next)
    if (digit && idx < 5) inputRefs.current[idx + 1]?.focus()
    if (!digit && idx > 0) inputRefs.current[idx - 1]?.focus()
  }

  const handlePaste = (e: React.ClipboardEvent) => {
    const paste = e.clipboardData.getData('text').replace(/\D/g, '').slice(0, 6)
    if (paste.length === 6) { setCodeDigits(paste.split('')); e.preventDefault() }
  }

  const copyToClipboard = async (text: string, id: string) => {
    await navigator.clipboard.writeText(text)
    setCopied(id)
    setTimeout(() => setCopied(null), 2000)
  }

  const downloadCodes = () => {
    if (!setup) return
    const content = [
      'SuSwagatam — MFA Backup Recovery Codes',
      '=====================================',
      'Keep these codes safe. Each can only be used once.',
      '',
      ...setup.backupCodes.map((c, i) => `${i + 1}. ${c}`),
      '',
      `Generated: ${new Date().toLocaleString()}`,
      `Account: ${user?.email}`,
    ].join('\n')
    const blob = new Blob([content], { type: 'text/plain' })
    const url  = URL.createObjectURL(blob)
    const a    = document.createElement('a')
    a.href = url; a.download = 'suswagatam-backup-codes.txt'
    a.click(); URL.revokeObjectURL(url)
    setSavedCodes(true)
  }

  const handleComplete = () => {
    onDone()
    onClose()
    setStep(0); setSetup(null); setQrDataUrl(''); setCodeDigits(['','','','','',''])
    setSavedCodes(false)
  }

  const border = isDark ? 'rgba(255,255,255,0.07)' : 'rgba(0,0,0,0.09)'

  return (
    <Dialog
      open={open}
      onClose={loading ? undefined : onClose}
      maxWidth="sm"
      fullWidth
      sx={{ '& .MuiDialog-paper': { maxHeight: '90vh' } }}
      PaperProps={{
        sx: {
          background: isDark ? '#0d0f1c' : '#fff',
          border: `1px solid ${border}`,
          borderRadius: '20px',
          overflow: 'hidden',
        },
      }}
    >
      {/* Header */}
      <Box sx={{
        background: `linear-gradient(135deg, ${alpha(accent, isDark ? 0.15 : 0.06)}, transparent)`,
        borderBottom: `1px solid ${border}`,
        px: 2.5, py: 1.75,
      }}>
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.25, mb: 1.25 }}>
          <Box sx={{
            p: 0.75, borderRadius: '10px',
            background: alpha(accent, 0.12), border: `1px solid ${alpha(accent, 0.2)}`,
          }}>
            <ShieldOutlined sx={{ fontSize: 18, color: accent }} />
          </Box>
          <Box>
            <Typography sx={{ fontWeight: 800, fontSize: '0.9375rem', color: 'text.primary' }}>
              Enable Two-Factor Authentication
            </Typography>
            <Typography sx={{ fontSize: '0.75rem', color: 'text.secondary' }}>
              TOTP — Google Authenticator, Authy, 1Password
            </Typography>
          </Box>
        </Box>

        <Stepper activeStep={step - 1} sx={{ '& .MuiStepLabel-label': { fontSize: '0.7rem' } }}>
          {STEPS.map((label, i) => (
            <Step key={label} completed={step > i + 1}>
              <StepLabel
                sx={{
                  '& .MuiStepLabel-label': { color: step >= i + 1 ? 'text.primary' : 'text.disabled', fontWeight: step === i + 1 ? 700 : 400 },
                  '& .MuiStepIcon-root': { color: step > i + 1 ? 'success.main' : undefined },
                  '& .MuiStepIcon-root.Mui-active': { color: accent },
                }}
              >
                {label}
              </StepLabel>
            </Step>
          ))}
        </Stepper>
      </Box>

      <DialogContent sx={{ p: 2 }}>
        {loading && step === 0 && (
          <Box sx={{ display: 'flex', flexDirection: 'column', alignItems: 'center', py: 3, gap: 1.5 }}>
            <CircularProgress size={40} sx={{ color: accent }} />
            <Typography sx={{ color: 'text.secondary', fontSize: '0.8125rem' }}>Generating secure TOTP secret…</Typography>
          </Box>
        )}

        {error && (
          <Alert severity="error" sx={{ mb: 2 }} onClose={() => setError('')}>{error}</Alert>
        )}

        <AnimatePresence mode="wait">
          {/* ── Step 1: QR Code ── */}
          {step === 1 && setup && (
            <motion.div key="step1" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
              <Box sx={{ textAlign: 'center' }}>
                <Typography sx={{ mb: 0.5, fontWeight: 700, color: 'text.primary', fontSize: '0.9375rem' }}>
                  Scan with your authenticator app
                </Typography>
                <Typography sx={{ fontSize: '0.75rem', color: 'text.secondary', mb: 2 }}>
                  Use Google Authenticator, Authy, or any TOTP app
                </Typography>

                {/* QR Code - More Compact */}
                {qrDataUrl ? (
                  <Box sx={{
                    display: 'inline-block', p: 1.5, borderRadius: '12px',
                    background: isDark ? '#e2e8f0' : '#f8f9fb',
                    border: `2px solid ${alpha(accent, 0.2)}`,
                    boxShadow: `0 0 24px ${alpha(accent, 0.12)}`,
                    mb: 2,
                  }}>
                    <img src={qrDataUrl} alt="MFA QR Code" style={{ width: 160, height: 160, display: 'block' }} />
                  </Box>
                ) : (
                  <Box sx={{ width: 172, height: 172, mx: 'auto', mb: 2, borderRadius: '12px', background: alpha(accent, 0.05), display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                    <QrCode2Rounded sx={{ fontSize: 56, color: alpha(accent, 0.3) }} />
                  </Box>
                )}

                {/* Manual entry - More Compact */}
                <Box sx={{
                  p: 1.5, borderRadius: '10px', mb: 2,
                  background: alpha(accent, 0.04),
                  border: `1px solid ${alpha(accent, 0.12)}`,
                }}>
                  <Typography sx={{ fontSize: '0.65rem', fontWeight: 700, color: 'text.disabled', textTransform: 'uppercase', letterSpacing: '0.08em', mb: 0.75 }}>
                    Can't scan? Enter manually
                  </Typography>
                  <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.75 }}>
                    <Typography sx={{
                      flex: 1, fontFamily: '"JetBrains Mono", monospace',
                      fontSize: '0.8125rem', letterSpacing: '0.1em', color: 'text.primary',
                      filter: showSecret ? 'none' : 'blur(5px)',
                      transition: 'filter 0.2s',
                      userSelect: showSecret ? 'all' : 'none',
                    }}>
                      {setup.secret}
                    </Typography>
                    <Tooltip title={showSecret ? 'Hide' : 'Reveal'}>
                      <IconButton size="small" onClick={() => setShowSecret(s => !s)} sx={{ p: 0.5 }}>
                        {showSecret
                          ? <VisibilityOffRounded sx={{ fontSize: 14 }} />
                          : <VisibilityRounded sx={{ fontSize: 14 }} />}
                      </IconButton>
                    </Tooltip>
                    <Tooltip title={copied === 'secret' ? 'Copied!' : 'Copy'}>
                      <IconButton size="small" onClick={() => copyToClipboard(setup.secret, 'secret')} color={copied === 'secret' ? 'success' : 'default'} sx={{ p: 0.5 }}>
                        {copied === 'secret' ? <CheckRounded sx={{ fontSize: 14 }} /> : <ContentCopy sx={{ fontSize: 14 }} />}
                      </IconButton>
                    </Tooltip>
                  </Box>
                </Box>

                {/* Verification code */}
                <Box>
                  <Typography sx={{ fontWeight: 700, mb: 0.25, color: 'text.primary', fontSize: '0.9375rem' }}>
                    Enter verification code
                  </Typography>
                  <Typography sx={{ fontSize: '0.75rem', color: 'text.secondary', mb: 1.5 }}>
                    6-digit code from your app
                  </Typography>

                  {codeError && (
                    <Alert severity="error" sx={{ mb: 1.5, borderRadius: '8px', fontSize: '0.75rem', py: 0.75 }}>
                      {codeError}
                    </Alert>
                  )}

                  <Box sx={{ display: 'flex', gap: 1, justifyContent: 'center', mb: 1.5 }} onPaste={handlePaste}>
                    {codeDigits.map((d, i) => (
                      <Box
                        key={i}
                        component="input"
                        ref={(el: HTMLInputElement | null) => { inputRefs.current[i] = el }}
                        type="text" inputMode="numeric" maxLength={1} value={d}
                        autoFocus={i === 0}
                        onChange={(e: React.ChangeEvent<HTMLInputElement>) => handleDigit(i, e.target.value)}
                        onKeyDown={(e: React.KeyboardEvent) => { if (e.key === 'Backspace' && !d && i > 0) inputRefs.current[i-1]?.focus() }}
                        sx={{
                          width: 44, height: 50, textAlign: 'center',
                          fontSize: '1.125rem', fontWeight: 700,
                          background: isDark ? alpha('#1e2235', 0.8) : '#f8f9fb',
                          border: `1.5px solid ${d ? alpha(accent, 0.5) : alpha(isDark ? '#334155' : '#cbd5e1', 0.7)}`,
                          borderRadius: '8px', color: isDark ? '#e2e8f0' : '#0f172a',
                          outline: 'none', fontFamily: '"Syne", sans-serif',
                          transition: 'all 0.15s ease',
                          '&:focus': { borderColor: accent, boxShadow: `0 0 0 3px ${alpha(accent, 0.12)}` },
                        }}
                      />
                    ))}
                  </Box>

                  {loading && (
                    <LinearProgress sx={{ borderRadius: 1.5, height: 2, background: alpha(accent, 0.1), '& .MuiLinearProgress-bar': { background: accent } }} />
                  )}
                </Box>
              </Box>
            </motion.div>
          )}

          {/* ── Step 2: Backup Codes ── */}
          {step === 2 && setup && (
            <motion.div key="step2" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
              <Alert severity="warning" sx={{ mb: 1.5, borderRadius: '8px', fontSize: '0.75rem', py: 1 }}
                icon={<WarningAmberRounded />}
              >
                <strong>Save these codes now.</strong> Won't be shown again. Each code can only be used once.
              </Alert>

              {/* Backup codes grid */}
              <Box sx={{
                display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 0.75,
                p: 1.5, borderRadius: '10px', mb: 1.5,
                background: isDark ? alpha('#1e2235', 0.5) : alpha('#f1f5f9', 0.8),
                border: `1px solid ${border}`,
              }}>
                {setup.backupCodes.map((code, i) => (
                  <Box
                    key={i}
                    sx={{
                      display: 'flex', alignItems: 'center', gap: 0.75,
                      p: 0.75, borderRadius: '6px',
                      background: isDark ? alpha('#0d0f1c', 0.5) : '#fff',
                      border: `1px solid ${border}`,
                    }}
                  >
                    <Typography sx={{ fontFamily: '"JetBrains Mono", monospace', fontSize: '0.7rem', fontWeight: 600, flex: 1, color: 'text.primary', letterSpacing: '0.05em' }}>
                      {code}
                    </Typography>
                    <Tooltip title={copied === code ? 'Copied!' : 'Copy'}>
                      <IconButton size="small" onClick={() => copyToClipboard(code, code)} sx={{ p: 0.25 }}>
                        {copied === code ? <CheckRounded sx={{ fontSize: 11, color: 'success.main' }} /> : <ContentCopy sx={{ fontSize: 11, color: 'text.disabled' }} />}
                      </IconButton>
                    </Tooltip>
                  </Box>
                ))}
              </Box>

              <Box sx={{ display: 'flex', gap: 1 }}>
                <Button
                  fullWidth
                  variant="outlined"
                  size="small"
                  startIcon={<DownloadRounded sx={{ fontSize: 16 }} />}
                  onClick={downloadCodes}
                  color={savedCodes ? 'success' : 'primary'}
                  sx={{ borderRadius: '8px', fontSize: '0.8125rem' }}
                >
                  {savedCodes ? 'Downloaded ✓' : 'Download'}
                </Button>
                <Button
                  fullWidth
                  variant="outlined"
                  size="small"
                  startIcon={copied === 'all' ? <CheckRounded sx={{ fontSize: 16 }} /> : <ContentCopy sx={{ fontSize: 16 }} />}
                  onClick={() => copyToClipboard(setup.backupCodes.join('\n'), 'all')}
                  color={copied === 'all' ? 'success' : 'primary'}
                  sx={{ borderRadius: '8px', fontSize: '0.8125rem' }}
                >
                  {copied === 'all' ? 'Copied ✓' : 'Copy All'}
                </Button>
              </Box>
            </motion.div>
          )}
        </AnimatePresence>
      </DialogContent>

      <DialogActions sx={{ px: 2, py: 1.5, borderTop: `1px solid ${border}`, gap: 1 }}>
        {step < 2 && (
          <Button onClick={onClose} variant="text" size="small" sx={{ color: 'text.secondary', textTransform: 'none' }} disabled={loading}>
            Cancel
          </Button>
        )}
        {step === 2 && (
          <Button
            onClick={handleComplete}
            variant="contained"
            size="small"
            disabled={!savedCodes && codeDigits.join('').length < 6}
            startIcon={<ShieldOutlined sx={{ fontSize: 16 }} />}
            sx={{ borderRadius: '8px', ml: 'auto', textTransform: 'none' }}
          >
            Finish Setup
          </Button>
        )}
        {step === 1 && !savedCodes && (
          <Typography sx={{ fontSize: '0.7rem', color: 'text.disabled', ml: 'auto' }}>
            Enter code to continue
          </Typography>
        )}
      </DialogActions>
    </Dialog>
  )
}
