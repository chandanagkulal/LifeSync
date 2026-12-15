
import { useCallback, useEffect, useMemo, useState } from 'react'
import {
  CalendarDays,
  ChevronDown,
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

const monthNames = Array.from({ length: 12 }, (_, index) =>
  new Date(2026, index, 1).toLocaleDateString('en-IN', { month: 'long' })
)

const colors = {
  terracotta: 'var(--ls-accent)',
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
  const [pickerView, setPickerView] = useState(null)
  const [yearRangeStart, setYearRangeStart] = useState(
    Math.floor(new Date().getFullYear() / 12) * 12
  )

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

  const upcomingEvents = events
    .filter((event) => new Date(event.startDate) >= new Date())
    .sort((a, b) => new Date(a.startDate) - new Date(b.startDate))
    .slice(0, 4)

  const selectCalendarPeriod = (year, month) => {
    const day = Math.min(
      selectedDate.getDate(),
      new Date(year, month + 1, 0).getDate()
    )
    setCurrentDate(new Date(year, month, 1))
    setSelectedDate(new Date(year, month, day))
    setPickerView(null)
  }

  const openYearPicker = () => {
    setYearRangeStart(Math.floor(currentDate.getFullYear() / 12) * 12)
    setPickerView((view) => view === 'year' ? null : 'year')
  }

  const goToToday = () => {
    const today = new Date()
    setCurrentDate(today)
    setSelectedDate(today)
    setPickerView(null)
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
          padding: 0;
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
          background: var(--ls-accent);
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
        .calendar-primary:hover { background: var(--ls-accent-hover); }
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
          background: var(--ls-accent);
          color: white;
        }
        .calendar-day.selected:not(.today) .calendar-day-number {
          background: #f4e1d9;
          color: var(--ls-accent);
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
        .calendar-field textarea:focus { border-color: var(--ls-accent); }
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
          .calendar-page { padding: 0; }
          .calendar-panel { padding: 12px; overflow-x: auto; }
          .calendar-grid, .calendar-weekdays { min-width: 490px; }
          .calendar-day { min-height: 75px; }
          .calendar-form { grid-template-columns: 1fr; }
          .calendar-field.full { grid-column: auto; }
        }

        .calendar-header { margin-bottom: 30px; }
        .calendar-header h1 { font-size: clamp(28px, 3vw, 36px); letter-spacing: -.055em; }
        .calendar-muted { line-height: 1.6; }
        .calendar-primary {
          border-radius: 11px;
          padding: 12px 18px;
          box-shadow: 0 6px 16px color-mix(in srgb, var(--ls-accent) 22%, transparent);
          transition: transform .18s ease, box-shadow .18s ease;
        }
        .calendar-primary:hover { transform: translateY(-2px); box-shadow: 0 9px 20px color-mix(in srgb, var(--ls-accent) 28%, transparent); }
        .calendar-layout { gap: 18px; }
        .calendar-panel, .calendar-side-panel {
          border-color: var(--ls-border);
          border-radius: 17px;
          background: var(--ls-card);
          box-shadow: 0 8px 26px rgba(64, 43, 31, .055);
        }
        .calendar-month-heading { margin-bottom: 18px; }
        .calendar-month-heading h2 { font-size: 21px; letter-spacing: -.04em; }
        .calendar-date-selectors { display: flex; align-items: baseline; gap: 7px; }
        .calendar-date-selector {
          display: inline-flex;
          align-items: center;
          gap: 5px;
          border: 0;
          border-radius: 8px;
          padding: 5px 7px;
          background: transparent;
          color: var(--ls-text);
          font: inherit;
          font-size: 22px;
          font-weight: 800;
          letter-spacing: -.04em;
          cursor: pointer;
          transition: background .16s ease, color .16s ease;
        }
        .calendar-date-selector svg { flex: 0 0 auto; color: var(--ls-muted); transition: transform .16s ease; }
        .calendar-date-selector[aria-expanded="true"] svg { transform: rotate(180deg); }
        .calendar-date-selector:hover, .calendar-date-selector[aria-expanded="true"] { background: var(--ls-accent-soft); color: var(--ls-accent); }
        .calendar-date-selector.year { font-size: 20px; }
        .calendar-picker-panel {
          position: absolute;
          z-index: 30;
          top: 76px;
          left: 24px;
          width: min(340px, calc(100% - 48px));
          padding: 15px;
          border: 1px solid var(--ls-border);
          border-radius: 14px;
          background: var(--ls-card);
          box-shadow: 0 18px 42px rgba(40, 29, 22, .18);
          animation: calendar-picker-in .16s ease-out;
        }
        @keyframes calendar-picker-in { from { opacity: 0; transform: translateY(-4px); } to { opacity: 1; transform: translateY(0); } }
        .calendar-picker-heading { display: flex; align-items: center; justify-content: space-between; gap: 10px; margin-bottom: 12px; color: var(--ls-muted); font-size: 11px; font-weight: 800; }
        .calendar-picker-heading button {
          display: grid; width: 30px; height: 30px; place-items: center;
          border: 1px solid var(--ls-border); border-radius: 8px;
          background: var(--ls-card); color: var(--ls-text); cursor: pointer;
        }
        .calendar-picker-grid { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 8px; }
        .calendar-picker-option {
          min-height: 39px; border: 1px solid transparent; border-radius: 9px;
          background: var(--ls-card); color: var(--ls-text); font: inherit;
          font-size: 11px; font-weight: 700; cursor: pointer; transition: .15s ease;
        }
        .calendar-picker-option:hover { border-color: var(--ls-accent-border); color: var(--ls-accent); transform: translateY(-1px); }
        .calendar-picker-option.active { border-color: var(--ls-accent); background: var(--ls-accent); color: #fff; }
        .calendar-nav { gap: 8px; }
        .calendar-today-button { width: auto; min-width: 64px; padding: 0 12px; font-size: 12px; font-weight: 800; }
        .calendar-icon-button {
          width: 38px;
          height: 38px;
          border-color: var(--ls-border);
          border-radius: 10px;
          background: var(--ls-card);
          color: var(--ls-text);
          transition: .18s ease;
        }
        .calendar-icon-button:hover { border-color: var(--ls-accent-border); background: var(--ls-accent-soft); color: var(--ls-accent); }
        .calendar-weekday { padding: 12px 0; color: var(--ls-muted); font-size: 10px; letter-spacing: .08em; text-transform: uppercase; }
        .calendar-day {
          min-height: 96px;
          padding: 9px 7px;
          border-color: var(--ls-border);
          background: var(--ls-card);
          transition: background .15s ease, box-shadow .15s ease;
        }
        .calendar-day:hover { background: var(--ls-soft); box-shadow: inset 0 0 0 1px var(--ls-accent-border); }
        .calendar-day.outside { background: var(--ls-soft); color: color-mix(in srgb, var(--ls-muted) 58%, var(--ls-card)); }
        .calendar-day.selected { background: var(--ls-accent-soft); }
        .calendar-day-number { width: 29px; height: 29px; font-size: 12px; }
        .calendar-day.today .calendar-day-number { box-shadow: 0 3px 9px color-mix(in srgb, var(--ls-accent) 28%, transparent); }
        .calendar-day.selected:not(.today) .calendar-day-number { background: var(--ls-card); color: var(--ls-accent); }
        .calendar-event-dot { border-radius: 6px; padding: 4px 6px; line-height: 1.3; }
        .calendar-side-panel h3 { font-size: 17px; letter-spacing: -.025em; }
        .calendar-side-section { margin-bottom: 22px; }
        .calendar-side-heading { padding-bottom: 12px; border-bottom: 1px solid var(--ls-border); }
        .calendar-event-card {
          border-color: var(--ls-border);
          border-radius: 12px;
          background: var(--ls-soft);
          padding: 13px;
          transition: transform .16s ease, border-color .16s ease;
        }
        .calendar-event-card:hover { transform: translateY(-1px); border-color: var(--ls-accent-border); }
        .calendar-event-content strong { color: var(--ls-text); font-size: 12px; }
        .calendar-event-content p { color: var(--ls-muted); line-height: 1.5; }
        .calendar-stat { border: 1px solid var(--ls-border); background: var(--ls-soft); border-radius: 12px; padding: 15px; }
        .calendar-stat strong { color: var(--ls-accent); font-size: 25px; }
        .calendar-modal { border: 1px solid var(--ls-border); box-shadow: 0 24px 70px rgba(25, 20, 17, .2); }
        .calendar-field input, .calendar-field select, .calendar-field textarea { border-color: var(--ls-border); border-radius: 10px; }
        .calendar-secondary { border-color: var(--ls-border); border-radius: 10px; }

        html[data-theme="dark"] .calendar-page { background: var(--ls-page); color: var(--ls-text); }
        html[data-theme="dark"] .calendar-panel, html[data-theme="dark"] .calendar-side-panel,
        html[data-theme="dark"] .calendar-modal, html[data-theme="dark"] .calendar-event-card,
        html[data-theme="dark"] .calendar-day, html[data-theme="dark"] .calendar-icon-button,
        html[data-theme="dark"] .calendar-stat { background: var(--ls-card); border-color: var(--ls-border); color: var(--ls-text); }
        html[data-theme="dark"] .calendar-day.outside { background: var(--ls-soft); }
        html[data-theme="dark"] .calendar-day.selected { background: color-mix(in srgb, var(--ls-accent) 22%, var(--ls-card)); }
        html[data-theme="dark"] .calendar-day.selected:not(.today) .calendar-day-number { background: var(--ls-accent); color: #fff; }
        html[data-theme="dark"] .calendar-modal h2, html[data-theme="dark"] .calendar-side-panel h3,
        html[data-theme="dark"] .calendar-event-content strong { color: var(--ls-text); }
        html[data-theme="dark"] .calendar-muted, html[data-theme="dark"] .calendar-event-content p { color: var(--ls-muted); }

        .calendar-header h1 { margin-bottom: 9px; }
        .calendar-layout { grid-template-columns: minmax(0, 1.65fr) minmax(285px, .8fr); align-items: stretch; gap: 20px; }
        .calendar-panel, .calendar-side-panel { padding: 24px; }
        .calendar-panel { position: relative; overflow: visible; }
        .calendar-month-heading { min-height: 48px; margin-bottom: 19px; }
        .calendar-month-heading h2 { font-size: 23px; }
        .calendar-nav .calendar-icon-button:nth-child(2) { width: auto; min-width: 62px; padding: 0 12px; font-size: 12px; font-weight: 800; }
        .calendar-weekdays { gap: 7px; margin-bottom: 7px; }
        .calendar-weekday { padding: 9px 0; border-radius: 8px; background: var(--ls-soft); }
        .calendar-grid { gap: 7px; }
        .calendar-day {
          position: relative;
          min-height: 104px;
          padding: 9px;
          appearance: none;
          border: 1px solid var(--ls-border);
          border-radius: 11px;
          font: inherit;
          color: var(--ls-text);
          text-align: left;
        }
        .calendar-day:nth-child(7n) { border-right: 1px solid var(--ls-border); }
        .calendar-day:hover { border-color: var(--ls-accent-border); box-shadow: 0 4px 12px rgba(64,43,31,.07); }
        .calendar-day.outside { opacity: .62; }
        .calendar-day.selected { border-color: var(--ls-accent); box-shadow: 0 0 0 2px color-mix(in srgb, var(--ls-accent) 13%, transparent); }
        .calendar-day-number {
          width: 30px;
          height: 30px;
          margin: 0 0 8px auto;
          border-radius: 9px;
          color: var(--ls-text);
          transition: background .15s ease, color .15s ease, transform .15s ease;
        }
        .calendar-day:hover .calendar-day-number { background: var(--ls-accent-soft); color: var(--ls-accent); transform: scale(1.04); }
        .calendar-day.today .calendar-day-number {
          background: linear-gradient(145deg, var(--ls-accent), color-mix(in srgb, var(--ls-accent) 78%, #e58b68));
          color: #fff;
          box-shadow: 0 4px 10px color-mix(in srgb, var(--ls-accent) 27%, transparent);
        }
        .calendar-day.today:hover .calendar-day-number { color: #fff; }
        .calendar-day.selected:not(.today) .calendar-day-number { background: var(--ls-accent); color: #fff; box-shadow: 0 3px 8px color-mix(in srgb, var(--ls-accent) 20%, transparent); }
        .calendar-day.outside .calendar-day-number { color: var(--ls-muted); }
        .calendar-event-dot { border-radius: 7px; padding: 5px 7px; font-size: 9px; }
        .calendar-side-panel { display: flex; flex-direction: column; }
        .calendar-side-heading { align-items: flex-start; }
        .calendar-side-heading .calendar-muted { margin-top: 7px; }
        .calendar-side-panel > .calendar-side-section:nth-child(2) { padding-top: 3px; }
        .calendar-side-panel > .calendar-side-section:nth-child(2) h3,
        .calendar-side-panel > .calendar-side-section:nth-child(3) h3 { margin-bottom: 12px; }
        .calendar-stat {
          position: relative;
          overflow: hidden;
          border-color: var(--ls-border);
          background: linear-gradient(135deg, var(--ls-soft), var(--ls-card));
          border-radius: 13px;
          padding: 15px 16px;
        }
        .calendar-stat strong { font-size: 27px; letter-spacing: -.04em; }
        .calendar-empty { border: 1px dashed var(--ls-border); border-radius: 12px; background: var(--ls-soft); line-height: 1.6; }
        .calendar-event-card { box-shadow: 0 3px 12px rgba(64,43,31,.035); }
        .calendar-modal { border-radius: 20px; }
        @media (max-width: 600px) {
          .calendar-panel, .calendar-side-panel { padding: 16px; }
          .calendar-grid, .calendar-weekdays { min-width: 560px; }
          .calendar-day { min-height: 88px; padding: 7px; border-radius: 9px; }
        }
        html[data-theme="dark"] .calendar-weekday { background: var(--ls-soft); }
        html[data-theme="dark"] .calendar-day.selected { border-color: var(--ls-accent); }
        html[data-theme="dark"] .calendar-stat { background: linear-gradient(135deg, var(--ls-soft), var(--ls-card)); }
        html[data-theme="dark"] .calendar-date-selector { color: var(--ls-text); }
        html[data-theme="dark"] .calendar-picker-panel { background: var(--ls-card); }
        html[data-theme="dark"] .calendar-picker-option { background: var(--ls-card); color: var(--ls-text); }
        html[data-theme="dark"] .calendar-picker-option.active { background: var(--ls-accent); color: #fff; }
        @media (max-width: 1250px) {
          .calendar-layout { grid-template-columns: minmax(0, 1fr); }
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
            <div className="calendar-date-selectors">
              <button
                type="button"
                className="calendar-date-selector"
                aria-expanded={pickerView === 'month'}
                aria-haspopup="dialog"
                onClick={() => setPickerView((view) => view === 'month' ? null : 'month')}
              >
                {monthNames[currentDate.getMonth()]}
                <ChevronDown size={14} aria-hidden="true" />
              </button>
              <button
                type="button"
                className="calendar-date-selector year"
                aria-expanded={pickerView === 'year'}
                aria-haspopup="dialog"
                onClick={openYearPicker}
              >
                {currentDate.getFullYear()}
                <ChevronDown size={14} aria-hidden="true" />
              </button>
            </div>

            <div className="calendar-nav">
              <button
                className="calendar-icon-button calendar-today-button"
                onClick={goToToday}
              >
                Today
              </button>
            </div>
          </div>

          {pickerView && (
            <div className="calendar-picker-panel">
              {pickerView === 'month' ? (
                <>
                  <div className="calendar-picker-heading">Choose a month</div>
                  <div className="calendar-picker-grid">
                    {monthNames.map((month, index) => (
                      <button
                        key={month}
                        type="button"
                        className={`calendar-picker-option ${index === currentDate.getMonth() ? 'active' : ''}`}
                        onClick={() => selectCalendarPeriod(currentDate.getFullYear(), index)}
                      >
                        {month.slice(0, 3)}
                      </button>
                    ))}
                  </div>
                </>
              ) : (
                <>
                  <div className="calendar-picker-heading">
                    <button type="button" aria-label="Previous years" onClick={() => setYearRangeStart((start) => start - 12)}><ChevronLeft size={16} /></button>
                    <span>{yearRangeStart} – {yearRangeStart + 11}</span>
                    <button type="button" aria-label="Next years" onClick={() => setYearRangeStart((start) => start + 12)}><ChevronRight size={16} /></button>
                  </div>
                  <div className="calendar-picker-grid">
                    {Array.from({ length: 12 }, (_, index) => yearRangeStart + index).map((year) => (
                      <button
                        key={year}
                        type="button"
                        className={`calendar-picker-option ${year === currentDate.getFullYear() ? 'active' : ''}`}
                        onClick={() => selectCalendarPeriod(year, currentDate.getMonth())}
                      >
                        {year}
                      </button>
                    ))}
                  </div>
                </>
              )}
            </div>
          )}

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
                  onClick={() => {
                    setSelectedDate(day)
                    setPickerView(null)
                  }}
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
              <CalendarDays color="var(--ls-accent)" size={22} />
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
              <div className="calendar-muted">Events on selected date</div>
              <strong>{selectedEvents.length}</strong>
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
