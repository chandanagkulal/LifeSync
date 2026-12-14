
import { useCallback, useEffect, useMemo, useState } from 'react'
import {
  CalendarDays,
  ChevronLeft,
  ChevronRight,
  Plus,
  Pencil,
  Trash2,
  X,
} from 'lucide-react'
import { API_URL as SERVER_URL, NOTIFICATIONS_UPDATED_EVENT } from '../services/api'

const API_URL = `${SERVER_URL}/api/calendar`

const categories = [
  'Personal',
  'Work',
  'Health',
  'Meeting',
  'Reminder',
  'Other',
]

const colors = {
  terracotta: '#9f402d',
  blue: '#3974b8',
  green: '#39845c',
  purple: '#8061ad',
  orange: '#d58a32',
}

const emptyForm = {
  title: '',
  description: '',
  category: 'Personal',
  startDate: '',
  endDate: '',
  allDay: false,
  color: 'terracotta',
}

const getLocalDateKey = (date) => {
  const year = date.getFullYear()
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')
  return `${year}-${month}-${day}`
}

const toDateTimeInput = (value) => {
  if (!value) return ''

  const date = new Date(value)
  const year = date.getFullYear()
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')
  const hours = String(date.getHours()).padStart(2, '0')
  const minutes = String(date.getMinutes()).padStart(2, '0')

  return `${year}-${month}-${day}T${hours}:${minutes}`
}

const formatTime = (value) => {
  if (!value) return ''

  return new Date(value).toLocaleTimeString('en-IN', {
    hour: 'numeric',
    minute: '2-digit',
  })
}

const formatDate = (value) => {
  if (!value) return ''

  return new Date(value).toLocaleDateString('en-IN', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  })
}

const getErrorMessage = (error) =>
  error.message || 'Something went wrong. Please try again.'

