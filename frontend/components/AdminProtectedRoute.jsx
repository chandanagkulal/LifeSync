import { useEffect, useState } from 'react'
import { Navigate, Outlet } from 'react-router-dom'
import { useAuth } from '../hooks/useAuth'
import { apiRequest } from '../services/api'

function AdminProtectedRoute() {
  const { token } = useAuth()
  const [status, setStatus] = useState(token ? 'checking' : 'signed-out')

  useEffect(() => {
    let active = true
    if (!token) {
      setStatus('signed-out')
      return () => { active = false }
    }

    setStatus('checking')
    apiRequest('/api/admin/dashboard')
      .then(() => { if (active) setStatus('allowed') })
      .catch(() => { if (active) setStatus('denied') })

    return () => { active = false }
  }, [token])

  if (status === 'signed-out') return <Navigate to="/login" replace />
  if (status === 'denied') return <Navigate to="/dashboard" replace />
  if (status !== 'allowed') {
    return <div className="admin-loading" role="status">Checking administrator access…</div>
  }
  return <Outlet />
}

export default AdminProtectedRoute
