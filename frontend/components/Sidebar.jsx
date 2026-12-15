
import { useEffect, useState } from 'react'
import { NavLink, useNavigate } from 'react-router-dom'
import { useAuth } from '../hooks/useAuth'
import {
  apiRequest,
  NOTIFICATIONS_UPDATED_EVENT,
} from '../services/api'
import lifeSyncLogo from '../assets/logo_lifesync.png'
import {
  LayoutDashboard,
  CheckSquare,
  CalendarDays,
  Wallet,
  Receipt,
  Repeat,
  Target,
  ChartNoAxesCombined,
  Bell,
  Settings,
  LogOut,
  ShieldCheck,
} from 'lucide-react'

const menuItems = [
  { name: 'Dashboard', path: '/dashboard', icon: LayoutDashboard },
  { name: 'Tasks', path: '/tasks', icon: CheckSquare },
  { name: 'Calendar', path: '/calendar', icon: CalendarDays },
  { name: 'Expenses', path: '/expenses', icon: Wallet },
  { name: 'Bills', path: '/bills', icon: Receipt },
  { name: 'Subscriptions', path: '/subscriptions', icon: Repeat },
  { name: 'Goals', path: '/goals', icon: Target },
  { name: 'Analytics', path: '/analytics', icon: ChartNoAxesCombined },
  { name: 'Notifications', path: '/notifications', icon: Bell },
  { name: 'Settings', path: '/settings', icon: Settings },
]

function Sidebar({ isOpen = false, onClose = () => {} }) {
  const navigate = useNavigate()
  const { logout, user } = useAuth()
  const [unreadCount, setUnreadCount] = useState(0)

  useEffect(() => {
    let active = true

    const loadUnreadCount = async () => {
      try {
        const data = await apiRequest('/api/notifications/unread-count')
        if (active) setUnreadCount(data.unreadCount)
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
    onClose()
    logout()
    navigate('/login', { replace: true })
  }

  const visibleMenuItems = user?.role === 'admin'
    ? [...menuItems, { name: 'Return to Admin Panel', path: '/admin', icon: ShieldCheck }]
    : menuItems

  return (
    <aside className={`sidebar${isOpen ? ' is-open' : ''}`}>
      <div className="sidebar-brand">
        <img
          className="sidebar-logo"
          src={lifeSyncLogo}
          alt="LifeSync logo"
        />
      </div>

      <nav className="sidebar-menu" id="primary-navigation" aria-label="Main navigation">
        {visibleMenuItems.map((item) => {
          const Icon = item.icon

          return (
            <NavLink
              key={item.name}
              to={item.path}
              title={item.name}
              aria-label={item.name}
              onClick={onClose}
              className={({ isActive }) =>
                isActive ? 'sidebar-link active' : 'sidebar-link'
              }
            >
              <Icon size={20} />
              <span>{item.name}</span>
              {item.path === '/notifications' && unreadCount > 0 && (
                <span
                  className="sidebar-notification-count"
                  aria-label={`${unreadCount} unread notifications`}
                >
                  {unreadCount > 99 ? '99+' : unreadCount}
                </span>
              )}
            </NavLink>
          )
        })}
      </nav>

      <div className="sidebar-logout">
        <button
          type="button"
          className="sidebar-link logout-button"
          onClick={handleLogout}
        >
          <LogOut size={20} />
          <span>Logout</span>
        </button>
      </div>
    </aside>
  )
}

export default Sidebar
