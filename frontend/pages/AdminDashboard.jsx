import { useEffect, useState } from 'react'
import { Activity, CalendarDays, CheckSquare, CreditCard, DollarSign, Receipt, Target, Users } from 'lucide-react'
import { Link } from 'react-router-dom'
import { apiRequest } from '../services/api'

const emptyStats = {
  users: { total: 0, active: 0, inactive: 0 },
  platform: { tasks: 0, expenses: 0, bills: 0, subscriptions: 0, goals: 0, events: 0, announcements: 0 },
}

function AdminDashboard() {
  const [stats, setStats] = useState(emptyStats)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    apiRequest('/api/admin/dashboard')
      .then(setStats)
      .catch((requestError) => setError(requestError.message))
      .finally(() => setLoading(false))
  }, [])

  const userCards = [
    { label: 'Registered users', value: stats.users.total, icon: Users, tone: 'violet' },
    { label: 'Active accounts', value: stats.users.active, icon: Activity, tone: 'green' },
    { label: 'Deactivated accounts', value: stats.users.inactive, icon: Users, tone: 'amber' },
  ]
  const platformCards = [
    { label: 'Tasks', value: stats.platform.tasks, icon: CheckSquare },
    { label: 'Expenses', value: stats.platform.expenses, icon: DollarSign },
    { label: 'Bills', value: stats.platform.bills, icon: Receipt },
    { label: 'Subscriptions', value: stats.platform.subscriptions, icon: CreditCard },
    { label: 'Goals', value: stats.platform.goals, icon: Target },
    { label: 'Calendar events', value: stats.platform.events, icon: CalendarDays },
  ]

  return (
    <div className="admin-page">
      <header className="admin-page-header">
        <div><span className="admin-eyebrow">PLATFORM CONTROL</span><h1>Overview</h1><p>Account and platform totals at a glance.</p></div>
        <Link className="admin-primary-link" to="/admin/users"><Users size={17} />Manage users</Link>
      </header>
      {error && <div className="admin-alert" role="alert">{error}</div>}
      <section className="admin-stat-grid">
        {userCards.map(({ label, value, icon: Icon, tone }) => (
          <article className="admin-stat-card" key={label}>
            <div className={`admin-stat-icon ${tone}`}><Icon size={20} /></div>
            <span>{label}</span><strong>{loading ? '—' : value.toLocaleString()}</strong>
          </article>
        ))}
      </section>
      <section className="admin-section-card">
        <div className="admin-section-heading"><div><h2>Platform statistics</h2><p>Aggregate totals only. Personal user records are not shown here.</p></div><span className="admin-total-pill">{stats.platform.announcements} announcements</span></div>
        <div className="admin-platform-grid">
          {platformCards.map(({ label, value, icon: Icon }) => (
            <div className="admin-platform-item" key={label}><Icon size={18} /><span>{label}</span><strong>{loading ? '—' : value.toLocaleString()}</strong></div>
          ))}
        </div>
      </section>
    </div>
  )
}

export default AdminDashboard
