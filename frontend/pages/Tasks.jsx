
import { useState, useEffect, useMemo, useCallback } from 'react'
import {
  Plus,
  Pencil,
  Trash2,
  X,
  Search,
  CalendarDays,
  ClipboardList,
  CheckCircle2,
  Clock3,
  AlertCircle,
  Flag,
  RefreshCw,
  LayoutGrid,
  Table2,
  ListTodo,
  RotateCcw,
} from 'lucide-react'

import { API_URL as SERVER_URL } from '../services/api'

const API_URL = SERVER_URL.endsWith('/api')
  ? `${SERVER_URL}/tasks`
  : `${SERVER_URL}/api/tasks`

const initialForm = {
  title: '',
  category: 'Personal',
  dueDate: '',
  priority: 'Medium',
  status: 'Pending',
}

const formatDate = (date) => {
  if (!date) return 'No due date'

  const parsed = new Date(date)

  if (Number.isNaN(parsed.getTime())) return 'No due date'

  return parsed.toLocaleDateString('en-IN', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  })
}

const getPriorityClass = (priority) =>
  (priority || 'Medium').toLowerCase()

export default function Tasks() {
  const [tasks, setTasks] = useState([])
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')

  const [viewMode, setViewMode] = useState('cards')
  const [cardsPerRow] = useState(() => {
    const savedCount = Number(localStorage.getItem('lifesyncTasksPerRow'))
    return Number.isInteger(savedCount) && savedCount >= 1 && savedCount <= 4
      ? savedCount
      : 2
  })
  const [search, setSearch] = useState('')
  const [priorityFilter, setPriorityFilter] = useState('All')
  const [statusFilter, setStatusFilter] = useState('All')

  const [showModal, setShowModal] = useState(false)
  const [editingTask, setEditingTask] = useState(null)
  const [form, setForm] = useState(initialForm)

  const token = localStorage.getItem('lifesyncToken')

  const taskRequest = useCallback(async (url, options = {}) => {
    const response = await fetch(url, {
      ...options,
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
        ...options.headers,
      },
    })

    const data = await response.json().catch(() => ({}))

    if (!response.ok) {
      throw new Error(data.message || 'Something went wrong.')
    }

    return data
  }, [token])

  const fetchTasks = useCallback(async () => {
    try {
      setError('')
      const data = await taskRequest(API_URL)

      const taskList = Array.isArray(data)
        ? data
        : data.tasks || data.data || []

      setTasks(taskList)
    } catch (err) {
      setError(err.message || 'Unable to load tasks.')
    } finally {
      setLoading(false)
    }
  }, [taskRequest])

  useEffect(() => {
    fetchTasks()
  }, [fetchTasks])

  const filteredTasks = useMemo(() => {
    return tasks.filter((task) => {
      const searchText = search.toLowerCase()

      const matchesSearch =
        (task.title || '').toLowerCase().includes(searchText) ||
        (task.category || '').toLowerCase().includes(searchText)

      const matchesPriority =
        priorityFilter === 'All' ||
        task.priority === priorityFilter

      const matchesStatus =
        statusFilter === 'All' ||
        task.status === statusFilter

      return matchesSearch && matchesPriority && matchesStatus
    })
  }, [tasks, search, priorityFilter, statusFilter])

  const completedCount = tasks.filter(
    (task) => task.status === 'Completed'
  ).length

  const pendingCount = tasks.filter(
    (task) => task.status === 'Pending'
  ).length

  const inProgressCount = tasks.filter(
    (task) => task.status === 'In Progress'
  ).length

  const completionRate = tasks.length
    ? Math.round((completedCount / tasks.length) * 100)
    : 0

  const openAddModal = () => {
    setEditingTask(null)
    setForm(initialForm)
    setError('')
    setShowModal(true)
  }

  const openEditModal = (task) => {
    setEditingTask(task)

    setForm({
      title: task.title || '',
      category: task.category || 'Personal',
      dueDate: task.dueDate
        ? new Date(task.dueDate).toISOString().split('T')[0]
        : '',
      priority: task.priority || 'Medium',
      status: task.status || 'Pending',
    })

    setError('')
    setShowModal(true)
  }

  const closeModal = () => {
    setShowModal(false)
    setEditingTask(null)
    setForm(initialForm)
  }

  const handleFormChange = (e) => {
    const { name, value } = e.target

    setForm((previous) => ({
      ...previous,
      [name]: value,
    }))
  }

  const handleSubmit = async (e) => {
    e.preventDefault()

    if (!form.title.trim()) {
      setError('Please enter a task title.')
      return
    }

    try {
      setSaving(true)
      setError('')

      const payload = {
        ...form,
        title: form.title.trim(),
      }

      if (editingTask) {
        await taskRequest(`${API_URL}/${editingTask._id}`, {
          method: 'PUT',
          body: JSON.stringify(payload),
        })
      } else {
        await taskRequest(API_URL, {
          method: 'POST',
          body: JSON.stringify(payload),
        })
      }

      closeModal()
      await fetchTasks()
    } catch (err) {
      setError(err.message || 'Unable to save task.')
    } finally {
      setSaving(false)
    }
  }

  const handleDelete = async (id) => {
    if (!window.confirm('Are you sure you want to delete this task?')) {
      return
    }

    try {
      setError('')

      await taskRequest(`${API_URL}/${id}`, {
        method: 'DELETE',
      })

      await fetchTasks()
    } catch (err) {
      setError(err.message || 'Unable to delete task.')
    }
  }

  const handleStatusChange = async (task, status) => {
    try {
      setError('')

      await taskRequest(`${API_URL}/${task._id}`, {
        method: 'PUT',
        body: JSON.stringify({
          title: task.title,
          category: task.category,
          dueDate: task.dueDate || '',
          priority: task.priority,
          status,
        }),
      })

      await fetchTasks()
    } catch (err) {
      setError(err.message || 'Unable to update task status.')
    }
  }

  const resetFilters = () => {
    setSearch('')
    setPriorityFilter('All')
    setStatusFilter('All')
  }

  return (
    <div className="tasks-page">

      <style>{`

        .tasks-page {
          width: 100%;
          color: #302b28;
          font-family: 'Manrope', sans-serif;
        }

        .tasks-page * {
          box-sizing: border-box;
        }

        /* HEADER */

        .tasks-header {
          display: flex;
          justify-content: space-between;
          align-items: center;
          gap: 20px;
          margin-bottom: 28px;
        }

        .tasks-header h1 {
          font-size: 27px;
          font-weight: 800;
          letter-spacing: -1px;
          margin: 0 0 7px;
        }

        .tasks-header p {
          color: #92877f;
          font-size: 12px;
          margin: 0;
        }

        .tasks-add-btn {
          display: flex;
          align-items: center;
          justify-content: center;
          gap: 9px;
          border: none;
          background: var(--ls-accent);
          color: white;
          border-radius: 10px;
          padding: 13px 19px;
          font-size: 12px;
          font-weight: 800;
          cursor: pointer;
          transition: .2s;
          white-space: nowrap;
        }

        .tasks-add-btn:hover {
          background: var(--ls-accent-hover);
          transform: translateY(-2px);
          box-shadow: 0 6px 15px rgba(159, 64, 45, .18);
        }

        /* SUMMARY CARDS */

        .tasks-summary {
          display: grid;
          grid-template-columns: repeat(4, minmax(0, 1fr));
          gap: 18px;
          margin-bottom: 24px;
        }

        .tasks-stat {
          background: #fff;
          border: 1px solid #eee7df;
          border-radius: 15px;
          padding: 21px;
          transition: .2s;
        }

        .tasks-stat:hover {
          transform: translateY(-3px);
          box-shadow: 0 8px 20px rgba(65, 43, 30, .06);
        }

        .tasks-stat-top {
          display: flex;
          align-items: center;
          justify-content: space-between;
          margin-bottom: 17px;
        }

        .tasks-stat-icon {
          width: 40px;
          height: 40px;
          display: grid;
          place-items: center;
          border-radius: 11px;
          background: #f8eee9;
          color: var(--ls-accent);
        }

        .tasks-stat:nth-child(2) .tasks-stat-icon {
          background: #eaf5ed;
          color: #3b9560;
        }

        .tasks-stat:nth-child(3) .tasks-stat-icon {
          background: #fff4e4;
          color: #c58b32;
        }

        .tasks-stat:nth-child(4) .tasks-stat-icon {
          background: #f0edfa;
          color: #7864b5;
        }

        .tasks-stat-label {
          color: #968b83;
          font-size: 11px;
          font-weight: 700;
        }

        .tasks-stat-value {
          font-size: 28px;
          font-weight: 800;
          letter-spacing: -1px;
          margin: 0;
        }

        .tasks-stat-description {
          color: #a59a92;
          font-size: 10px;
          margin-top: 6px;
        }

        /* PROGRESS */

        .tasks-progress-card {
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 20px;
          background: #fff;
          border: 1px solid #eee7df;
          border-radius: 15px;
          padding: 20px 23px;
          margin-bottom: 25px;
        }

        .tasks-progress-info h3 {
          font-size: 13px;
          margin: 0 0 6px;
          font-weight: 800;
        }

        .tasks-progress-info p {
          font-size: 11px;
          color: #988d85;
          margin: 0;
        }

        .tasks-progress-track {
          width: 42%;
          max-width: 350px;
          height: 9px;
          background: #f0eae5;
          border-radius: 20px;
          overflow: hidden;
        }

        .tasks-progress-fill {
          height: 100%;
          background: linear-gradient(90deg, var(--ls-accent), #c47a62);
          border-radius: 20px;
          transition: width .3s;
        }

        .tasks-progress-percent {
          font-size: 16px;
          font-weight: 800;
          color: var(--ls-accent);
          min-width: 40px;
          text-align: right;
        }

        /* TOOLBAR */

        .tasks-toolbar {
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 16px;
          flex-wrap: wrap;
          margin-bottom: 20px;
        }

        .tasks-filter-group {
          display: flex;
          align-items: center;
          gap: 10px;
          flex: 1;
          flex-wrap: wrap;
        }

        .tasks-search {
          display: flex;
          align-items: center;
          gap: 9px;
          background: #fff;
          border: 1px solid #eee7df;
          border-radius: 9px;
          padding: 0 13px;
          height: 42px;
          min-width: 190px;
          flex: 1;
          max-width: 290px;
          color: #9a8f87;
        }

        .tasks-search input {
          width: 100%;
          border: none;
          outline: none;
          background: transparent;
          font: inherit;
          font-size: 11px;
          color: #302b28;
        }

        .tasks-filter-select {
          height: 42px;
          border: 1px solid #eee7df;
          background: #fff;
          border-radius: 9px;
          padding: 0 12px;
          font: inherit;
          font-size: 11px;
          color: #655a53;
          outline: none;
          cursor: pointer;
        }

        .tasks-reset-btn {
          display: flex;
          align-items: center;
          gap: 6px;
          border: none;
          background: transparent;
          color: var(--ls-accent);
          font: inherit;
          font-size: 11px;
          font-weight: 800;
          cursor: pointer;
          padding: 9px;
        }

        .tasks-view-toggle {
          display: flex;
          align-items: center;
          background: #f1ece7;
          border-radius: 10px;
          padding: 4px;
          gap: 4px;
        }

        .tasks-view-btn {
          display: flex;
          align-items: center;
          justify-content: center;
          gap: 7px;
          border: none;
          background: transparent;
          color: #8e837b;
          border-radius: 8px;
          padding: 11px 16px;
          font: inherit;
          font-size: 11px;
          font-weight: 800;
          cursor: pointer;
          transition: .2s;
        }

        .tasks-view-btn.active {
          background: #fff;
          color: var(--ls-accent);
          box-shadow: 0 2px 6px rgba(40, 25, 15, .08);
        }

        /* CONTENT */

        .tasks-content {
          background: #fff;
          border: 1px solid #eee7df;
          border-radius: 16px;
          padding: 25px;
          min-height: 250px;
        }

        .tasks-content-heading {
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 12px;
          margin-bottom: 23px;
        }

        .tasks-content-heading h2 {
          font-size: 16px;
          font-weight: 800;
          margin: 0;
        }

        .tasks-content-heading span {
          color: #a0958d;
          font-size: 11px;
        }

        /* CARD VIEW */

        .tasks-card-grid {
          display: grid;
          grid-template-columns: repeat(2, minmax(0, 1fr));
          gap: 22px;
        }

        .task-card {
          position: relative;
          border: 1px solid #eee4dc;
          border-radius: 16px;
          padding: 24px;
          min-height: 215px;
          background: linear-gradient(145deg, #ffffff, #fdfaf7);
          box-shadow: 0 3px 12px rgba(65, 43, 30, .035);
          transition: .25s ease;
        }

        .task-card:hover {
          transform: translateY(-4px);
          border-color: #d9b5a8;
          box-shadow: 0 12px 28px rgba(90, 48, 32, .09);
        }

        .task-card-top {
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 10px;
          margin-bottom: 20px;
        }

        .task-category {
          font-size: 10px;
          font-weight: 800;
          color: var(--ls-accent);
          background: #f8eee9;
          border-radius: 6px;
          padding: 7px 11px;
        }

        .task-card-actions {
          display: flex;
          align-items: center;
          gap: 6px;
        }

        .task-icon-btn {
          display: grid;
          place-items: center;
          width: 33px;
          height: 33px;
          border: none;
          background: #f8f5f2;
          color: #8f837a;
          border-radius: 8px;
          cursor: pointer;
          transition: .2s;
        }

        .task-icon-btn:hover {
          background: #f5e9e3;
          color: var(--ls-accent);
        }

        .task-icon-btn.delete:hover {
          background: #fff0ef;
          color: #d34d45;
        }

        .task-card h3 {
          font-size: 16px;
          line-height: 1.55;
          font-weight: 800;
          margin: 0 0 20px;
          overflow-wrap: anywhere;
          color: #302b28;
        }

        .task-card-meta {
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 10px;
          margin-bottom: 20px;
        }

        .task-due-date {
          display: flex;
          align-items: center;
          gap: 7px;
          color: #988d85;
          font-size: 11px;
        }

        .task-priority {
          display: inline-flex;
          align-items: center;
          gap: 5px;
          font-size: 10px;
          font-weight: 800;
          border-radius: 6px;
          padding: 7px 10px;
          white-space: nowrap;
        }

        .task-priority.high {
          background: #fff0ed;
          color: #d45a4e;
        }

        .task-priority.medium {
          background: #fff5e5;
          color: #bc842c;
        }

        .task-priority.low {
          background: #eaf5ed;
          color: #43885a;
        }

        .task-card-footer {
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 10px;
          border-top: 1px solid #f1ece8;
          padding-top: 16px;
        }

        .task-card-footer label {
          font-size: 11px;
          color: #988d85;
          font-weight: 700;
        }

        .task-status-select {
          max-width: 135px;
          border: 1px solid #eee7df;
          border-radius: 7px;
          background: #fff;
          padding: 9px 10px;
          font: inherit;
          font-size: 10px;
          font-weight: 800;
          color: #665b53;
          outline: none;
          cursor: pointer;
        }

        /* TABLE VIEW */

        .tasks-table-wrap {
          width: 100%;
          overflow-x: auto;
          border: 1px solid #eee7df;
          border-radius: 12px;
        }

        .tasks-table {
          width: 100%;
          min-width: 760px;
          border-collapse: separate;
          border-spacing: 0;
        }

        .tasks-table th {
          text-align: left;
          padding: 18px 19px;
          background: #f8f3ef;
          color: #93877f;
          font-size: 10px;
          font-weight: 800;
          text-transform: uppercase;
          letter-spacing: .5px;
          white-space: nowrap;
        }

        .tasks-table th:first-child {
          border-radius: 10px 0 0 0;
        }

        .tasks-table th:last-child {
          border-radius: 0 10px 0 0;
        }

        .tasks-table td {
          padding: 21px 19px;
          border-bottom: 1px solid #f0eae5;
          font-size: 11px;
          color: #625850;
          vertical-align: middle;
        }

        .tasks-table tbody tr {
          transition: background .2s ease;
        }

        .tasks-table tbody tr:hover {
          background: #fdf9f6;
        }

        .tasks-table tbody tr:last-child td {
          border-bottom: none;
        }

        .tasks-table-title {
          color: #302b28;
          font-size: 12px;
          font-weight: 800;
          line-height: 1.5;
          max-width: 250px;
        }

        .tasks-table .task-priority {
          padding: 7px 10px;
          font-size: 10px;
        }

        .tasks-table .task-status-select {
          min-width: 125px;
          padding: 9px 10px;
          font-size: 10px;
        }

        .task-table-actions {
          display: flex;
          align-items: center;
          gap: 6px;
        }

        /* EMPTY AND LOADING */

        .tasks-empty {
          text-align: center;
          padding: 55px 15px;
          color: #9b9088;
        }

        .tasks-empty-icon {
          width: 52px;
          height: 52px;
          display: grid;
          place-items: center;
          margin: 0 auto 14px;
          border-radius: 14px;
          background: #f8eee9;
          color: var(--ls-accent);
        }

        .tasks-empty h3 {
          color: #403832;
          font-size: 14px;
          margin: 0 0 7px;
        }

        .tasks-empty p {
          font-size: 11px;
          margin: 0;
        }

        .tasks-error {
          display: flex;
          align-items: center;
          gap: 9px;
          background: #fff0ef;
          border: 1px solid #f3d1cd;
          color: #b84a40;
          border-radius: 9px;
          padding: 12px 14px;
          font-size: 11px;
          margin-bottom: 16px;
        }

        .tasks-loading {
          display: flex;
          align-items: center;
          justify-content: center;
          gap: 10px;
          min-height: 200px;
          color: #968b83;
          font-size: 12px;
        }

        /* MODAL */

        .tasks-modal-bg {
          position: fixed;
          inset: 0;
          z-index: 1000;
          display: flex;
          align-items: center;
          justify-content: center;
          padding: 18px;
          background: rgba(35, 27, 23, .48);
          backdrop-filter: blur(4px);
        }

        .tasks-modal {
          width: 100%;
          max-width: 510px;
          max-height: 90vh;
          overflow-y: auto;
          background: #fff;
          border-radius: 17px;
          padding: 27px;
          box-shadow: 0 18px 60px rgba(0, 0, 0, .15);
        }

        .tasks-modal-header {
          display: flex;
          justify-content: space-between;
          align-items: center;
          margin-bottom: 23px;
        }

        .tasks-modal-header h2 {
          font-size: 18px;
          font-weight: 800;
          margin: 0 0 5px;
        }

        .tasks-modal-header p {
          color: #988d85;
          font-size: 11px;
          margin: 0;
        }

        .tasks-modal-close {
          display: grid;
          place-items: center;
          width: 34px;
          height: 34px;
          border: none;
          background: #f7f3ef;
          border-radius: 9px;
          color: #756960;
          cursor: pointer;
        }

        .tasks-form-grid {
          display: grid;
          grid-template-columns: 1fr 1fr;
          gap: 16px;
        }

        .tasks-field {
          display: flex;
          flex-direction: column;
          gap: 8px;
        }

        .tasks-field.full {
          grid-column: 1 / -1;
        }

        .tasks-field label {
          color: #645950;
          font-size: 11px;
          font-weight: 800;
        }

        .tasks-field input,
        .tasks-field select {
          width: 100%;
          height: 42px;
          border: 1px solid #eae2db;
          border-radius: 9px;
          background: #fff;
          padding: 0 12px;
          color: #3d342e;
          font: inherit;
          font-size: 11px;
          outline: none;
        }

        .tasks-field input:focus,
        .tasks-field select:focus {
          border-color: #b56a57;
          box-shadow: 0 0 0 3px rgba(159, 64, 45, .08);
        }

        .tasks-modal-footer {
          display: flex;
          justify-content: flex-end;
          gap: 10px;
          margin-top: 24px;
        }

        .tasks-cancel-btn,
        .tasks-save-btn {
          border: none;
          border-radius: 9px;
          padding: 12px 18px;
          font: inherit;
          font-size: 11px;
          font-weight: 800;
          cursor: pointer;
        }

        .tasks-cancel-btn {
          background: #f5f1ed;
          color: #71665e;
        }

        .tasks-save-btn {
          background: var(--ls-accent);
          color: white;
        }

        .tasks-save-btn:hover {
          background: var(--ls-accent-hover);
        }

        .tasks-save-btn:disabled {
          opacity: .6;
          cursor: not-allowed;
        }

        /* RESPONSIVE */

        @media (max-width: 1050px) {
          .tasks-card-grid {
            grid-template-columns: repeat(2, minmax(0, 1fr));
          }

          .tasks-summary {
            gap: 12px;
          }
        }

        @media (max-width: 700px) {
          .tasks-summary {
            grid-template-columns: repeat(2, minmax(0, 1fr));
          }

          .tasks-header {
            align-items: flex-start;
          }

          .tasks-toolbar {
            align-items: stretch;
          }

          .tasks-filter-group {
            flex-basis: 100%;
          }

          .tasks-view-toggle {
            width: fit-content;
          }

          .tasks-content {
            padding: 17px;
          }
        }

        @media (max-width: 520px) {
          .tasks-card-grid {
            grid-template-columns: 1fr;
          }

          .tasks-header {
            flex-direction: column;
          }

          .tasks-add-btn {
            width: 100%;
          }

          .tasks-search {
            max-width: none;
            flex-basis: 100%;
          }

          .tasks-progress-card {
            flex-wrap: wrap;
          }

          .tasks-progress-track {
            flex: 1;
          }

          .tasks-form-grid {
            grid-template-columns: 1fr;
          }

          .tasks-field.full {
            grid-column: auto;
          }

          .tasks-content {
            padding: 13px;
          }

          .task-card {
            padding: 20px;
          }
        }

        .tasks-page { color: var(--ls-text); }
        .tasks-header { margin-bottom: 30px; }
        .tasks-header h1 { font-size: clamp(28px, 3vw, 36px); letter-spacing: -.055em; }
        .tasks-header p { color: var(--ls-muted); font-size: 13px; line-height: 1.6; }
        .tasks-add-btn {
          border-radius: 11px;
          padding: 13px 18px;
          box-shadow: 0 6px 16px color-mix(in srgb, var(--ls-accent) 22%, transparent);
        }
        .tasks-summary { gap: 15px; margin-bottom: 18px; }
        .tasks-stat {
          position: relative;
          overflow: hidden;
          border-color: var(--ls-border);
          border-radius: 16px;
          background: var(--ls-card);
          box-shadow: 0 6px 20px rgba(64, 43, 31, .045);
        }
        .tasks-stat::after {
          position: absolute;
          right: -18px;
          bottom: -30px;
          width: 82px;
          height: 82px;
          border-radius: 50%;
          background: color-mix(in srgb, var(--ls-accent) 7%, transparent);
          content: '';
          pointer-events: none;
        }
        .tasks-stat-label { color: var(--ls-muted); }
        .tasks-stat-value { color: var(--ls-text); font-size: 30px; }
        .tasks-stat-description { color: var(--ls-muted); }
        .tasks-progress-card {
          border-color: var(--ls-border);
          border-radius: 15px;
          background: linear-gradient(110deg, var(--ls-card), var(--ls-soft));
        }
        .tasks-progress-info h3 { font-size: 14px; }
        .tasks-progress-info p { color: var(--ls-muted); }
        .tasks-progress-track { overflow: hidden; border-radius: 999px; background: var(--ls-accent-soft); }
        .tasks-progress-fill { border-radius: inherit; background: linear-gradient(90deg, var(--ls-accent), color-mix(in srgb, var(--ls-accent) 62%, #ef9b6f)); }
        .tasks-progress-percent { color: var(--ls-accent); font-weight: 800; }
        .tasks-search, .tasks-filter-select {
          border-color: var(--ls-border);
          border-radius: 10px;
          background: var(--ls-card);
          color: var(--ls-text);
        }
        .tasks-search:focus-within, .tasks-filter-select:focus {
          border-color: var(--ls-accent);
          box-shadow: 0 0 0 3px color-mix(in srgb, var(--ls-accent) 12%, transparent);
          outline: 0;
        }
        .tasks-search input { color: var(--ls-text); }
        .tasks-view-toggle { border: 1px solid var(--ls-border); background: var(--ls-soft); }
        .tasks-view-btn { border-radius: 8px; }
        .tasks-view-btn.active { color: var(--ls-accent); }
        .tasks-content {
          border-color: var(--ls-border);
          border-radius: 17px;
          background: var(--ls-card);
          box-shadow: 0 7px 24px rgba(64, 43, 31, .045);
        }
        .tasks-content-heading { padding-bottom: 14px; border-bottom: 1px solid var(--ls-border); }
        .tasks-content-heading h2 { font-size: 17px; letter-spacing: -.025em; }
        .task-card {
          overflow: hidden;
          min-height: 238px;
          padding: 23px 24px 19px;
          border-color: var(--ls-border);
          border-radius: 18px;
          background: linear-gradient(145deg, var(--ls-card), var(--ls-soft));
          box-shadow: 0 7px 22px rgba(64, 43, 31, .055);
          isolation: isolate;
        }
        .task-card::before {
          position: absolute;
          z-index: 0;
          top: 0;
          right: 0;
          left: 0;
          height: 4px;
          background: linear-gradient(90deg, var(--ls-accent), color-mix(in srgb, var(--ls-accent) 30%, #f3b989));
          content: '';
        }
        .task-card > * { position: relative; z-index: 1; }
        .task-card:hover { transform: translateY(-5px); border-color: var(--ls-accent-border); box-shadow: 0 16px 34px rgba(64, 43, 31, .11); }
        .task-card h3, .tasks-table-title { color: var(--ls-text); }
        .task-card-top { margin-bottom: 17px; }
        .task-category {
          border: 1px solid var(--ls-accent-border);
          border-radius: 999px;
          background: var(--ls-accent-soft);
          color: var(--ls-accent);
          padding: 7px 11px;
          font-size: 9px;
          letter-spacing: .08em;
          text-transform: uppercase;
        }
        .task-icon-btn {
          border: 1px solid var(--ls-border);
          background: color-mix(in srgb, var(--ls-card) 88%, transparent);
          box-shadow: 0 2px 5px rgba(50, 35, 25, .04);
        }
        .task-card h3 { max-width: 92%; min-height: 48px; margin-bottom: 18px; font-size: 18px; line-height: 1.4; letter-spacing: -.035em; }
        .task-card-meta {
          justify-content: flex-start;
          gap: 9px;
          flex-wrap: wrap;
          margin-bottom: 19px;
        }
        .task-due-date {
          min-height: 31px;
          padding: 0 10px;
          border: 1px solid var(--ls-border);
          border-radius: 999px;
          background: var(--ls-card);
          color: var(--ls-muted);
          font-size: 10px;
          font-weight: 700;
        }
        .task-due-date svg { color: var(--ls-accent); }
        .task-priority { border-radius: 999px; padding: 8px 11px; font-size: 9px; letter-spacing: .035em; text-transform: uppercase; }
        .task-priority.high { background: #fff0ed; color: #bd4439; }
        .task-priority.medium { background: #fff5e5; color: #9a681b; }
        .task-priority.low { background: #eaf5ed; color: #347448; }
        .task-card-footer {
          margin: 0 -24px -19px;
          padding: 13px 24px 15px;
          border-top: 1px solid var(--ls-border);
          background: color-mix(in srgb, var(--ls-soft) 76%, transparent);
        }
        .task-card-footer label { color: var(--ls-muted); font-size: 10px; letter-spacing: .05em; text-transform: uppercase; }
        .task-status-select { border-color: var(--ls-border); background: var(--ls-card); color: var(--ls-text); }
        .task-status-select { border-radius: 999px; padding: 8px 11px; box-shadow: 0 2px 5px rgba(50, 35, 25, .035); }
        .task-card.is-completed::before { background: linear-gradient(90deg, #3c9461, #a6d9b4); }
        .task-card.is-completed h3 { color: var(--ls-muted); text-decoration: line-through; text-decoration-color: color-mix(in srgb, var(--ls-muted) 45%, transparent); }
        .tasks-table-wrap { border-color: var(--ls-border); border-radius: 13px; }
        .tasks-table th { background: var(--ls-soft); color: var(--ls-muted); }
        .tasks-table td { border-color: var(--ls-border); }
        .tasks-table tbody tr:hover { background: var(--ls-soft); }
        .tasks-modal { border: 1px solid var(--ls-border); box-shadow: 0 24px 70px rgba(25, 20, 17, .2); }
        .tasks-modal-header p, .tasks-field label { color: var(--ls-muted); }
        .tasks-field input, .tasks-field select { border-color: var(--ls-border); border-radius: 10px; }
        .tasks-cancel-btn { border: 1px solid var(--ls-border); background: var(--ls-soft); }
        .tasks-save-btn { border-radius: 10px; box-shadow: 0 5px 14px color-mix(in srgb, var(--ls-accent) 20%, transparent); }

        html[data-theme="dark"] .tasks-stat, html[data-theme="dark"] .tasks-progress-card,
        html[data-theme="dark"] .tasks-content, html[data-theme="dark"] .task-card,
        html[data-theme="dark"] .tasks-modal, html[data-theme="dark"] .tasks-search,
        html[data-theme="dark"] .tasks-filter-select, html[data-theme="dark"] .task-icon-btn,
        html[data-theme="dark"] .task-status-select { background: var(--ls-card); border-color: var(--ls-border); color: var(--ls-text); }
        html[data-theme="dark"] .tasks-view-toggle { background: var(--ls-soft); border-color: var(--ls-border); }
        html[data-theme="dark"] .tasks-view-btn.active { background: var(--ls-input); }
        html[data-theme="dark"] .tasks-stat-value, html[data-theme="dark"] .tasks-content-heading h2,
        html[data-theme="dark"] .task-card h3, html[data-theme="dark"] .tasks-table-title,
        html[data-theme="dark"] .tasks-modal-header h2 { color: var(--ls-text); }
        html[data-theme="dark"] .tasks-header p, html[data-theme="dark"] .tasks-stat-label,
        html[data-theme="dark"] .tasks-stat-description, html[data-theme="dark"] .tasks-progress-info p,
        html[data-theme="dark"] .tasks-modal-header p { color: var(--ls-muted); }
        html[data-theme="dark"] .tasks-table th { background: var(--ls-soft); }
        html[data-theme="dark"] .task-due-date, html[data-theme="dark"] .task-card-footer { background: var(--ls-input); }
        .tasks-card-grid.columns-1 { grid-template-columns: minmax(0, 1fr); }
        .tasks-card-grid.columns-2 { grid-template-columns: repeat(2, minmax(0, 1fr)); }
        .tasks-card-grid.columns-3 { grid-template-columns: repeat(3, minmax(0, 1fr)); }
        .tasks-card-grid.columns-4 { grid-template-columns: repeat(4, minmax(0, 1fr)); }
        @media (max-width: 1050px) {
          .tasks-card-grid.columns-3, .tasks-card-grid.columns-4 { grid-template-columns: repeat(2, minmax(0, 1fr)); }
        }
        @media (max-width: 520px) {
          .tasks-toolbar { align-items: flex-start; }
          .tasks-card-grid.columns-1, .tasks-card-grid.columns-2,
          .tasks-card-grid.columns-3, .tasks-card-grid.columns-4 { grid-template-columns: minmax(0, 1fr); }
        }

      `}</style>

      {/* HEADER */}

      <div className="tasks-header">
        <div>
          <h1>My Tasks</h1>
          <p>Organize your work and stay on top of everything.</p>
        </div>

        <button className="tasks-add-btn" onClick={openAddModal}>
          <Plus size={16} />
          Add New Task
        </button>
      </div>

      {/* ERROR */}

      {error && (
        <div className="tasks-error">
          <AlertCircle size={15} />
          {error}
        </div>
      )}

      {/* SUMMARY */}

      <div className="tasks-summary">
        <div className="tasks-stat">
          <div className="tasks-stat-top">
            <span className="tasks-stat-label">Total Tasks</span>
            <span className="tasks-stat-icon">
              <ClipboardList size={18} />
            </span>
          </div>
          <h2 className="tasks-stat-value">{tasks.length}</h2>
          <div className="tasks-stat-description">All created tasks</div>
        </div>

        <div className="tasks-stat">
          <div className="tasks-stat-top">
            <span className="tasks-stat-label">Completed</span>
            <span className="tasks-stat-icon">
              <CheckCircle2 size={18} />
            </span>
          </div>
          <h2 className="tasks-stat-value">{completedCount}</h2>
          <div className="tasks-stat-description">Tasks finished</div>
        </div>

        <div className="tasks-stat">
          <div className="tasks-stat-top">
            <span className="tasks-stat-label">Pending</span>
            <span className="tasks-stat-icon">
              <Clock3 size={18} />
            </span>
          </div>
          <h2 className="tasks-stat-value">{pendingCount}</h2>
          <div className="tasks-stat-description">Waiting to be done</div>
        </div>

        <div className="tasks-stat">
          <div className="tasks-stat-top">
            <span className="tasks-stat-label">In Progress</span>
            <span className="tasks-stat-icon">
              <ListTodo size={18} />
            </span>
          </div>
          <h2 className="tasks-stat-value">{inProgressCount}</h2>
          <div className="tasks-stat-description">Currently working on</div>
        </div>
      </div>

      {/* COMPLETION PROGRESS */}

      <div className="tasks-progress-card">
        <div className="tasks-progress-info">
          <h3>Task Completion</h3>
          <p>{completedCount} of {tasks.length} tasks completed</p>
        </div>

        <div className="tasks-progress-track">
          <div
            className="tasks-progress-fill"
            style={{ width: `${completionRate}%` }}
          />
        </div>

        <div className="tasks-progress-percent">
          {completionRate}%
        </div>
      </div>

      {/* FILTERS AND VIEW SWITCH */}

      <div className="tasks-toolbar">
        <div className="tasks-filter-group">
          <div className="tasks-search">
            <Search size={15} />
            <input
              type="text"
              placeholder="Search tasks..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>

          <select
            className="tasks-filter-select"
            value={priorityFilter}
            onChange={(e) => setPriorityFilter(e.target.value)}
          >
            <option value="All">All Priorities</option>
            <option value="High">High Priority</option>
            <option value="Medium">Medium Priority</option>
            <option value="Low">Low Priority</option>
          </select>

          <select
            className="tasks-filter-select"
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
          >
            <option value="All">All Status</option>
            <option value="Pending">Pending</option>
            <option value="In Progress">In Progress</option>
            <option value="Completed">Completed</option>
          </select>

          <button className="tasks-reset-btn" onClick={resetFilters}>
            <RotateCcw size={13} />
            Reset
          </button>
        </div>

        <div className="tasks-view-toggle">
          <button
            className={`tasks-view-btn ${viewMode === 'cards' ? 'active' : ''}`}
            onClick={() => setViewMode('cards')}
          >
            <LayoutGrid size={15} />
            Cards
          </button>

          <button
            className={`tasks-view-btn ${viewMode === 'table' ? 'active' : ''}`}
            onClick={() => setViewMode('table')}
          >
            <Table2 size={15} />
            Table
          </button>
        </div>
      </div>

      {/* TASKS DISPLAY */}

      <div className="tasks-content">
        <div className="tasks-content-heading">
          <h2>{viewMode === 'cards' ? 'Task Cards' : 'Task List'}</h2>
          <span>{filteredTasks.length} tasks found</span>
        </div>

        {loading ? (
          <div className="tasks-loading">
            <RefreshCw size={17} />
            Loading your tasks...
          </div>
        ) : filteredTasks.length === 0 ? (
          <div className="tasks-empty">
            <div className="tasks-empty-icon">
              <ClipboardList size={23} />
            </div>
            <h3>No tasks found</h3>
            <p>
              {tasks.length === 0
                ? 'Create your first task to get started.'
                : 'Try changing your search or filters.'}
            </p>
          </div>
        ) : viewMode === 'cards' ? (

          /* CARD VIEW */

          <div className={`tasks-card-grid columns-${cardsPerRow}`}>
            {filteredTasks.map((task) => (
              <div
                className={`task-card ${String(task.status || '').toLowerCase() === 'completed' ? 'is-completed' : ''}`}
                key={task._id}
              >
                <div className="task-card-top">
                  <span className="task-category">
                    {task.category || 'Personal'}
                  </span>

                  <div className="task-card-actions">
                    <button
                      className="task-icon-btn"
                      title="Edit task"
                      onClick={() => openEditModal(task)}
                    >
                      <Pencil size={14} />
                    </button>

                    <button
                      className="task-icon-btn delete"
                      title="Delete task"
                      onClick={() => handleDelete(task._id)}
                    >
                      <Trash2 size={14} />
                    </button>
                  </div>
                </div>

                <h3>{task.title}</h3>

                <div className="task-card-meta">
                  <span className="task-due-date">
                    <CalendarDays size={13} />
                    {formatDate(task.dueDate)}
                  </span>

                  <span className={`task-priority ${getPriorityClass(task.priority)}`}>
                    <Flag size={11} />
                    {task.priority || 'Medium'}
                  </span>
                </div>

                <div className="task-card-footer">
                  <label>Status</label>

                  <select
                    className="task-status-select"
                    value={task.status || 'Pending'}
                    onChange={(e) =>
                      handleStatusChange(task, e.target.value)
                    }
                  >
                    <option value="Pending">Pending</option>
                    <option value="In Progress">In Progress</option>
                    <option value="Completed">Completed</option>
                  </select>
                </div>
              </div>
            ))}
          </div>

        ) : (

          /* TABLE VIEW */

          <div className="tasks-table-wrap">
            <table className="tasks-table record-table">
              <thead>
                <tr>
                  <th>Task</th>
                  <th>Category</th>
                  <th>Due Date</th>
                  <th>Priority</th>
                  <th>Status</th>
                  <th>Actions</th>
                </tr>
              </thead>

              <tbody>
                {filteredTasks.map((task) => (
                  <tr key={task._id}>
                    <td>
                      <div className="tasks-table-title">
                        {task.title}
                      </div>
                    </td>

                    <td>{task.category || 'Personal'}</td>

                    <td>{formatDate(task.dueDate)}</td>

                    <td>
                      <span className={`task-priority ${getPriorityClass(task.priority)}`}>
                        <Flag size={11} />
                        {task.priority || 'Medium'}
                      </span>
                    </td>

                    <td>
                      <select
                        className="task-status-select"
                        value={task.status || 'Pending'}
                        onChange={(e) =>
                          handleStatusChange(task, e.target.value)
                        }
                      >
                        <option value="Pending">Pending</option>
                        <option value="In Progress">In Progress</option>
                        <option value="Completed">Completed</option>
                      </select>
                    </td>

                    <td>
                      <div className="task-table-actions">
                        <button
                          className="task-icon-btn"
                          title="Edit task"
                          onClick={() => openEditModal(task)}
                        >
                          <Pencil size={14} />
                        </button>

                        <button
                          className="task-icon-btn delete"
                          title="Delete task"
                          onClick={() => handleDelete(task._id)}
                        >
                          <Trash2 size={14} />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* ADD / EDIT MODAL */}

      {showModal && (
        <div
          className="tasks-modal-bg"
          onMouseDown={(e) => {
            if (e.target === e.currentTarget) closeModal()
          }}
        >
          <div className="tasks-modal">
            <div className="tasks-modal-header">
              <div>
                <h2>{editingTask ? 'Edit Task' : 'Create New Task'}</h2>
                <p>
                  {editingTask
                    ? 'Update your task details.'
                    : 'Add a new task to your workspace.'}
                </p>
              </div>

              <button
                className="tasks-modal-close"
                onClick={closeModal}
                type="button"
              >
                <X size={18} />
              </button>
            </div>

            <form onSubmit={handleSubmit}>
              <div className="tasks-form-grid">
                <div className="tasks-field full">
                  <label>Task Title *</label>
                  <input
                    type="text"
                    name="title"
                    placeholder="Enter task title"
                    value={form.title}
                    onChange={handleFormChange}
                    required
                  />
                </div>

                <div className="tasks-field">
                  <label>Category</label>
                  <select
                    name="category"
                    value={form.category}
                    onChange={handleFormChange}
                  >
                    <option value="Personal">Personal</option>
                    <option value="Work">Work</option>
                    <option value="Learning">Learning</option>
                    <option value="Health">Health</option>
                    <option value="Other">Other</option>
                  </select>
                </div>

                <div className="tasks-field">
                  <label>Due Date</label>
                  <input
                    type="date"
                    name="dueDate"
                    value={form.dueDate}
                    onChange={handleFormChange}
                  />
                </div>

                <div className="tasks-field">
                  <label>Priority</label>
                  <select
                    name="priority"
                    value={form.priority}
                    onChange={handleFormChange}
                  >
                    <option value="High">High</option>
                    <option value="Medium">Medium</option>
                    <option value="Low">Low</option>
                  </select>
                </div>

                <div className="tasks-field">
                  <label>Status</label>
                  <select
                    name="status"
                    value={form.status}
                    onChange={handleFormChange}
                  >
                    <option value="Pending">Pending</option>
                    <option value="In Progress">In Progress</option>
                    <option value="Completed">Completed</option>
                  </select>
                </div>
              </div>

              <div className="tasks-modal-footer">
                <button
                  type="button"
                  className="tasks-cancel-btn"
                  onClick={closeModal}
                >
                  Cancel
                </button>

                <button
                  type="submit"
                  className="tasks-save-btn"
                  disabled={saving}
                >
                  {saving
                    ? 'Saving...'
                    : editingTask
                      ? 'Update Task'
                      : 'Create Task'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  )
}
