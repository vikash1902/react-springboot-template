import { useMemo } from 'react'

export interface PasswordStrength {
  score:    0 | 1 | 2 | 3 | 4  // 0=empty, 1=weak, 2=fair, 3=good, 4=strong
  label:    string
  color:    string
  percent:  number
  checks: {
    length:    boolean
    uppercase: boolean
    number:    boolean
    symbol:    boolean
    noSpaces:  boolean
  }
}

export function usePasswordStrength(password: string): PasswordStrength {
  return useMemo(() => {
    const checks = {
      length:    password.length >= 12,
      uppercase: /[A-Z]/.test(password),
      number:    /\d/.test(password),
      symbol:    /[^a-zA-Z0-9]/.test(password),
      noSpaces:  !/ /.test(password) && password.length > 0,
    }

    if (!password) {
      return { score: 0, label: '', color: 'transparent', percent: 0, checks }
    }

    const passed = Object.values(checks).filter(Boolean).length

    if (passed <= 1) return { score: 1, label: 'Weak',   color: '#ef4444', percent: 20,  checks }
    if (passed === 2) return { score: 2, label: 'Fair',   color: '#f59e0b', percent: 45,  checks }
    if (passed === 3) return { score: 2, label: 'Fair',   color: '#f59e0b', percent: 55,  checks }
    if (passed === 4) return { score: 3, label: 'Good',   color: '#10b981', percent: 80,  checks }
    return             { score: 4, label: 'Strong', color: '#22d3ee', percent: 100, checks }
  }, [password])
}
