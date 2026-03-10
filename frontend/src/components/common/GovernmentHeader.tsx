import {
  AppBar,
  Toolbar,
  Container,
  Typography,
  Box,
  alpha,
  Link,
  Stack,
} from '@mui/material'
import { useTheme } from '@mui/material/styles'
import { motion } from 'framer-motion'

const SAFFRON = '#E8730A'
const GREEN   = '#138808'
const NAVY    = '#0A1F44'

function PhoneIcon({ color }) {
  return (
    <Box component="svg" viewBox="0 0 14 14" fill="none"
      sx={{ width: 11, height: 11, flexShrink: 0, opacity: 0.8 }}>
      <path
        d="M2.2 1.3C2.8 0.7 3.7 0.7 4.3 1.3L5.9 2.9C6.5 3.5 6.5 4.4 5.9 5L5.2 5.7C5.7 6.6 6.4 7.4 7.3 8.1L8 7.4C8.6 6.8 9.5 6.8 10.1 7.4L11.7 9C12.3 9.6 12.3 10.5 11.7 11.1L11 11.8C10 12.8 8.5 13.1 7.2 12.5C5.2 11.6 3.4 10.1 2 8.2 0.6 6.3 -0.1 4.1 0.5 2.5L1.2 1.8 2.2 1.3Z"
        fill={color}
      />
    </Box>
  )
}

export default function GovernmentHeader() {
  const theme  = useTheme()
  const isDark = theme.palette.mode === 'dark'

  const bg     = isDark ? '#07090F' : '#FFFFFF'
  const text   = isDark ? '#EEF1FF' : NAVY
  const muted  = isDark ? alpha('#EEF1FF', 0.42) : alpha(NAVY, 0.4)
  const border = isDark ? alpha('#fff', 0.06) : alpha(NAVY, 0.07)

  return (
    <AppBar position="static" elevation={0}
      sx={{ background: bg, borderBottom: `1px solid ${border}` }}
    >
      {/* Tricolour stripe */}
      <Box sx={{ display: 'flex', height: '3px' }}>
        <Box sx={{ flex: 1, background: SAFFRON }} />
        <Box sx={{ flex: 1, background: isDark ? alpha('#fff', 0.35) : '#F0F0F0' }} />
        <Box sx={{ flex: 1, background: GREEN }} />
      </Box>

      <Container maxWidth="xl" sx={{ px: { xs: 2, sm: 3, md: 4 } }}>
        <Toolbar
          disableGutters
          sx={{
            minHeight: { xs: 64, sm: 72 },
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
          }}
        >
          {/* LEFT — Emblem + Identity */}
          <Stack direction="row" alignItems="center" spacing={2}>

            {/* Emblem — bare, no container */}
            <motion.div
              initial={{ opacity: 0, y: -4 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5, ease: 'easeOut' }}
            >
              <Box
                component="img"
                src="/emblem.png"
                alt="National Emblem of India"
                sx={{
                  width:  { xs: 44, sm: 50 },
                  height: { xs: 44, sm: 50 },
                  objectFit: 'contain',
                  display: 'block',
                  flexShrink: 0,
                  filter: isDark
                    ? 'brightness(1.1) drop-shadow(0 2px 6px rgba(0,0,0,0.55))'
                    : 'drop-shadow(0 2px 6px rgba(10,31,68,0.18))',
                  userSelect: 'none',
                }}
              />
            </motion.div>

            {/* Text identity */}
            <motion.div
              initial={{ opacity: 0, x: -8 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ duration: 0.45, delay: 0.1, ease: 'easeOut' }}
            >
              <Stack spacing={0.1}>
                <Typography sx={{
                  fontSize: { xs: '0.58rem', sm: '0.63rem' },
                  fontWeight: 700,
                  color: theme.palette.text.primary,
                  letterSpacing: '0.13em',
                  textTransform: 'uppercase',
                  lineHeight: 1.5,
                 fontFamily: '"DM Sans", sans-serif',
                }}>
                  Government of India
                </Typography>
                <Typography sx={{
                  fontSize: { xs: '0.95rem', sm: '1.10rem' },
                  fontWeight: 700,
                 color: theme.palette.primary.main,
                  letterSpacing: '0.01em',
                  lineHeight: 1.2,
                  fontFamily: '"Tiro Devanagari Hindi", "Noto Serif Devanagari", "Mangal", Georgia, serif',
                }}>
                  भारत सरकार
                </Typography>
              </Stack>
            </motion.div>
          </Stack>

          {/* RIGHT — Helpdesk */}
          <motion.div
            initial={{ opacity: 0, x: 8 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.45, delay: 0.15, ease: 'easeOut' }}
          >
            <Stack
              sx={{
                display: { xs: 'none', sm: 'flex' },
                alignItems: 'flex-end',
                gap: 0.3,
              }}
            >
              <Typography sx={{
                fontSize: '0.57rem',
                fontWeight: 600,
                color: muted,
                letterSpacing: '0.12em',
                textTransform: 'uppercase',
                fontFamily: '"DM Sans", sans-serif',
              }}>
                Helpdesk
              </Typography>

              <Stack direction="row" spacing={0.75} alignItems="center">
                <PhoneIcon color={SAFFRON} />
                <Link href="tel:1800111222" underline="none" sx={{
                  fontSize: '0.92rem',
                  fontWeight: 700,
                  color: text,
                  fontFamily: '"DM Mono", monospace',
                  letterSpacing: '0.04em',
                  transition: 'color 0.16s',
                  '&:hover': { color: SAFFRON },
                }}>
                  1800-111-222
                </Link>
                <Box sx={{
                  width: 3, height: 3, borderRadius: '50%',
                  background: alpha(muted, 0.5),
                }} />
                <Link href="mailto:support@nic.in" underline="none" sx={{
                  fontSize: '0.74rem',
                  color: muted,
                  fontFamily: '"DM Sans", sans-serif',
                  transition: 'color 0.16s',
                  '&:hover': { color: text },
                }}>
                  support@nic.in
                </Link>
              </Stack>

              <Typography sx={{
                fontSize: '0.59rem',
                color: alpha(muted, 0.65),
                fontFamily: '"DM Sans", sans-serif',
              }}>
                24×7 · Authorised users only
              </Typography>
            </Stack>
          </motion.div>
        </Toolbar>
      </Container>
    </AppBar>
  )
}
