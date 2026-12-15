import { useCallback, useMemo, useState } from 'react'
import { apiRequest, clearAuthSession } from '../services/api'
import { AuthContext } from './AuthContextStore'


export function AuthProvider({ children }) {
  const [token, setToken] = useState(
    () => localStorage.getItem('lifesyncToken')
  )
  const [user, setUser] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem('lifesyncUser') || 'null')
    } catch {
      return null
    }
  })

  const login = useCallback(async (email, password) => {
    const data = await apiRequest('/api/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email, password }),
    })

    localStorage.setItem('lifesyncToken', data.token)
    localStorage.setItem('lifesyncUser', JSON.stringify(data.user))
    setToken(data.token)
    setUser(data.user)
    return data.user
  }, [])

  const register = useCallback(async (name, email, password) => {
    return apiRequest('/api/auth/register', {
      method: 'POST',
      body: JSON.stringify({ name, email, password }),
    })
  }, [])

  const logout = useCallback(() => {
    clearAuthSession()
    setToken(null)
    setUser(null)
  }, [])

  const value = useMemo(
    () => ({ token, user, login, register, logout }),
    [token, user, login, register, logout]
  )

  return (
    <AuthContext.Provider value={value}>
      {children}
    </AuthContext.Provider>
  )
}
