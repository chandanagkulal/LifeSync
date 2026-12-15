import { NavLink, Outlet, useNavigate } from 'react-router-dom'
import { ArrowLeft, LayoutDashboard, Megaphone, Users, LogOut } from 'lucide-react'
import { useAuth } from '../hooks/useAuth'
import './admin.css'

function AdminLayout() {
  const { user, logout } = useAuth()
  const navigate = useNavigate()

  const handleLogout = () => {
    logout()
    navigate('/login', { replace: true })
  }

  return (
    <div className="admin-shell">
      <aside className="admin-sidebar">
        <div className="admin-brand">
          <span className="admin-brand-mark">L</span>
          <div><strong>LifeSync</strong><small>ADMIN CONSOLE</small></div>
        </div>
        <nav className="admin-nav" aria-label="Admin navigation">
          <NavLink to="/admin" end><LayoutDashboard size={18} />Overview</NavLink>
          <NavLink to="/admin/users"><Users size={18} />Users</NavLink>
          <NavLink to="/admin/announcements"><Megaphone size={18} />Announcements</NavLink>
        </nav>
        <div className="admin-sidebar-bottom">
          <div className="admin-account"><span>{user?.name?.charAt(0)?.toUpperCase() || 'A'}</span><div><strong>{user?.name || 'Administrator'}</strong><small>Administrator</small></div></div>
          <button type="button" onClick={() => navigate('/dashboard')}><ArrowLeft size={17} />LifeSync app</button>
          <button type="button" onClick={handleLogout}><LogOut size={17} />Log out</button>
        </div>
      </aside>
      <main className="admin-content"><Outlet /></main>
    </div>
  )
}

export default AdminLayout
