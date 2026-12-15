import { useCallback, useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import ViewModeToggle from '../components/ViewModeToggle'
import {
  Bell,
  CalendarClock,
  Check,
  CheckCheck,
  ListTodo,
  ReceiptText,
  Repeat,
  TriangleAlert,
} from 'lucide-react'
import {
  apiRequest,
  NOTIFICATIONS_UPDATED_EVENT,
} from '../services/api'
import './Notifications.css'

const sourceDetails = {
  task: { label: 'Task', Icon: ListTodo },
  bill: { label: 'Bill', Icon: ReceiptText },
  subscription: { label: 'Subscription', Icon: Repeat },
  calendar: { label: 'Calendar event', Icon: CalendarClock },
}

const formatDueDate = (notification) => {
  const options =
    notification.sourceType === 'calendar'
      ? { dateStyle: 'medium', timeStyle: 'short' }
      : { dateStyle: 'medium' }

  return new Intl.DateTimeFormat(undefined, options).format(
    new Date(notification.dueDate)
  )
}

function Notifications() {
  const [notifications, setNotifications] = useState([])
  const [unreadCount, setUnreadCount] = useState(0)
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const [viewMode, setViewMode] = useState('cards')

  const loadNotifications = useCallback(async ({ silent = false } = {}) => {
    if (!silent) setLoading(true)
    setError('')

    try {
      const data = await apiRequest('/api/notifications')
      setNotifications(data.notifications)
      setUnreadCount(data.unreadCount)
    } catch (loadError) {
      setError(loadError.message)
    } finally {
      if (!silent) setLoading(false)
    }
  }, [])

  useEffect(() => {
    loadNotifications()
    const handleNotificationsUpdated = () =>
      loadNotifications({ silent: true })
    const intervalId = window.setInterval(
      () => loadNotifications({ silent: true }),
      60000
    )
    window.addEventListener(NOTIFICATIONS_UPDATED_EVENT, handleNotificationsUpdated)

    return () => {
      window.clearInterval(intervalId)
      window.removeEventListener(NOTIFICATIONS_UPDATED_EVENT, handleNotificationsUpdated)
    }
  }, [loadNotifications])

  const markAsRead = async (id) => {
    setSaving(true)
    setError('')

    try {
      await apiRequest(`/api/notifications/${id}/read`, {
        method: 'PATCH',
      })
      setNotifications((current) =>
        current.map((notification) =>
          notification._id === id
            ? { ...notification, readAt: new Date().toISOString() }
            : notification
        )
      )
      setUnreadCount((current) => Math.max(0, current - 1))
      window.dispatchEvent(new Event(NOTIFICATIONS_UPDATED_EVENT))
    } catch (saveError) {
      setError(saveError.message)
    } finally {
      setSaving(false)
    }
  }

  const markAllAsRead = async () => {
    setSaving(true)
    setError('')

    try {
      await apiRequest('/api/notifications/read-all', {
        method: 'PATCH',
      })
      const readAt = new Date().toISOString()
      setNotifications((current) =>
        current.map((notification) => ({ ...notification, readAt }))
      )
      setUnreadCount(0)
      window.dispatchEvent(new Event(NOTIFICATIONS_UPDATED_EVENT))
    } catch (saveError) {
      setError(saveError.message)
    } finally {
      setSaving(false)
    }
  }

  return (
    <section className="notifications-page">
      <header className="notifications-header">
        <div>
          <h1>Notifications</h1>
          <p>Reminders for upcoming tasks, bills, renewals, and events.</p>
        </div>
        <div className="notifications-actions">
          {unreadCount > 0 && (
            <button
              className="notifications-secondary-button"
              type="button"
              onClick={markAllAsRead}
              disabled={saving}
            >
              <CheckCheck size={17} />
              Mark all read
            </button>
          )}
          <ViewModeToggle value={viewMode} onChange={setViewMode} label="Notifications view" />
        </div>
      </header>

      {error && (
        <div className="notifications-error" role="alert">
          <TriangleAlert size={18} />
          <span>{error}</span>
        </div>
      )}

      {loading ? (
        <div className="notifications-empty" role="status">
          Loading notifications...
        </div>
      ) : notifications.length === 0 ? (
        <div className="notifications-empty">
          <Bell size={30} />
          <h2>You’re all caught up</h2>
          <p>Upcoming reminders will appear here.</p>
        </div>
      ) : (
        <>
        <div className="notifications-list record-card-grid" style={{ display: viewMode === 'cards' ? 'grid' : 'none' }}>
          {notifications.map((notification) => {
            const details =
              sourceDetails[notification.sourceType] || sourceDetails.task
            const Icon = details.Icon

            return (
              <article
                className={`record-card notification-card ${
                  notification.readAt ? 'read' : 'unread'
                }`}
                key={notification._id}
              >
                <div className="notification-icon">
                  <Icon size={20} />
                </div>

                <div className="notification-content">
                  <div className="notification-meta">
                    <span>{details.label}</span>
                    <time dateTime={notification.dueDate}>
                      Due {formatDueDate(notification)}
                    </time>
                  </div>
                  <h2>{notification.title}</h2>
                  <p>{notification.message}</p>
                  {notification.emailStatus === 'not-configured' && (
                    <p className="notification-email-note">
                      In-app reminder saved. Email is waiting for SMTP setup.
                    </p>
                  )}
                  {notification.emailStatus === 'failed' && (
                    <p className="notification-email-note" role="status">
                      The email reminder could not be sent and will be retried.
                    </p>
                  )}
                  <div className="notification-card-actions">
                    <Link to={notification.targetPath}>Open {details.label}</Link>
                    {!notification.readAt && (
                      <button
                        type="button"
                        onClick={() => markAsRead(notification._id)}
                        disabled={saving}
                      >
                        <Check size={15} />
                        Mark as read
                      </button>
                    )}
                  </div>
                </div>

                {!notification.readAt && (
                  <span className="notification-unread-dot" aria-label="Unread" />
                )}
              </article>
            )
          })}
        </div>
        <div className="record-table-wrap" style={{ display: viewMode === 'table' ? 'block' : 'none' }}>
          <table className="record-table notification-table">
            <thead><tr><th>Source</th><th>Notification</th><th>Due date</th><th>Read status</th><th>Actions</th></tr></thead>
            <tbody>
              {notifications.map((notification) => {
                const details = sourceDetails[notification.sourceType] || sourceDetails.task
                return (
                  <tr key={notification._id}>
                    <td>{details.label}</td>
                    <td><strong>{notification.title}</strong><div className="record-card-subtitle">{notification.message}</div></td>
                    <td>{formatDueDate(notification)}</td>
                    <td><span className={`record-card-status ${notification.readAt ? 'success' : 'warning'}`}>{notification.readAt ? 'Read' : 'Unread'}</span></td>
                    <td>
                      <div className="notification-table-actions">
                        <Link className="notification-table-open" to={notification.targetPath}>Open</Link>
                        {!notification.readAt && (
                          <button type="button" title="Mark as read" disabled={saving} onClick={() => markAsRead(notification._id)}>
                            <Check size={15} />
                            <span>Mark read</span>
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
        </>
      )}
    </section>
  )
}

export default Notifications
