import { Box, Container, Typography, alpha, Link, Stack, Divider } from '@mui/material'
import { useTheme } from '@mui/material/styles'

const SAFFRON = '#E8730A'
const GREEN   = '#138808'
const NAVY    = '#0A1F44'

const POLICY_LINKS = [
  { label: 'Privacy Policy',  href: '#' },
  { label: 'Accessibility',   href: '#' },
  { label: 'Terms of Use',    href: '#' },
  { label: 'Data Governance', href: '#' },
]

export default function GovernmentFooter() {
  const theme  = useTheme()
  const isDark = theme.palette.mode === 'dark'

  const bg     = isDark ? '#07090F' : '#FFFFFF'
  const text   = isDark ? '#EEF1FF' : NAVY
  const muted  = isDark ? alpha('#EEF1FF', 0.38) : alpha(NAVY, 0.38)
  const border = isDark ? alpha('#fff', 0.06) : alpha(NAVY, 0.07)

  return (
    <Box component="footer" sx={{ background: bg, borderTop: `1px solid ${border}` }}>
      <Container maxWidth="xl" sx={{ px: { xs: 2, sm: 3, md: 4 } }}>

        {/* Single row */}
        <Box sx={{
          py: 1.75,
          display: 'flex',
          flexDirection: { xs: 'column', sm: 'row' },
          alignItems: { xs: 'flex-start', sm: 'center' },
          justifyContent: 'space-between',
          gap: { xs: 1.5, sm: 0 },
        }}>

          {/* Left — copyright */}
          <Typography sx={{
            fontSize: '0.72rem',
            color: muted,
            fontFamily: '"DM Sans", sans-serif',
          }}>
            © 2026{' '}
            <Box component="span" sx={{ color: text, fontWeight: 600 }}>
              National Informatics Centre
            </Box>
            {' '}· Ministry of Electronics & IT
          </Typography>

          {/* Centre — policy links */}
          <Stack
            direction="row"
            alignItems="center"
            divider={
              <Box sx={{ width: 3, height: 3, borderRadius: '50%', background: border, mx: 1.25 }} />
            }
            sx={{ flexWrap: 'wrap', gap: 0 }}
          >
            {POLICY_LINKS.map(link => (
              <Link key={link.label} href={link.href} underline="none" sx={{
                fontSize: '0.72rem',
                color: muted,
                fontFamily: '"DM Sans", sans-serif',
                transition: 'color 0.15s',
                '&:hover': { color: text },
              }}>
                {link.label}
              </Link>
            ))}
          </Stack>

          {/* Right — security */}
          <Stack direction="row" spacing={0.75} alignItems="center">
            <Typography sx={{
              fontSize: '0.72rem',
              color: muted,
              fontFamily: '"DM Sans", sans-serif',
            }}>
              Security:
            </Typography>
            <Link href="mailto:cert-in@nic.in" underline="none" sx={{
              fontSize: '0.72rem',
              fontWeight: 600,
              color: SAFFRON,
              fontFamily: '"DM Mono", monospace',
              letterSpacing: '0.02em',
              transition: 'opacity 0.15s',
              '&:hover': { opacity: 0.7 },
            }}>
              cert-in@nic.in
            </Link>
          </Stack>
        </Box>
      </Container>

      {/* Tricolour bottom accent */}
      <Box sx={{ display: 'flex', height: '2px' }}>
        <Box sx={{ flex: 1, background: SAFFRON }} />
        <Box sx={{ flex: 1, background: isDark ? alpha('#fff', 0.25) : '#E8E8E8' }} />
        <Box sx={{ flex: 1, background: GREEN }} />
      </Box>
    </Box>
  )
}
