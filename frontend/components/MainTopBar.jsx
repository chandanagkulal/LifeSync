import { useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { Bell, LogOut, Menu, RefreshCw, ShieldCheck, X } from 'lucide-react'
import { useAuth } from '../hooks/useAuth'
import {
  apiRequest,
  NOTIFICATIONS_UPDATED_EVENT,
} from '../services/api'

function MainTopBar({ onMenuToggle = () => {}, menuOpen = false }) {
  const navigate = useNavigate()
  const { user, logout } = useAuth()
  const [unreadCount, setUnreadCount] = useState(0)

  useEffect(() => {
    let active = true

    const loadUnreadCount = async () => {
      try {
        const result = await apiRequest('/api/notifications/unread-count')
        if (active) setUnreadCount(result.unreadCount || 0)
      } catch (error) {
        console.error('Unable to load unread notification count:', error)
      }
    }

    loadUnreadCount()
    const intervalId = window.setInterval(loadUnreadCount, 60000)
    window.addEventListener(NOTIFICATIONS_UPDATED_EVENT, loadUnreadCount)

    return () => {
      active = false
      window.clearInterval(intervalId)
      window.removeEventListener(NOTIFICATIONS_UPDATED_EVENT, loadUnreadCount)
    }
  }, [])

  const handleLogout = () => {
    logout()
    navigate('/login', { replace: true })
  }

  const avatarLetter = (user?.name || user?.email || 'U')
    .trim()
    .charAt(0)
    .toUpperCase()

  return (
    <div className="main-topbar">
      <div className="main-topbar-actions">
        <button
          className="main-topbar-button main-topbar-menu"
          type="button"
          onClick={onMenuToggle}
          aria-label={menuOpen ? 'Close navigation menu' : 'Open navigation menu'}
          aria-expanded={menuOpen}
          aria-controls="primary-navigation"
        >
          {menuOpen ? <X size={21} /> : <Menu size={21} />}
        </button>
        <button
          className="main-topbar-button main-topbar-refresh"
          type="button"
          onClick={() => window.location.reload()}
          title="Refresh page"
        >
          <RefreshCw size={15} />
          <span>Refresh</span>
        </button>
        <Link
          className="main-topbar-button main-topbar-notifications"
          to="/notifications"
          aria-label={`${unreadCount} unread notifications`}
          title="Notifications"
        >
          <Bell size={18} />
          {unreadCount > 0 && (
            <span className="main-topbar-badge">
              {unreadCount > 99 ? '99+' : unreadCount}
            </span>
          )}
        </Link>
        {user?.role === 'admin' && (
          <Link
            className="main-topbar-button main-topbar-admin"
            to="/admin"
            title="Return to Admin Panel"
            aria-label="Return to Admin Panel"
          >
            <ShieldCheck size={17} />
            <span>Admin Panel</span>
          </Link>
        )}
        <Link
          className="main-topbar-profile"
          to="/settings"
          title="Profile and settings"
        >
          <span className="main-topbar-avatar">{avatarLetter}</span>
        </Link>
        <button
          className="main-topbar-button main-topbar-logout"
          type="button"
          onClick={handleLogout}
          aria-label="Log out"
          title="Log out"
        >
          <LogOut size={17} />
        </button>
      </div>
    </div>
  )
}

export default MainTopBar
