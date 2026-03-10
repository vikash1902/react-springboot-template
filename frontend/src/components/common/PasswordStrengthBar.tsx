import { Box, Typography, alpha } from '@mui/material'
import { CheckCircleOutlined, RadioButtonUncheckedOutlined } from '@mui/icons-material'
import { motion } from 'framer-motion'
import { usePasswordStrength } from '@/hooks/usePasswordStrength'

interface Props {
  password: string
  showChecks?: boolean
}

const CHECKS = [
  { key: 'length',    label: 'At least 12 characters' },
  { key: 'uppercase', label: 'One uppercase letter' },
  { key: 'number',    label: 'One number' },
  { key: 'symbol',    label: 'One special character' },
] as const

export function PasswordStrengthBar({ password, showChecks = true }: Props) {
  const strength = usePasswordStrength(password)

  if (!password) return null

  return (
    <Box sx={{ mt: 0.75, mb: 0.5 }}>
      {/* Bar */}
      <Box sx={{ display: 'flex', gap: 0.5, mb: 0.75 }}>
        {[1, 2, 3, 4].map(i => (
          <Box
            key={i}
            sx={{
              flex: 1, height: 3, borderRadius: 2,
              background: i <= strength.score ? strength.color : alpha('#334155', 0.4),
              transition: 'background 0.3s ease',
            }}
          />
        ))}
      </Box>

      {/* Label */}
      <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: showChecks ? 1 : 0 }}>
        <Typography sx={{ fontSize: '0.6875rem', color: 'text.disabled' }}>
          Password strength
        </Typography>
        {strength.label && (
          <Typography sx={{ fontSize: '0.6875rem', fontWeight: 700, color: strength.color }}>
            {strength.label}
          </Typography>
        )}
      </Box>

      {/* Checks */}
      {showChecks && (
        <Box sx={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 0.25 }}>
          {CHECKS.map(({ key, label }) => {
            const passed = strength.checks[key]
            return (
              <motion.div
                key={key}
                initial={{ opacity: 0, x: -4 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ duration: 0.15 }}
              >
                <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.5 }}>
                  {passed
                    ? <CheckCircleOutlined sx={{ fontSize: 12, color: '#10b981' }} />
                    : <RadioButtonUncheckedOutlined sx={{ fontSize: 12, color: 'text.disabled' }} />}
                  <Typography sx={{
                    fontSize: '0.6875rem',
                    color: passed ? '#10b981' : 'text.disabled',
                    transition: 'color 0.2s',
                  }}>
                    {label}
                  </Typography>
                </Box>
              </motion.div>
            )
          })}
        </Box>
      )}
    </Box>
  )
}