function Calendar() {
  const [events, setEvents] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [saving, setSaving] = useState(false)

  const [currentDate, setCurrentDate] = useState(new Date())
  const [selectedDate, setSelectedDate] = useState(new Date())

  const [showModal, setShowModal] = useState(false)
  const [editingId, setEditingId] = useState(null)
  const [form, setForm] = useState(emptyForm)

  const token = localStorage.getItem('lifesyncToken')

  const request = useCallback(async (url, options = {}) => {
    if (!token) {
      throw new Error('Please log in again to continue.')
    }

    const response = await fetch(url, {
      ...options,
      headers: {
        Authorization: `Bearer ${token}`,
        'Content-Type': 'application/json',
        ...options.headers,
      },
    })

    const data = await response.json()

    if (!response.ok) {
      throw new Error(data.message || 'Request failed')
    }

    return data
  }, [token])

  const fetchEvents = useCallback(async () => {
    try {
      setLoading(true)
      setError('')

      const data = await request(API_URL)
      setEvents(data.events || [])
    } catch (err) {
      setError(getErrorMessage(err))
    } finally {
      setLoading(false)
    }
  }, [request])

  useEffect(() => {
    fetchEvents()
  }, [fetchEvents])

  const monthLabel = currentDate.toLocaleDateString('en-IN', {
    month: 'long',
    year: 'numeric',
  })

  const calendarDays = useMemo(() => {
    const year = currentDate.getFullYear()
    const month = currentDate.getMonth()

    const firstDay = new Date(year, month, 1)
    const startDay = firstDay.getDay()

    return Array.from({ length: 42 }, (_, index) => {
      return new Date(year, month, index - startDay + 1)
    })
  }, [currentDate])

  const selectedEvents = events
    .filter((event) => {
      return getLocalDateKey(new Date(event.startDate)) ===
        getLocalDateKey(selectedDate)
    })
    .sort((a, b) => new Date(a.startDate) - new Date(b.startDate))

  const todayEvents = events.filter((event) => {
    return getLocalDateKey(new Date(event.startDate)) ===
      getLocalDateKey(new Date())
  })

  const upcomingEvents = events
    .filter((event) => new Date(event.startDate) >= new Date())
    .sort((a, b) => new Date(a.startDate) - new Date(b.startDate))
    .slice(0, 4)

  const changeMonth = (amount) => {
    setCurrentDate(
      new Date(
        currentDate.getFullYear(),
        currentDate.getMonth() + amount,
        1
      )
    )
  }

  const openAddModal = () => {
    const dateKey = getLocalDateKey(selectedDate)

    setEditingId(null)
    setForm({
      ...emptyForm,
      startDate: `${dateKey}T09:00`,
      endDate: `${dateKey}T10:00`,
    })
    setShowModal(true)
  }

  const openEditModal = (event) => {
    setEditingId(event._id)
    setForm({
      title: event.title || '',
      description: event.description || '',
      category: event.category || 'Personal',
      startDate: toDateTimeInput(event.startDate),
      endDate: toDateTimeInput(event.endDate),
      allDay: Boolean(event.allDay),
      color: event.color || 'terracotta',
    })
    setShowModal(true)
  }

  const closeModal = () => {
    setShowModal(false)
    setEditingId(null)
    setForm(emptyForm)
  }

  const handleSubmit = async (e) => {
    e.preventDefault()

    if (!form.title.trim() || !form.startDate) {
      setError('Please enter an event title and start date.')
      return
    }

    if (
      form.endDate &&
      new Date(form.endDate) < new Date(form.startDate)
    ) {
      setError('End date cannot be before start date.')
      return
    }

    try {
      setSaving(true)
      setError('')

      const payload = {
        ...form,
        title: form.title.trim(),
        startDate: new Date(form.startDate).toISOString(),
        endDate: form.endDate
          ? new Date(form.endDate).toISOString()
          : null,
      }

      const url = editingId
        ? `${API_URL}/${editingId}`
        : API_URL

      const data = await request(url, {
        method: editingId ? 'PUT' : 'POST',
        body: JSON.stringify(payload),
      })

      if (!editingId) window.dispatchEvent(new Event(NOTIFICATIONS_UPDATED_EVENT))

      if (editingId) {
        setEvents((previous) =>
          previous.map((event) =>
            event._id === editingId ? data.event : event
          )
        )
      } else {
        setEvents((previous) => [...previous, data.event])
      }

      const savedDate = new Date(data.event.startDate)
      setSelectedDate(savedDate)
      setCurrentDate(
        new Date(savedDate.getFullYear(), savedDate.getMonth(), 1)
      )

      closeModal()
    } catch (err) {
      setError(getErrorMessage(err))
    } finally {
      setSaving(false)
    }
  }

  const handleDelete = async (id) => {
    if (!window.confirm('Are you sure you want to delete this event?')) {
      return
    }

    try {
      setError('')

      await request(`${API_URL}/${id}`, {
        method: 'DELETE',
      })

      setEvents((previous) =>
        previous.filter((event) => event._id !== id)
      )
    } catch (err) {
      setError(getErrorMessage(err))
    }
  }

  return (
    <div className="calendar-page">
      <style>{`
        .calendar-page {
          padding: 30px;
          color: #302b28;
          min-height: 100vh;
          background: #fcf9f5;
          font-family: Manrope, sans-serif;
        }
        .calendar-header {
          display: flex;
          justify-content: space-between;
          align-items: center;
          gap: 16px;
          margin-bottom: 26px;
          flex-wrap: wrap;
        }
        .calendar-header h1 {
          font-size: 27px;
          margin: 0 0 7px;
          font-weight: 800;
        }
        .calendar-muted {
          color: #8b817a;
          font-size: 13px;
        }
        .calendar-primary {
          background: #9f402d;
          color: white;
          border: 0;
          border-radius: 9px;
          padding: 12px 17px;
          display: inline-flex;
          align-items: center;
          gap: 8px;
          font-weight: 700;
          cursor: pointer;
        }
        .calendar-primary:hover { background: #823322; }
        .calendar-layout {
          display: grid;
          grid-template-columns: minmax(0, 1.7fr) minmax(260px, 0.8fr);
          gap: 22px;
          align-items: start;
        }
        .calendar-panel, .calendar-side-panel {
          background: white;
          border: 1px solid #eee7df;
          border-radius: 15px;
          padding: 21px;
          box-shadow: 0 3px 14px rgba(60, 40, 25, .035);
        }
        .calendar-month-heading {
          display: flex;
          align-items: center;
          justify-content: space-between;
          margin-bottom: 22px;
        }
        .calendar-month-heading h2 {
          font-size: 19px;
          margin: 0;
          font-weight: 800;
        }
        .calendar-nav {
          display: flex;
          gap: 7px;
        }
        .calendar-icon-button {
          border: 1px solid #eee7df;
          background: white;
          border-radius: 8px;
          width: 35px;
          height: 35px;
          display: grid;
          place-items: center;
          cursor: pointer;
          color: #514943;
        }
        .calendar-icon-button:hover { background: #fcf5ef; }
        .calendar-weekdays, .calendar-grid {
          display: grid;
          grid-template-columns: repeat(7, minmax(0, 1fr));
        }
        .calendar-weekday {
          text-align: center;
          color: #978c84;
          font-size: 11px;
          font-weight: 800;
          padding: 10px 0;
        }
        .calendar-day {
          min-height: 91px;
          border-top: 1px solid #f1ece7;
          border-right: 1px solid #f1ece7;
          padding: 8px 5px;
          cursor: pointer;
          background: white;
          text-align: left;
          color: #302b28;
          min-width: 0;
        }
        .calendar-day:nth-child(7n) { border-right: 0; }
        .calendar-day:hover { background: #fdf8f4; }
        .calendar-day.outside { background: #fcfbfa; color: #c5bdb6; }
        .calendar-day.selected { background: #fff2ec; }
        .calendar-day-number {
          width: 27px;
          height: 27px;
          display: grid;
          place-items: center;
          border-radius: 50%;
          font-size: 12px;
          font-weight: 700;
          margin-bottom: 5px;
        }
        .calendar-day.today .calendar-day-number {
          background: #9f402d;
          color: white;
        }
        .calendar-day.selected:not(.today) .calendar-day-number {
          background: #f4e1d9;
          color: #9f402d;
        }
        .calendar-event-dot {
          display: block;
          font-size: 10px;
          padding: 3px 5px;
          border-radius: 4px;
          margin-top: 3px;
          overflow: hidden;
          white-space: nowrap;
          text-overflow: ellipsis;
          font-weight: 700;
        }
        .calendar-side-panel h3 {
          font-size: 16px;
          margin: 0 0 5px;
        }
        .calendar-side-section { margin-bottom: 25px; }
        .calendar-side-heading {
          display: flex;
          justify-content: space-between;
          align-items: center;
          margin-bottom: 15px;
        }
        .calendar-event-card {
          border: 1px solid #f0e9e3;
          border-radius: 10px;
          padding: 12px;
          margin-top: 10px;
          display: flex;
          gap: 10px;
          align-items: flex-start;
        }
        .calendar-event-line {
          width: 4px;
          min-height: 42px;
          border-radius: 8px;
          flex-shrink: 0;
        }
        .calendar-event-content { flex: 1; min-width: 0; }
        .calendar-event-content strong {
          font-size: 13px;
          display: block;
          overflow-wrap: anywhere;
        }
        .calendar-event-content p {
          font-size: 11px;
          color: #91877f;
          margin: 5px 0 0;
        }
        .calendar-event-actions {
          display: flex;
          gap: 5px;
        }
        .calendar-event-actions button {
          border: 0;
          background: transparent;
          color: #82776f;
          cursor: pointer;
          padding: 4px;
        }
        .calendar-empty {
          text-align: center;
          padding: 25px 10px;
          color: #9a9088;
          font-size: 12px;
        }
        .calendar-stat {
          background: #fcf8f4;
          border-radius: 10px;
          padding: 14px;
          margin-top: 12px;
        }
        .calendar-stat strong {
          font-size: 23px;
          display: block;
          margin-top: 5px;
        }
        .calendar-modal-backdrop {
          position: fixed;
          inset: 0;
          z-index: 1000;
          background: rgba(30, 24, 20, .45);
          display: grid;
          place-items: center;
          padding: 16px;
        }
        .calendar-modal {
          background: white;
          width: 100%;
          max-width: 510px;
          max-height: 90vh;
          overflow-y: auto;
          border-radius: 16px;
          padding: 24px;
        }
        .calendar-modal-heading {
          display: flex;
          justify-content: space-between;
          align-items: center;
          margin-bottom: 20px;
        }
        .calendar-modal-heading h2 { margin: 0; font-size: 20px; }
        .calendar-form {
          display: grid;
          grid-template-columns: 1fr 1fr;
          gap: 14px;
        }
        .calendar-field { display: flex; flex-direction: column; gap: 7px; }
        .calendar-field.full { grid-column: 1 / -1; }
        .calendar-field label {
          font-size: 12px;
          font-weight: 700;
          color: #625951;
        }
        .calendar-field input, .calendar-field select, .calendar-field textarea {
          border: 1px solid #e9e1da;
          border-radius: 8px;
          padding: 11px;
          font: inherit;
          font-size: 13px;
          outline: none;
          width: 100%;
          box-sizing: border-box;
          background: white;
        }
        .calendar-field input:focus, .calendar-field select:focus,
        .calendar-field textarea:focus { border-color: #9f402d; }
        .calendar-field textarea { resize: vertical; min-height: 75px; }
        .calendar-checkbox {
          display: flex;
          gap: 8px;
          align-items: center;
          font-size: 12px;
          color: #625951;
        }
        .calendar-color-options { display: flex; gap: 12px; }
        .calendar-color-options button {
          width: 25px;
          height: 25px;
          border-radius: 50%;
          border: 2px solid white;
          outline: 1px solid #ddd;
          cursor: pointer;
        }
        .calendar-color-options button.active { outline: 2px solid #302b28; }
        .calendar-modal-actions {
          display: flex;
          justify-content: flex-end;
          gap: 9px;
          margin-top: 22px;
        }
        .calendar-secondary {
          border: 1px solid #e9e1da;
          background: white;
          color: #514943;
          border-radius: 8px;
          padding: 11px 16px;
          cursor: pointer;
          font-weight: 700;
        }
        .calendar-error {
          background: #fff0ed;
          color: #a33c2b;
          border: 1px solid #f2d5ce;
          border-radius: 8px;
          padding: 11px 13px;
          margin-bottom: 16px;
          font-size: 12px;
        }
        @media (max-width: 900px) {
          .calendar-layout { grid-template-columns: 1fr; }
        }
        @media (max-width: 600px) {
          .calendar-page { padding: 16px; }
          .calendar-panel { padding: 12px; overflow-x: auto; }
          .calendar-grid, .calendar-weekdays { min-width: 490px; }
          .calendar-day { min-height: 75px; }
          .calendar-form { grid-template-columns: 1fr; }
          .calendar-field.full { grid-column: auto; }
        }
      `}</style>

      <div className="calendar-header">
        <div>
          <h1>Calendar</h1>
          <div className="calendar-muted">
            Plan your schedule and keep track of important events.
          </div>
        </div>

        <button className="calendar-primary" onClick={openAddModal}>
          <Plus size={17} />
          Add Event
        </button>
      </div>

      {error && <div className="calendar-error">{error}</div>}

      <div className="calendar-layout">
        <section className="calendar-panel">
          <div className="calendar-month-heading">
            <h2>{monthLabel}</h2>

            <div className="calendar-nav">
              <button
                className="calendar-icon-button"
                onClick={() => changeMonth(-1)}
                aria-label="Previous month"
              >
                <ChevronLeft size={18} />
              </button>

              <button
                className="calendar-icon-button"
                onClick={() => {
                  const today = new Date()
                  setCurrentDate(today)
                  setSelectedDate(today)
                }}
              >
                Today
              </button>

              <button
                className="calendar-icon-button"
                onClick={() => changeMonth(1)}
                aria-label="Next month"
              >
                <ChevronRight size={18} />
              </button>
            </div>
          </div>

          <div className="calendar-weekdays">
            {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map((day) => (
              <div className="calendar-weekday" key={day}>{day}</div>
            ))}
          </div>

          <div className="calendar-grid">
            {calendarDays.map((day) => {
              const dayKey = getLocalDateKey(day)
              const dayEvents = events.filter(
                (event) =>
                  getLocalDateKey(new Date(event.startDate)) === dayKey
              )

              const isCurrentMonth =
                day.getMonth() === currentDate.getMonth()

              const isToday = dayKey === getLocalDateKey(new Date())
              const isSelected =
                dayKey === getLocalDateKey(selectedDate)

              return (
                <button
                  key={dayKey}
                  className={[
                    'calendar-day',
                    !isCurrentMonth ? 'outside' : '',
                    isToday ? 'today' : '',
                    isSelected ? 'selected' : '',
                  ].join(' ')}
                  onClick={() => setSelectedDate(day)}
                >
                  <span className="calendar-day-number">
                    {day.getDate()}
                  </span>

                  {dayEvents.slice(0, 2).map((event) => (
                    <span
                      key={event._id}
                      className="calendar-event-dot"
                      style={{
                        color: colors[event.color] || colors.terracotta,
                        background: `${colors[event.color] || colors.terracotta}18`,
                      }}
                    >
                      {event.title}
                    </span>
                  ))}

                  {dayEvents.length > 2 && (
                    <span className="calendar-muted">
                      +{dayEvents.length - 2} more
                    </span>
                  )}
                </button>
              )
            })}
          </div>
        </section>

        <aside className="calendar-side-panel">
          <div className="calendar-side-section">
            <div className="calendar-side-heading">
              <div>
                <h3>Selected Date</h3>
                <div className="calendar-muted">
                  {selectedDate.toLocaleDateString('en-IN', {
                    weekday: 'long',
                    day: 'numeric',
                    month: 'long',
                    year: 'numeric',
                  })}
                </div>
              </div>
              <CalendarDays color="#9f402d" size={22} />
            </div>

            {loading ? (
              <div className="calendar-empty">Loading events...</div>
            ) : selectedEvents.length === 0 ? (
              <div className="calendar-empty">
                <CalendarDays size={30} />
                <p>No events on this date.</p>
                <button
                  className="calendar-secondary"
                  onClick={openAddModal}
                >
                  Add an event
                </button>
              </div>
            ) : (
              selectedEvents.map((event) => (
                <div className="calendar-event-card" key={event._id}>
                  <div
                    className="calendar-event-line"
                    style={{
                      background: colors[event.color] || colors.terracotta,
                    }}
                  />

                  <div className="calendar-event-content">
                    <strong>{event.title}</strong>
                    <p>{event.category}</p>
                    <p>
                      {event.allDay
                        ? 'All day'
                        : `${formatTime(event.startDate)}${
                            event.endDate
                              ? ` – ${formatTime(event.endDate)}`
                              : ''
                          }`}
                    </p>
                    {event.description && (
                      <p>{event.description}</p>
                    )}
                  </div>

                  <div className="calendar-event-actions">
                    <button
                      onClick={() => openEditModal(event)}
                      aria-label="Edit event"
                    >
                      <Pencil size={15} />
                    </button>
                    <button
                      onClick={() => handleDelete(event._id)}
                      aria-label="Delete event"
                    >
                      <Trash2 size={15} />
                    </button>
                  </div>
                </div>
              ))
            )}
          </div>

          <div className="calendar-side-section">
            <h3>Quick Overview</h3>

            <div className="calendar-stat">
              <div className="calendar-muted">Total events</div>
              <strong>{events.length}</strong>
            </div>

            <div className="calendar-stat">
              <div className="calendar-muted">Today's events</div>
              <strong>{todayEvents.length}</strong>
            </div>
          </div>

          <div className="calendar-side-section">
            <h3>Upcoming Events</h3>

            {upcomingEvents.length === 0 ? (
              <div className="calendar-empty">No upcoming events.</div>
            ) : (
              upcomingEvents.map((event) => (
                <div className="calendar-event-card" key={event._id}>
                  <div
                    className="calendar-event-line"
                    style={{
                      background: colors[event.color] || colors.terracotta,
                    }}
                  />
                  <div className="calendar-event-content">
                    <strong>{event.title}</strong>
                    <p>{formatDate(event.startDate)}</p>
                    <p>{event.allDay ? 'All day' : formatTime(event.startDate)}</p>
                  </div>
                </div>
              ))
            )}
          </div>
        </aside>
      </div>

      {showModal && (
        <div
          className="calendar-modal-backdrop"
          onMouseDown={(e) => {
            if (e.target === e.currentTarget) closeModal()
          }}
        >
          <div className="calendar-modal">
            <div className="calendar-modal-heading">
              <h2>{editingId ? 'Edit Event' : 'Create Event'}</h2>
              <button
                className="calendar-icon-button"
                onClick={closeModal}
                aria-label="Close"
              >
                <X size={18} />
              </button>
            </div>

            <form className="calendar-form" onSubmit={handleSubmit}>
              <div className="calendar-field full">
                <label>Event Title *</label>
                <input
                  type="text"
                  placeholder="Enter event title"
                  value={form.title}
                  maxLength={100}
                  onChange={(e) =>
                    setForm({ ...form, title: e.target.value })
                  }
                  required
                />
              </div>

              <div className="calendar-field">
                <label>Category</label>
                <select
                  value={form.category}
                  onChange={(e) =>
                    setForm({ ...form, category: e.target.value })
                  }
                >
                  {categories.map((category) => (
                    <option key={category}>{category}</option>
                  ))}
                </select>
              </div>

              <div className="calendar-field">
                <label>Start Date & Time *</label>
                <input
                  type="datetime-local"
                  value={form.startDate}
                  onChange={(e) =>
                    setForm({ ...form, startDate: e.target.value })
                  }
                  required
                />
              </div>

              <div className="calendar-field full">
                <label>End Date & Time</label>
                <input
                  type="datetime-local"
                  value={form.endDate}
                  min={form.startDate || undefined}
                  onChange={(e) =>
                    setForm({ ...form, endDate: e.target.value })
                  }
                />
              </div>

              <div className="calendar-field full">
                <label>Description</label>
                <textarea
                  placeholder="Add event details..."
                  value={form.description}
                  maxLength={500}
                  onChange={(e) =>
                    setForm({ ...form, description: e.target.value })
                  }
                />
              </div>

              <div className="calendar-field full">
                <label>Event Colour</label>
                <div className="calendar-color-options">
                  {Object.entries(colors).map(([name, color]) => (
                    <button
                      type="button"
                      key={name}
                      title={name}
                      className={form.color === name ? 'active' : ''}
                      style={{ background: color }}
                      onClick={() => setForm({ ...form, color: name })}
                    />
                  ))}
                </div>
              </div>

              <div className="calendar-field full">
                <label className="calendar-checkbox">
                  <input
                    type="checkbox"
                    checked={form.allDay}
                    onChange={(e) =>
                      setForm({ ...form, allDay: e.target.checked })
                    }
                  />
                  This is an all-day event
                </label>
              </div>

              <div className="calendar-field full">
                <div className="calendar-modal-actions">
                  <button
                    type="button"
                    className="calendar-secondary"
                    onClick={closeModal}
                  >
                    Cancel
                  </button>

                  <button
                    type="submit"
                    className="calendar-primary"
                    disabled={saving}
                  >
                    {saving
                      ? 'Saving...'
                      : editingId
                        ? 'Save Changes'
                        : 'Create Event'}
                  </button>
                </div>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  )
}

export default Calendar
