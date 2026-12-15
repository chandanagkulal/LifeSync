import { useCallback, useEffect, useMemo, useState } from 'react'
import { useAuth } from '../hooks/useAuth'
import { apiRequest } from '../services/api'
import { applyAppearance, DEFAULT_APPEARANCE, normalizeAppearance } from '../utils/theme'
import { AppearanceContext } from './AppearanceContextStore'

export function AppearanceProvider({ children }) {
  const { token } = useAuth()
  const [appearance, setAppearanceState] = useState(DEFAULT_APPEARANCE)

  const replaceAppearance = useCallback((value) => {
    const next = normalizeAppearance(value)
    setAppearanceState(next)
    applyAppearance(next)
  }, [])

  const setAppearance = useCallback((updates) => {
    setAppearanceState((current) => {
      const next = normalizeAppearance({ ...current, ...updates })
      applyAppearance(next)
      return next
    })
  }, [])

  useEffect(() => {
    let active = true
    replaceAppearance(DEFAULT_APPEARANCE)
    if (!token) return () => { active = false }

    apiRequest('/api/settings')
      .then((data) => {
        if (active) replaceAppearance(data.preferences)
      })
      .catch((error) => {
        if (active) console.error('Unable to load saved appearance:', error.message)
      })

    return () => { active = false }
  }, [token, replaceAppearance])

  useEffect(() => {
    if (appearance.theme !== 'System') return undefined
    const query = window.matchMedia('(prefers-color-scheme: dark)')
    const updateSystemTheme = () => applyAppearance(appearance)
    query.addEventListener('change', updateSystemTheme)
    return () => query.removeEventListener('change', updateSystemTheme)
  }, [appearance])

  const value = useMemo(
    () => ({ appearance, setAppearance, replaceAppearance }),
    [appearance, setAppearance, replaceAppearance]
  )

  return (
    <AppearanceContext.Provider value={value}>
      {children}
    </AppearanceContext.Provider>
  )
}
